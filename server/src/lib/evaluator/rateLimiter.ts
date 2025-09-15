import { PrismaClient } from '@prisma/client';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: Date;
  message?: string;
}

export class EvaluationRateLimiter {
  constructor(private prisma: PrismaClient) {}

  /**
   * Check if a project can run an evaluation based on daily limits
   */
  async checkRateLimit(projectId: string): Promise<RateLimitResult> {
    try {
      // Get project with its daily limit
      const project = await this.prisma.project.findUnique({
        where: { id: projectId },
        select: { dailyEvalLimit: true },
      });

      if (!project) {
        return {
          allowed: false,
          remaining: 0,
          resetTime: new Date(),
          message: 'Project not found',
        };
      }

      // Get today's date range (start and end of day)
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfDay = new Date(startOfDay);
      endOfDay.setDate(endOfDay.getDate() + 1);

      // Count evaluations run today for this project
      const todayEvaluations = await this.prisma.evaluationRun.count({
        where: {
          task: {
            projectId: projectId,
          },
          createdAt: {
            gte: startOfDay,
            lt: endOfDay,
          },
          // Exclude calibration runs from the count
          taskId: {
            not: 'calibration',
          },
        },
      });

      const remaining = Math.max(0, project.dailyEvalLimit - todayEvaluations);
      const allowed = remaining > 0;

      // Calculate reset time (start of next day)
      const resetTime = new Date(endOfDay);

      return {
        allowed,
        remaining,
        resetTime,
        message: allowed 
          ? `${remaining} evaluations remaining today`
          : `Daily evaluation limit reached (${project.dailyEvalLimit}). Resets at ${resetTime.toLocaleTimeString()}`,
      };
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return {
        allowed: false,
        remaining: 0,
        resetTime: new Date(),
        message: 'Error checking rate limit',
      };
    }
  }

  /**
   * Get rate limit status for multiple projects
   */
  async checkMultipleProjects(projectIds: string[]): Promise<Map<string, RateLimitResult>> {
    const results = new Map<string, RateLimitResult>();
    
    for (const projectId of projectIds) {
      const result = await this.checkRateLimit(projectId);
      results.set(projectId, result);
    }
    
    return results;
  }

  /**
   * Get evaluation usage statistics for a project
   */
  async getUsageStats(projectId: string, days: number = 7): Promise<{
    dailyUsage: Array<{ date: string; count: number }>;
    totalEvaluations: number;
    averageDaily: number;
    peakDay: { date: string; count: number };
  }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get evaluations for the specified period
    const evaluations = await this.prisma.evaluationRun.findMany({
      where: {
        task: {
          projectId: projectId,
        },
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        // Exclude calibration runs
        taskId: {
          not: 'calibration',
        },
      },
      select: {
        createdAt: true,
      },
    });

    // Group by day
    const dailyUsage: Array<{ date: string; count: number }> = [];
    const usageMap = new Map<string, number>();

    // Initialize all days with 0
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateKey = date.toISOString().split('T')[0];
      usageMap.set(dateKey, 0);
    }

    // Count evaluations per day
    evaluations.forEach(evaluation => {
      const dateKey = evaluation.createdAt.toISOString().split('T')[0];
      const current = usageMap.get(dateKey) || 0;
      usageMap.set(dateKey, current + 1);
    });

    // Convert to array
    usageMap.forEach((count, date) => {
      dailyUsage.push({ date, count });
    });

    // Sort by date
    dailyUsage.sort((a, b) => a.date.localeCompare(b.date));

    // Calculate statistics
    const totalEvaluations = evaluations.length;
    const averageDaily = totalEvaluations / days;
    const peakDay = dailyUsage.reduce((max, day) => 
      day.count > max.count ? day : max, 
      { date: '', count: 0 }
    );

    return {
      dailyUsage,
      totalEvaluations,
      averageDaily,
      peakDay,
    };
  }

  /**
   * Update daily evaluation limit for a project
   */
  async updateDailyLimit(projectId: string, newLimit: number): Promise<boolean> {
    try {
      await this.prisma.project.update({
        where: { id: projectId },
        data: { dailyEvalLimit: newLimit },
      });
      return true;
    } catch (error) {
      console.error('Error updating daily limit:', error);
      return false;
    }
  }

  /**
   * Get global rate limit statistics across all projects
   */
  async getGlobalStats(): Promise<{
    totalProjectsWithLimits: number;
    totalEvaluationsToday: number;
    projectsAtLimit: number;
    averageLimitUtilization: number;
  }> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    // Get all projects with their limits
    const projects = await this.prisma.project.findMany({
      select: { id: true, dailyEvalLimit: true },
    });

    // Get today's evaluations grouped by project
    const todayEvaluations = await this.prisma.evaluationRun.groupBy({
      by: ['taskId'],
      where: {
        createdAt: {
          gte: startOfDay,
          lt: endOfDay,
        },
        taskId: {
          not: 'calibration',
        },
      },
      _count: {
        id: true,
      },
    });

    // Create a map of project evaluations
    const evaluationCounts = new Map<string, number>();
    for (const evaluation of todayEvaluations) {
      // Get project ID from task
      const task = await this.prisma.task.findUnique({
        where: { id: evaluation.taskId },
        select: { projectId: true },
      });
      if (task) {
        const current = evaluationCounts.get(task.projectId) || 0;
        evaluationCounts.set(task.projectId, current + evaluation._count.id);
      }
    }

    let projectsAtLimit = 0;
    let totalUtilization = 0;
    const totalEvaluationsToday = Array.from(evaluationCounts.values()).reduce((sum, count) => sum + count, 0);

    for (const project of projects) {
      const usage = evaluationCounts.get(project.id) || 0;
      const utilization = usage / project.dailyEvalLimit;
      totalUtilization += utilization;
      
      if (usage >= project.dailyEvalLimit) {
        projectsAtLimit++;
      }
    }

    return {
      totalProjectsWithLimits: projects.length,
      totalEvaluationsToday,
      projectsAtLimit,
      averageLimitUtilization: projects.length > 0 ? totalUtilization / projects.length : 0,
    };
  }
}
