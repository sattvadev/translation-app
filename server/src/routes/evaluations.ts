import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { CreateEvaluationRequest, CreateEvaluationResponse, GetEvaluationResponse, GetEvaluationsResponse } from '../types';
import { DEFAULT_RUBRIC } from '../lib/evaluator/types';

// Lazy load evaluatorService to ensure environment variables are loaded
let evaluatorService: any = null;

function getEvaluatorService(prisma: PrismaClient) {
  if (!evaluatorService) {
    try {
      const { EvaluatorService } = require('../services/evaluatorService');
      evaluatorService = EvaluatorService.getInstance(prisma);
      console.log('✅ EvaluatorService loaded successfully');
    } catch (error) {
      console.error('❌ Failed to load EvaluatorService:', error);
      console.log('⚠️  Evaluation features will be disabled');
    }
  }
  return evaluatorService;
}

console.log('🔍 Evaluation routes file loaded');

const router = Router();
const prisma = new PrismaClient();

// Test route to verify evaluation routes are loaded
router.get('/test-evaluation', (req, res) => {
  const prisma = (req as any).prisma as PrismaClient;
  const service = getEvaluatorService(prisma);
  res.json({ message: 'Evaluation routes are working!', evaluatorService: !!service });
});

/**
 * POST /api/tasks/:taskId/versions/:versionId/evaluate
 * Create and start an evaluation run for a task version
 */
