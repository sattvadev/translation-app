import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { TranslationMemoryService } from '../services/translationMemoryService';
import {
  SaveTranslationUnitsRequest,
  SaveTranslationUnitsResponse,
  TranslationMemoryResponse,
} from '../types';

const router = Router();

// GET /api/projects/:id/translation-memory - Get translation memory matches
router.get('/:projectId/translation-memory', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const { language, segments } = req.query;

    if (!language || !segments) {
      throw createError('Language and segments are required', 400);
    }

    const sourceSegments = JSON.parse(segments as string);
    if (!Array.isArray(sourceSegments)) {
      throw createError('Segments must be an array', 400);
    }

    const translationMemoryService = new TranslationMemoryService(prisma);
    const matches = await translationMemoryService.findMatches(
      projectId,
      language as string,
      sourceSegments
    );

    res.json(matches as TranslationMemoryResponse);
  } catch (error) {
    next(error);
  }
});

// POST /api/projects/:id/translation-memory - Save translation units
router.post('/:projectId/translation-memory', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const data = req.body as SaveTranslationUnitsRequest;

    if (!data.language || !data.units || !Array.isArray(data.units)) {
      throw createError('Language and units array are required', 400);
    }

    const translationMemoryService = new TranslationMemoryService(prisma);
    const result = await translationMemoryService.saveTranslationUnits(
      projectId,
      data.language,
      data.units
    );

    res.json(result as SaveTranslationUnitsResponse);
  } catch (error) {
    next(error);
  }
});

// GET /api/projects/:id/translation-memory/units - Get translation units
router.get('/:projectId/translation-memory/units', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const { language, limit } = req.query;

    if (!language) {
      throw createError('Language is required', 400);
    }

    const translationMemoryService = new TranslationMemoryService(prisma);
    const units = await translationMemoryService.getTranslationUnits(
      projectId,
      language as string,
      limit ? parseInt(limit as string) : 100
    );

    res.json({ units });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/translation-memory/:id - Delete a translation unit
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id } = req.params;

    const translationMemoryService = new TranslationMemoryService(prisma);
    await translationMemoryService.deleteTranslationUnit(id);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
