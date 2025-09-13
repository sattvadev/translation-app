import { PrismaClient, Activity, ActivityType } from '@prisma/client';
export declare class ActivityService {
    private prisma;
    constructor(prisma: PrismaClient);
    createActivity(actor: string, projectId: string, type: ActivityType, data: any, taskId?: string): Promise<Activity>;
    private sendActivityNotification;
    getProjectActivities(projectId: string, limit?: number): Promise<Activity[]>;
    getTaskActivities(taskId: string, limit?: number): Promise<Activity[]>;
}
//# sourceMappingURL=activityService.d.ts.map