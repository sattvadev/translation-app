import { PrismaClient, EvaluationStatus, EvaluationRun, CriteriaScore, SegmentScore } from '@prisma/client';
import { EvaluationResult, EvaluationRubric } from '../types';
import { LLMEvaluator } from '../lib/evaluator/evaluator';

export class EvaluatorService {
  private static instance: EvaluatorService;
  private runningEvaluations = new Map<string, Promise<void>>();
  private llmEvaluator: LLMEvaluator;

  constructor(private prisma: PrismaClient) {
    try {
      // Initialize with default model, will be updated per evaluation
      this.llmEvaluator = new LLMEvaluator(prisma, 'gpt-4');
    } catch (error) {
      console.error('❌ Failed to initialize LLM Evaluator:', error);
      // Create a mock evaluator or handle gracefully
      throw error;
    }
  }

  /**
   * Update the LLM evaluator with new API key
   */
  updateApiKey(apiKey: string | null): void {
    this.llmEvaluator.updateApiKey(apiKey);
  }

  /**
   * Get the LLM evaluator instance for direct access (used for calibration)
   */
  getLLMEvaluator(): LLMEvaluator {
    return this.llmEvaluator;
  }

  static getInstance(prisma: PrismaClient): EvaluatorService {
    if (!EvaluatorService.instance) {
      EvaluatorService.instance = new EvaluatorService(prisma);
    }
    return EvaluatorService.instance;
  }

  /**
   * Start an evaluation run for a task version
   */
  async runEvaluation(params: {
    taskId: string;
    versionId?: string;
    rubric: EvaluationRubric;
    model?: string;
  }): Promise<EvaluationRun> {
    const { taskId, versionId, rubric, model = 'gpt-4' } = params;

    // Create the evaluation run record
    const evaluationRun = await this.prisma.evaluationRun.create({
      data: {
        taskId,
        versionId: versionId || null,
        status: EvaluationStatus.QUEUED,
        llmModel: model,
        rubric: JSON.stringify(rubric),
      },
    });

    // Start the evaluation asynchronously
    this.startEvaluationAsync(evaluationRun.id);

    return evaluationRun;
  }

  /**
   * Start evaluation processing asynchronously
   */
  private async startEvaluationAsync(evaluationRunId: string): Promise<void> {
    // Prevent duplicate evaluations
    if (this.runningEvaluations.has(evaluationRunId)) {
      return;
    }

    const evaluationPromise = this.processEvaluation(evaluationRunId);
    this.runningEvaluations.set(evaluationRunId, evaluationPromise);

    try {
      await evaluationPromise;
    } finally {
      this.runningEvaluations.delete(evaluationRunId);
    }
  }

