import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { ActivityService } from '../services/activityService';
import { GetActivitiesResponse } from '../types';

const router = Router();

// GET /api/projects/:id/activities - Get activities for a project
router.get('/:projectId/activities', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { projectId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;

    const activityService = new ActivityService(prisma);
    const activities = await activityService.getProjectActivities(projectId, limit);

    res.json({ activities } as GetActivitiesResponse);
  } catch (error) {
    next(error);
  }
});

// GET /api/tasks/:id/activities - Get activities for a task
router.get('/:taskId/activities', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { taskId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;

    const activityService = new ActivityService(prisma);
    const activities = await activityService.getTaskActivities(taskId, limit);

    res.json({ activities } as GetActivitiesResponse);
  } catch (error) {
    next(error);
  }
});

export default router;
