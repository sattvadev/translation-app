import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/errorHandler';
import { ActivityService } from '../services/activityService';
import {
  GetCommentsResponse,
  CreateCommentRequest,
  CreateCommentResponse,
  UpdateCommentRequest,
  UpdateCommentResponse,
} from '../types';

const router = Router();

// GET /api/tasks/:id/comments - Get all comments for a task with threads expanded
router.get('/:id/comments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: taskId } = req.params;

    // Verify the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Get all comments for this task, ordered by creation time
    // Only get top-level comments (parentId is null)
    const topLevelComments = await prisma.comment.findMany({
      where: { 
        taskId,
        parentId: null,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        replies: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    res.json({ comments: topLevelComments } as GetCommentsResponse);
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks/:id/comments - Create a general task comment
router.post('/:id/comments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: taskId } = req.params;
    const { text, author, parentId } = req.body as CreateCommentRequest;

    if (!text || !author) {
      throw createError('Text and author are required', 400);
    }

    // Verify the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // If parentId is provided, verify the parent comment exists and belongs to this task
    if (parentId) {
      const parentComment = await prisma.comment.findFirst({
        where: {
          id: parentId,
          taskId,
        },
      });

      if (!parentComment) {
        throw createError('Parent comment not found', 404);
      }
    }

    // Create the comment
    const comment = await prisma.comment.create({
      data: {
        taskId,
        author,
        text,
        parentId: parentId || null,
      },
    });

    // Emit activity for comment creation
    const activityService = new ActivityService(prisma);
    await activityService.createActivity(
      author,
      task.projectId,
      'COMMENTED',
      {
        commentText: text,
        isReply: !!parentId,
      },
      taskId
    );

    res.json({ comment } as CreateCommentResponse);
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks/:id/segments/:segmentId/comments - Create a segment-specific comment
router.post('/:id/segments/:segmentId/comments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: taskId, segmentId } = req.params;
    const { text, author, parentId } = req.body as CreateCommentRequest;

    if (!text || !author) {
      throw createError('Text and author are required', 400);
    }

    // Verify the task exists
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw createError('Task not found', 404);
    }

    // Verify the segment exists and belongs to a document in this task's project
    const segment = await prisma.segment.findFirst({
      where: {
        id: segmentId,
        document: {
          projectId: task.projectId,
        },
      },
    });

    if (!segment) {
      throw createError('Segment not found', 404);
    }

    // If parentId is provided, verify the parent comment exists and belongs to this task
    if (parentId) {
      const parentComment = await prisma.comment.findFirst({
        where: {
          id: parentId,
          taskId,
        },
      });

      if (!parentComment) {
        throw createError('Parent comment not found', 404);
      }
    }

    // Create the comment
    const comment = await prisma.comment.create({
      data: {
        taskId,
        segmentId,
        author,
        text,
        parentId: parentId || null,
      },
    });

    // Emit activity for segment comment creation
    const activityService = new ActivityService(prisma);
    await activityService.createActivity(
      author,
      task.projectId,
      'COMMENTED',
      {
        commentText: text,
        isReply: !!parentId,
        segmentId,
      },
      taskId
    );

    res.json({ comment } as CreateCommentResponse);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/comments/:id - Update a comment (resolve or edit)
router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = (req as any).prisma as PrismaClient;
    const { id: commentId } = req.params;
    const { text, resolved } = req.body as UpdateCommentRequest;

    // Verify the comment exists
    const existingComment = await prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!existingComment) {
      throw createError('Comment not found', 404);
    }

    // Build update data
    const updateData: any = {};
    if (text !== undefined) {
      updateData.text = text;
    }
    if (resolved !== undefined) {
      updateData.resolved = resolved;
    }

    // Update the comment
    const comment = await prisma.comment.update({
      where: { id: commentId },
      data: updateData,
    });

    res.json({ comment } as UpdateCommentResponse);
  } catch (error) {
    next(error);
  }
});

export default router;