router.post('/:taskId/versions/:versionId/evaluate', async (req, res) => {
  console.log('🔍 Evaluation route hit:', req.path, req.params);
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({ 
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { taskId, versionId } = req.params;
    const { rubric, model }: CreateEvaluationRequest = req.body;

    // Validate that the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    let version = null;
    if (versionId && versionId !== 'no-version') {
      version = await prisma.version.findUnique({
        where: { id: versionId },
      });

      if (version && version.taskId !== taskId) {
        return res.status(400).json({ error: 'Version does not belong to the specified task' });
      }
    }

    // Check rate limits
    const { EvaluationRateLimiter } = require('../lib/evaluator/rateLimiter');
    const rateLimiter = new EvaluationRateLimiter(prisma);
    const rateLimit = await rateLimiter.checkRateLimit(task.projectId);
    
    if (!rateLimit.allowed) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded',
        message: rateLimit.message,
        remaining: rateLimit.remaining,
        resetTime: rateLimit.resetTime,
      });
    }

    console.log(`✅ Rate limit check passed: ${rateLimit.remaining} evaluations remaining`);

    // Validate rubric
    if (!rubric || !rubric.criteria || !Array.isArray(rubric.criteria)) {
      return res.status(400).json({ error: 'Invalid rubric format' });
    }

    // Check if there's already a running evaluation for this task/version
    const whereClause: any = {
      taskId,
      status: {
        in: ['QUEUED', 'RUNNING'],
      },
    };
    
    if (versionId === 'no-version') {
      whereClause.versionId = null;
    } else {
      whereClause.versionId = versionId;
    }
    
    const existingRun = await prisma.evaluationRun.findFirst({
      where: whereClause,
    });

    if (existingRun) {
      return res.status(409).json({ 
        error: 'An evaluation is already running for this task',
        evaluationRunId: existingRun.id,
      });
    }

    // Start the evaluation
    const evaluationRun = await service.runEvaluation({
      taskId,
      versionId: versionId === 'no-version' ? undefined : versionId,
      rubric,
      model,
    });

    const response: CreateEvaluationResponse = {
      evaluationRun,
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating evaluation:', error);
    res.status(500).json({ 
      error: 'Failed to create evaluation',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/evaluations/:id
 * Get evaluation run status and results
 */
router.get('/evaluations/:id', async (req, res) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({ 
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { id } = req.params;

    const evaluationRun = await service.getEvaluationRun(id);

    if (!evaluationRun) {
      return res.status(404).json({ error: 'Evaluation run not found' });
    }

    // Parse JSON fields
    const response: GetEvaluationResponse = {
      evaluationRun: {
        ...evaluationRun,
        rubric: JSON.parse(evaluationRun.rubric),
        criteriaScores: evaluationRun.criteriaScores.map((cs: any) => ({
          ...cs,
          flags: cs.flags ? JSON.parse(cs.flags) : [],
        })),
        segmentScores: evaluationRun.segmentScores.map((ss: any) => ({
          ...ss,
          flags: ss.flags ? JSON.parse(ss.flags) : [],
          evidence: ss.evidence ? JSON.parse(ss.evidence) : null,
        })),
      },
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching evaluation:', error);
    res.status(500).json({ 
      error: 'Failed to fetch evaluation',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/tasks/:taskId/segments/:segmentId/re-evaluate
 * Re-evaluate a single segment after applying a fix
 */
router.post('/:taskId/segments/:segmentId/re-evaluate', async (req, res) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({ 
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { taskId, segmentId } = req.params;
    const { rubric, model }: CreateEvaluationRequest = req.body;

    // Validate that the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Validate that the segment exists
    const segment = await prisma.segment.findUnique({
      where: { id: segmentId },
      include: {
        document: true,
      },
    });

    if (!segment) {
      return res.status(404).json({ error: 'Segment not found' });
    }

    // Validate rubric
    if (!rubric || !rubric.criteria || !Array.isArray(rubric.criteria)) {
      return res.status(400).json({ error: 'Invalid rubric format' });
    }

    console.log(`🔍 Starting re-evaluation for segment ${segmentId} with model: ${model || 'gpt-4'}`);
    
    // Re-evaluate the single segment
    const result = await service.reEvaluateSegment({
      taskId,
      segmentId,
      rubric: rubric || DEFAULT_RUBRIC,
      model: model || 'gpt-4',
    });
    
    console.log(`✅ Re-evaluation completed for segment ${segmentId}`);

    console.log('API returning result:', result);

    res.json({
      success: true,
      segmentScore: result,
    });
  } catch (error) {
    console.error('Error re-evaluating segment:', error);
    res.status(500).json({ 
      error: 'Failed to re-evaluate segment',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/tasks/:taskId/versions/:versionId/evaluations
 * List evaluation runs for a specific task version
 */
router.get('/:taskId/versions/:versionId/evaluations', async (req, res) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({ 
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { taskId, versionId } = req.params;

    // Validate that the task and version exist
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const version = await prisma.version.findUnique({
      where: { id: versionId },
    });

    if (!version) {
      return res.status(404).json({ error: 'Version not found' });
    }

    if (version.taskId !== taskId) {
      return res.status(400).json({ error: 'Version does not belong to the specified task' });
    }

    const evaluationRuns = await service.getEvaluationRunsForVersion(taskId, versionId);

    // Parse JSON fields
    const response: GetEvaluationsResponse = {
      evaluationRuns: evaluationRuns.map((run: any) => ({
        ...run,
        rubric: JSON.parse(run.rubric),
        criteriaScores: run.criteriaScores.map((cs: any) => ({
          ...cs,
          flags: cs.flags ? JSON.parse(cs.flags) : [],
        })),
        segmentScores: run.segmentScores.map((ss: any) => ({
          ...ss,
          flags: ss.flags ? JSON.parse(ss.flags) : [],
          evidence: ss.evidence ? JSON.parse(ss.evidence) : null,
        })),
      })),
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching evaluations:', error);
    res.status(500).json({ 
      error: 'Failed to fetch evaluations',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/tasks/:taskId/evaluations
 * List all evaluation runs for a task
 */
router.get('/:taskId/evaluations', async (req, res) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({ 
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { taskId } = req.params;

    // Validate that the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const evaluationRuns = await service.getEvaluationRunsForTask(taskId);

    // Parse JSON fields
    const response: GetEvaluationsResponse = {
      evaluationRuns: evaluationRuns.map((run: any) => ({
        ...run,
        rubric: JSON.parse(run.rubric),
        criteriaScores: run.criteriaScores.map((cs: any) => ({
          ...cs,
          flags: cs.flags ? JSON.parse(cs.flags) : [],
        })),
        segmentScores: run.segmentScores.map((ss: any) => ({
          ...ss,
          flags: ss.flags ? JSON.parse(ss.flags) : [],
          evidence: ss.evidence ? JSON.parse(ss.evidence) : null,
        })),
      })),
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching task evaluations:', error);
    res.status(500).json({ 
      error: 'Failed to fetch task evaluations',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// POST /api/evaluations/calibrate - Run calibration evaluation with golden set
router.post('/evaluations/calibrate', async (req, res) => {
  console.log('🔍 Calibration route hit:', req.path);
  
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const service = getEvaluatorService(prisma);
    if (!service) {
      return res.status(503).json({
        error: 'Evaluation service is not available',
        details: 'The evaluation service failed to initialize. Please check the server logs.'
      });
    }

    const { GOLDEN_SET, analyzeCalibrationResults } = require('../lib/evaluator/goldenSet');
    
    console.log(`🧪 Running calibration with ${GOLDEN_SET.length} golden segments`);
    
    // Convert golden set to segment pairs
    const segments = GOLDEN_SET.map((golden: any, index: number) => ({
      index,
      source: golden.source,
      target: golden.target,
    }));

    // Run evaluation using the LLM evaluator directly
    const llmEvaluator = service.getLLMEvaluator();
    if (!llmEvaluator) {
      return res.status(503).json({
        error: 'LLM evaluator is not available',
        details: 'The LLM evaluator failed to initialize.'
      });
    }

    // Process segments directly (bypass normal evaluation flow)
    const segmentResults = await llmEvaluator.processSegmentBatches(
      segments,
      [], // No glossary for calibration
      'en', // Source language
      'es', // Target language (Spanish for our golden set)
      { criteria: [] } // Minimal rubric
    );

    // Analyze results against golden set expectations
    const calibrationResult = analyzeCalibrationResults(GOLDEN_SET, segmentResults);

    // Create an evaluation run record marked as calibration
    const evaluationRun = await prisma.evaluationRun.create({
      data: {
        taskId: 'calibration', // Special task ID for calibration runs
        versionId: 'calibration', // Special version ID
        status: 'SUCCEEDED',
        llmModel: llmEvaluator.getModel ? llmEvaluator.getModel() : 'gpt-4',
        rubric: JSON.stringify({ type: 'calibration', criteria: [] }),
        overallScore: Math.round(calibrationResult.averageScore),
        detectedSourceLanguage: 'en',
        startedAt: new Date(),
        finishedAt: new Date(),
      },
    });

    // Create criteria scores for calibration metrics
    await prisma.criteriaScore.createMany({
      data: [
        {
          evaluationRunId: evaluationRun.id,
          name: 'Score Accuracy',
          score: Math.round((calibrationResult.segmentResults.filter((r: any) => r.withinRange).length / calibrationResult.totalSegments) * 100),
          weight: 50,
          notes: `${calibrationResult.segmentResults.filter((r: any) => r.withinRange).length}/${calibrationResult.totalSegments} scores within expected range`,
        },
        {
          evaluationRunId: evaluationRun.id,
          name: 'Flag Accuracy',
          score: Math.round((calibrationResult.flagAccuracy.correctFlags / calibrationResult.totalSegments) * 100),
          weight: 50,
          notes: `${calibrationResult.flagAccuracy.correctFlags}/${calibrationResult.totalSegments} flags correctly identified`,
        },
      ],
    });

    // Create segment scores for each golden segment
    await prisma.segmentScore.createMany({
      data: calibrationResult.segmentResults.map((result: any) => ({
        evaluationRunId: evaluationRun.id,
        segmentIndex: result.index,
        score: Math.round(result.actualScore),
        flags: JSON.stringify(result.actualFlags),
        suggestedFix: result.withinRange ? null : 'Score outside expected range - model may need calibration',
        evidence: JSON.stringify({
          expectedRange: result.expectedRange,
          withinRange: result.withinRange,
          expectedFlags: result.expectedFlags,
          flagsMatch: result.flagsMatch,
        }),
      })),
    });

    console.log(`✅ Calibration completed: avg score ${calibrationResult.averageScore.toFixed(1)}`);

    res.json({
      success: true,
      evaluationRun: {
        id: evaluationRun.id,
        status: evaluationRun.status,
        overallScore: evaluationRun.overallScore,
        model: evaluationRun.llmModel,
        isCalibration: true,
      },
      calibrationResult,
    });
  } catch (error) {
    console.error('Error running calibration:', error);
    res.status(500).json({ 
      error: 'Failed to run calibration',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
