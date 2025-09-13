import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { GlossaryService } from '../services/glossaryService';
import {
  CreateGlossaryTermRequest,
  UpdateGlossaryTermRequest,
  GetGlossaryTermsResponse,
  CreateGlossaryTermResponse,
  UpdateGlossaryTermResponse,
} from '../types';

const router = Router();

// GET /api/projects/:id/glossary - Get glossary terms for a project
router.get('/:projectId/glossary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const { language } = req.query;

    const glossaryService = new GlossaryService(prisma);
    const terms = await glossaryService.getTermsByProject(
      projectId,
      language as string
    );

    res.json({ terms } as GetGlossaryTermsResponse);
  } catch (error) {
    next(error);
  }
});

// POST /api/projects/:id/glossary - Create a new glossary term
router.post('/:projectId/glossary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const data = req.body as CreateGlossaryTermRequest;

    if (!data.sourceTerm || !data.targetTerm || !data.language) {
      throw createError('Source term, target term, and language are required', 400);
    }

    const glossaryService = new GlossaryService(prisma);
    const term = await glossaryService.createTerm(projectId, data);

    res.status(201).json({ term } as CreateGlossaryTermResponse);
  } catch (error) {
    next(error);
  }
});

// PUT /api/glossary/:id - Update a glossary term
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id } = req.params;
    const data = req.body as UpdateGlossaryTermRequest;

    if (!data.sourceTerm && !data.targetTerm) {
      throw createError('At least one field (sourceTerm or targetTerm) is required', 400);
    }

    const glossaryService = new GlossaryService(prisma);
    const term = await glossaryService.updateTerm(id, data);

    res.json({ term } as UpdateGlossaryTermResponse);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/glossary/:id - Delete a glossary term
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id } = req.params;

    const glossaryService = new GlossaryService(prisma);
    await glossaryService.deleteTerm(id);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// GET /api/projects/:id/glossary/matches - Find glossary term matches in text
router.get('/:projectId/glossary/matches', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const { language, text } = req.query;

    if (!language || !text) {
      throw createError('Language and text are required', 400);
    }

    const glossaryService = new GlossaryService(prisma);
    const matches = await glossaryService.findTermMatches(
      projectId,
      language as string,
      text as string
    );

    res.json({ matches });
  } catch (error) {
    next(error);
  }
});

export default router;
