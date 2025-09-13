"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityService = void 0;
const mailer_1 = require("../utils/mailer");
class ActivityService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createActivity(actor, projectId, type, data, taskId) {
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
    async sendActivityNotification(activity, projectId) {
        try {
            if (!activity.taskId)
                return;
            // Get task with assignees
            const task = await this.prisma.task.findUnique({
                where: { id: activity.taskId },
            });
            if (!task)
                return;
            // Get project name
            const project = await this.prisma.project.findUnique({
                where: { id: projectId },
            });
            if (!project)
                return;
            // Parse assignees from JSON string
            let assignees = [];
            try {
                assignees = JSON.parse(task.assignees);
            }
            catch (error) {
                console.warn('Failed to parse assignees:', error);
                assignees = [];
            }
            // Send email notifications
            await mailer_1.Mailer.sendActivityNotification(activity, task, assignees, project.title, process.env.BASE_URL || 'http://localhost:3000');
        }
        catch (error) {
            console.error('Failed to send activity notification:', error);
            // Don't throw - we don't want notification failures to crash the request
        }
    }
    async getProjectActivities(projectId, limit = 50) {
        return this.prisma.activity.findMany({
            where: { projectId },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
    }
    async getTaskActivities(taskId, limit = 50) {
        return this.prisma.activity.findMany({
            where: { taskId },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
    }
}
exports.ActivityService = ActivityService;
//# sourceMappingURL=activityService.js.map