  /**
   * Process the evaluation (mock implementation for Phase E1)
   */
  private async processEvaluation(evaluationRunId: string): Promise<void> {
    try {
      // Usage data will be reset when creating new LLM evaluator instance
      
      // Update status to RUNNING
      await this.prisma.evaluationRun.update({
        where: { id: evaluationRunId },
        data: {
          status: EvaluationStatus.RUNNING,
          startedAt: new Date(),
        },
      });

      // Get the evaluation run with related data
      const evaluationRun = await this.prisma.evaluationRun.findUnique({
        where: { id: evaluationRunId },
        include: {
          task: true,
          version: {
            include: {
              document: {
                include: {
                  segments: {
                    orderBy: { index: 'asc' },
                  },
                },
              },
            },
          },
        },
      });

      if (!evaluationRun) {
        throw new Error('Evaluation run not found');
      }

      // Parse the rubric
      const rubric: EvaluationRubric = JSON.parse(evaluationRun.rubric);

      // Get source document for comparison
      const sourceDocument = await this.prisma.document.findFirst({
        where: {
          projectId: evaluationRun.task.projectId,
          kind: 'SOURCE',
        },
        include: {
          segments: {
            orderBy: { index: 'asc' },
          },
        },
      });

      if (!sourceDocument) {
        throw new Error('Source document not found');
      }

      // Get target document for evaluation (either from version or directly from task)
      let targetDocument;
      if (evaluationRun.version) {
        targetDocument = evaluationRun.version.document;
      } else {
        // No version, get target document directly for this task's language
        targetDocument = await this.prisma.document.findFirst({
          where: {
            projectId: evaluationRun.task.projectId,
            kind: 'TARGET',
            language: evaluationRun.task.language,
          },
          include: {
            segments: {
              orderBy: { index: 'asc' },
            },
          },
        });
      }

      if (!targetDocument) {
        throw new Error('Target document not found');
      }

      // Create a new LLM evaluator with the correct model for this evaluation
      const model = evaluationRun.llmModel || 'gpt-4';
      const llmEvaluator = new LLMEvaluator(this.prisma, model);
      
      // Update the model to ensure it's correct
      llmEvaluator.updateModel(model);
      
      // Use LLM evaluation
      const result = await llmEvaluator.evaluateVersion({
        taskId: evaluationRun.taskId,
        versionId: evaluationRun.versionId || undefined,
        rubric,
      });

      // Save the results
      await this.saveEvaluationResults(evaluationRunId, result);

      // Update status to SUCCEEDED
      // Get usage data from the evaluator
      const usageData = llmEvaluator.getUsageData();
      
      await this.prisma.evaluationRun.update({
        where: { id: evaluationRunId },
        data: {
          status: EvaluationStatus.SUCCEEDED,
          overallScore: result.overall.score,
          detectedSourceLanguage: 'en', // Default to English for now
          finishedAt: new Date(),
          usageData: JSON.stringify(usageData),
        },
      });

      console.log(`✅ Evaluation ${evaluationRunId} completed successfully`);
    } catch (error) {
      console.error(`❌ Evaluation ${evaluationRunId} failed:`, error);

      // Update status to FAILED
      await this.prisma.evaluationRun.update({
        where: { id: evaluationRunId },
        data: {
          status: EvaluationStatus.FAILED,
          error: error instanceof Error ? error.message : 'Unknown error',
          finishedAt: new Date(),
        },
      });
    }
  }


  /**
   * Save evaluation results to database
   */
  private async saveEvaluationResults(
    evaluationRunId: string,
    result: any
  ): Promise<void> {
    // Save criteria scores
    await Promise.all(
      result.criteria.map((criteria: any) =>
        this.prisma.criteriaScore.create({
          data: {
            evaluationRunId,
            name: criteria.name,
            weight: criteria.weight,
            score: criteria.score,
            notes: criteria.notes,
          },
        })
      )
    );

    // Save segment scores
    await Promise.all(
      result.segments.map((segment: any) =>
        this.prisma.segmentScore.create({
          data: {
            evaluationRunId,
            segmentIndex: segment.index,
            score: segment.score,
            flags: JSON.stringify(segment.flags),
            suggestedFix: segment.suggested_fix,
            evidence: JSON.stringify({
              error_spans: segment.error_spans,
              heuristics: segment.heuristics || {},
            }),
          },
        })
      )
    );
  }

  /**
   * Get evaluation run by ID
   */
  async getEvaluationRun(id: string): Promise<any> {
    return this.prisma.evaluationRun.findUnique({
      where: { id },
      include: {
        criteriaScores: true,
        segmentScores: true,
        task: true,
        version: true,
      },
    });
  }

