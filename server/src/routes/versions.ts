import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { GetVersionDiffResponse } from '../types';
import { diff_match_patch } from 'diff-match-patch';

const router = Router();

// GET /api/versions/:id/diff - Get diff between this version and its previous
router.get('/:id/diff', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: versionId } = req.params;

    // Get the current version with its document and text
    const version = await prisma.version.findUnique({
      where: { id: versionId },
      include: {
        document: {
          include: {
            documentText: true,
          },
        },
      },
    });

    if (!version) {
      throw createError('Version not found', 404);
    }

    // Get the previous version (lower number)
    const previousVersion = await prisma.version.findFirst({
      where: {
        taskId: version.taskId,
        number: { lt: version.number },
      },
      orderBy: { number: 'desc' },
      include: {
        document: {
          include: {
            documentText: true,
          },
        },
      },
    });

    // If no previous version, return empty diff
    if (!previousVersion || !previousVersion.document.documentText) {
      return res.json({
        version,
        previousVersion: null,
        diff: [],
      } as GetVersionDiffResponse);
    }

    // Get the text content
    const currentText = version.document.documentText?.text || '';
    const previousText = previousVersion.document.documentText.text;

    // Generate word-level diff using diff-match-patch
    const dmp = new diff_match_patch();
    const diffs = dmp.diff_main(previousText, currentText);
    dmp.diff_cleanupSemantic(diffs);

    // Convert to our structured format
    const diffOps = diffs.map(([operation, text]) => ({
      type: operation === 1 ? 'insert' : operation === -1 ? 'delete' : 'equal',
      text,
    }));

    res.json({
      version,
      previousVersion,
      diff: diffOps,
    } as GetVersionDiffResponse);
  } catch (error) {
    next(error);
  }
});

export default router;
