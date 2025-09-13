import { PrismaClient, Activity, ActivityType, Task } from '@prisma/client';
import { Mailer } from '../utils/mailer';

export class ActivityService {
  constructor(private prisma: PrismaClient) {}

  async createActivity(
    actor: string,
    projectId: string,
    type: ActivityType,
    data: any,
    taskId?: string
  ): Promise<Activity> {
    const activity = await this.prisma.activity.create({
      data: {
        actor,
        projectId,
        taskId: taskId || null,
        type,
        data: JSON.stringify(data),
      },
    });

    // Emit email notifications for relevant activities
    if (taskId && (type === 'INVITED' || type === 'COMMENTED')) {
      await this.sendActivityNotification(activity, projectId);
    }

    return activity;
  }

  private async sendActivityNotification(activity: Activity, projectId: string): Promise<void> {
    try {
      if (!activity.taskId) return;

      // Get task with assignees
      const task = await this.prisma.task.findUnique({
        where: { id: activity.taskId },
      });

      if (!task) return;

      // Get project name
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) return;

      // Parse assignees from JSON string
      let assignees: string[] = [];
      try {
        assignees = JSON.parse(task.assignees);
      } catch (error) {
        console.warn('Failed to parse assignees:', error);
        assignees = [];
      }

      // Send email notifications
      await Mailer.sendActivityNotification(
        activity,
        task,
        assignees,
        project.title,
        process.env.BASE_URL || 'http://localhost:3000'
      );
    } catch (error) {
      console.error('Failed to send activity notification:', error);
      // Don't throw - we don't want notification failures to crash the request
    }
  }

  async getProjectActivities(projectId: string, limit: number = 50): Promise<Activity[]> {
    return this.prisma.activity.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getTaskActivities(taskId: string, limit: number = 50): Promise<Activity[]> {
    return this.prisma.activity.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