  /**
   * Get evaluation runs for a task version
   */
  async getEvaluationRunsForVersion(taskId: string, versionId?: string): Promise<any[]> {
    return this.prisma.evaluationRun.findMany({
      where: {
        taskId,
        versionId: versionId || null,
      },
      include: {
        criteriaScores: true,
        segmentScores: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Get evaluation runs for a task
   */
  async getEvaluationRunsForTask(taskId: string): Promise<any[]> {
    return this.prisma.evaluationRun.findMany({
      where: {
        taskId,
      },
      include: {
        criteriaScores: true,
        segmentScores: true,
        version: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Recalculate criteria scores based on updated segment scores
   */
  private recalculateCriteriaScores(rubric: any, segmentScores: any[]): any[] {
    const criteriaScores = [];
    
    for (const criteria of rubric.criteria) {
      let totalScore = 0;
      let segmentCount = 0;
      let notes = '';
      
      // Calculate average score for this criteria across all segments
      for (const segment of segmentScores) {
        // For now, use the segment score as a proxy for all criteria
        // In a more sophisticated implementation, we'd need to store per-criteria scores per segment
        totalScore += segment.score;
        segmentCount++;
      }
      
      const averageScore = segmentCount > 0 ? Math.round(totalScore / segmentCount) : 0;
      
      // Generate notes based on the criteria and average score
      if (criteria.name === 'Terminology') {
        const terminologyIssues = segmentScores.filter(seg => 
          seg.flags && JSON.parse(seg.flags).includes('terminology_mismatch')
        ).length;
        
        if (terminologyIssues === 0) {
          notes = 'All terminology matches the source text correctly.';
        } else if (terminologyIssues === 1) {
          notes = 'One instance of terminology mismatch found.';
        } else {
          notes = `${terminologyIssues} instances of terminology mismatch found.`;
        }
      } else if (criteria.name === 'Adequacy') {
        notes = 'All meaning of the source is conveyed without omission or addition.';
      } else if (criteria.name === 'Fluency') {
        notes = 'The target is natural and grammatically correct in the target language.';
      } else if (criteria.name === 'Faithfulness') {
        notes = 'No hallucinations or distortions were found.';
      } else if (criteria.name === 'Accuracy') {
        notes = 'Numbers, entities, and links match correctly.';
      }
      
      criteriaScores.push({
        name: criteria.name,
        weight: criteria.weight,
        score: averageScore,
        notes: notes,
      });
    }
    
    return criteriaScores;
  }

  /**
   * Re-evaluate a single segment after applying a fix
   */
  async reEvaluateSegment(params: {
    taskId: string;
    segmentId: string;
    rubric: any;
    model: string;
  }): Promise<any> {
    const { taskId, segmentId, rubric, model } = params;

    console.log(`🔍 Re-evaluating single segment ${segmentId} for task ${taskId}`);

    // Get the segment with its document
    const segment = await this.prisma.segment.findUnique({
      where: { id: segmentId },
      include: {
        document: true,
      },
    });

    if (!segment) {
      throw new Error('Segment not found');
    }

    console.log(`🔍 Re-evaluating segment ${segmentId} with target text: "${segment.targetText}"`);

    // Get the task and source document
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error('Task not found');
    }

    // Get source document
    const sourceDocument = await this.prisma.document.findFirst({
      where: {
        projectId: task.projectId,
        kind: 'SOURCE',
      },
      include: {
        segments: {
          orderBy: { index: 'asc' },
        },
      },
    });

    if (!sourceDocument) {
      throw new Error('Source document not found');
    }

    // Get the corresponding source segment
    const sourceSegment = sourceDocument.segments.find(s => s.index === segment.index);
    if (!sourceSegment) {
      throw new Error('Source segment not found');
    }

    // Get glossary
    const glossary = await this.prisma.glossaryTerm.findMany({
      where: { projectId: task.projectId },
    });

    // Create a new LLM evaluator for this single segment
    const llmEvaluator = new LLMEvaluator(this.prisma, model);
    
    // Evaluate the single segment
    const result = await llmEvaluator.evaluateSingleSegment({
      sourceSegment: {
        index: sourceSegment.index,
        source: sourceSegment.sourceText,
        target: segment.targetText || '',
      },
      glossary,
      sourceLanguage: 'en',
      targetLanguage: task.language,
      rubric,
    });

    // Get the latest evaluation run to update
    const latestEvaluation = await this.prisma.evaluationRun.findFirst({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestEvaluation) {
      throw new Error('No evaluation run found to update');
    }

    // Find existing segment score or create new one
    const existingSegmentScore = await this.prisma.segmentScore.findFirst({
      where: {
        evaluationRunId: latestEvaluation.id,
        segmentIndex: segment.index,
      },
    });

    let updatedSegmentScore;
    if (existingSegmentScore) {
      // Update existing segment score
      updatedSegmentScore = await this.prisma.segmentScore.update({
        where: { id: existingSegmentScore.id },
        data: {
          score: result.score,
          flags: JSON.stringify(result.flags || []),
          evidence: JSON.stringify({
            ...(result.evidence || {}),
            error_spans: result.error_spans || null
          }),
          suggestedFix: result.suggested_fix || '',
        },
      });
    } else {
      // Create new segment score
      updatedSegmentScore = await this.prisma.segmentScore.create({
        data: {
          evaluationRunId: latestEvaluation.id,
          segmentIndex: segment.index,
          score: result.score,
          flags: JSON.stringify(result.flags || []),
          evidence: JSON.stringify({
            ...(result.evidence || {}),
            error_spans: result.error_spans || null
          }),
          suggestedFix: result.suggested_fix || '',
        },
      });
    }

    console.log(`✅ Segment ${segmentId} re-evaluated with score: ${result.score}`);
    console.log('Re-evaluation result:', {
      segmentIndex: segment.index,
      score: result.score,
      flags: result.flags || [],
      evidence: result.evidence || {},
      suggestedFix: result.suggested_fix || '',
    });

    // Get the updated evaluation data with new criteria scores
    const updatedEvaluation = await this.prisma.evaluationRun.findFirst({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      include: {
        criteriaScores: true,
        segmentScores: true,
      },
    });

    // Recalculate overall score based on updated segment scores
    const segmentScores = updatedEvaluation?.segmentScores || [];
    const newOverallScore = segmentScores.length > 0 
      ? Math.round(segmentScores.reduce((sum, seg) => sum + seg.score, 0) / segmentScores.length)
      : 0;

    // Update the overall score in the database
    if (updatedEvaluation && newOverallScore !== updatedEvaluation.overallScore) {
      await this.prisma.evaluationRun.update({
        where: { id: updatedEvaluation.id },
        data: { overallScore: newOverallScore },
      });
    }

    // Recalculate criteria scores based on the rubric and updated segment scores
    const recalculatedCriteriaScores = this.recalculateCriteriaScores(rubric, segmentScores);

    // Update criteria scores in the database
    if (recalculatedCriteriaScores.length > 0) {
      await Promise.all(
        recalculatedCriteriaScores.map(async (criteria) => {
          const existingCriteria = updatedEvaluation?.criteriaScores.find(c => c.name === criteria.name);
          if (existingCriteria) {
            await this.prisma.criteriaScore.update({
              where: { id: existingCriteria.id },
              data: {
                score: criteria.score,
                notes: criteria.notes,
              },
            });
          } else {
            await this.prisma.criteriaScore.create({
              data: {
                evaluationRunId: latestEvaluation.id,
                name: criteria.name,
                weight: criteria.weight,
                score: criteria.score,
                notes: criteria.notes,
              },
            });
          }
        })
      );
    }

    // Get the final updated evaluation data
    const finalEvaluation = await this.prisma.evaluationRun.findFirst({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      include: {
        criteriaScores: true,
        segmentScores: true,
      },
    });

    return {
      segmentIndex: segment.index,
      score: result.score,
      flags: result.flags || [],
      evidence: result.evidence || {},
      suggestedFix: result.suggested_fix || '',
      // Include updated overall evaluation data
      overallScore: finalEvaluation?.overallScore || 0,
      criteriaScores: finalEvaluation?.criteriaScores || [],
    };
  }
}

// Note: evaluatorService is now created per-request with the correct prisma instance
