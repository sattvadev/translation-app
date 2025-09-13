"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const activityService_1 = require("../services/activityService");
// Mock Prisma client
const mockPrisma = {
    activity: {
        create: jest.fn(),
        findMany: jest.fn(),
    },
    task: {
        findUnique: jest.fn(),
    },
    project: {
        findUnique: jest.fn(),
    },
};
describe('ActivityService', () => {
    let activityService;
    beforeEach(() => {
        jest.clearAllMocks();
        activityService = new activityService_1.ActivityService(mockPrisma);
    });
    describe('createActivity', () => {
        it('should create an activity with correct data', async () => {
            const mockActivity = {
                id: 'activity-1',
                actor: 'user@example.com',
                projectId: 'project-1',
                taskId: 'task-1',
                type: 'COMMENTED',
                data: JSON.stringify({ commentText: 'Test comment' }),
                createdAt: new Date(),
            };
            mockPrisma.activity.create.mockResolvedValue(mockActivity);
            mockPrisma.task.findUnique.mockResolvedValue({
                id: 'task-1',
                projectId: 'project-1',
                language: 'Spanish',
                status: 'IN_REVIEW',
                assignees: JSON.stringify(['user1@example.com', 'user2@example.com']),
            });
            mockPrisma.project.findUnique.mockResolvedValue({
                id: 'project-1',
                title: 'Test Project',
            });
            const result = await activityService.createActivity('user@example.com', 'project-1', 'COMMENTED', { commentText: 'Test comment' }, 'task-1');
            expect(mockPrisma.activity.create).toHaveBeenCalledWith({
                data: {
                    actor: 'user@example.com',
                    projectId: 'project-1',
                    taskId: 'task-1',
                    type: 'COMMENTED',
                    data: JSON.stringify({ commentText: 'Test comment' }),
                },
            });
            expect(result).toEqual(mockActivity);
        });
        it('should handle activities without taskId', async () => {
            const mockActivity = {
                id: 'activity-2',
                actor: 'system',
                projectId: 'project-1',
                taskId: null,
                type: 'STATUS_CHANGED',
                data: JSON.stringify({ previousStatus: 'NEW', newStatus: 'IN_REVIEW' }),
                createdAt: new Date(),
            };
            mockPrisma.activity.create.mockResolvedValue(mockActivity);
            const result = await activityService.createActivity('system', 'project-1', 'STATUS_CHANGED', { previousStatus: 'NEW', newStatus: 'IN_REVIEW' });
            expect(mockPrisma.activity.create).toHaveBeenCalledWith({
                data: {
                    actor: 'system',
                    projectId: 'project-1',
                    taskId: null,
                    type: 'STATUS_CHANGED',
                    data: JSON.stringify({ previousStatus: 'NEW', newStatus: 'IN_REVIEW' }),
                },
            });
            expect(result).toEqual(mockActivity);
        });
    });
    describe('getProjectActivities', () => {
        it('should retrieve activities for a project', async () => {
            const mockActivities = [
                {
                    id: 'activity-1',
                    actor: 'user@example.com',
                    projectId: 'project-1',
                    taskId: 'task-1',
                    type: 'COMMENTED',
                    data: JSON.stringify({ commentText: 'Test comment' }),
                    createdAt: new Date(),
                },
                {
                    id: 'activity-2',
                    actor: 'system',
                    projectId: 'project-1',
                    taskId: null,
                    type: 'STATUS_CHANGED',
                    data: JSON.stringify({ previousStatus: 'NEW', newStatus: 'IN_REVIEW' }),
                    createdAt: new Date(),
                },
            ];
            mockPrisma.activity.findMany.mockResolvedValue(mockActivities);
            const result = await activityService.getProjectActivities('project-1', 50);
            expect(mockPrisma.activity.findMany).toHaveBeenCalledWith({
                where: { projectId: 'project-1' },
                orderBy: { createdAt: 'desc' },
                take: 50,
            });
            expect(result).toEqual(mockActivities);
        });
    });
    describe('getTaskActivities', () => {
        it('should retrieve activities for a task', async () => {
            const mockActivities = [
                {
                    id: 'activity-1',
                    actor: 'user@example.com',
                    projectId: 'project-1',
                    taskId: 'task-1',
                    type: 'COMMENTED',
                    data: JSON.stringify({ commentText: 'Test comment' }),
                    createdAt: new Date(),
                },
            ];
            mockPrisma.activity.findMany.mockResolvedValue(mockActivities);
            const result = await activityService.getTaskActivities('task-1', 50);
            expect(mockPrisma.activity.findMany).toHaveBeenCalledWith({
                where: { taskId: 'task-1' },
                orderBy: { createdAt: 'desc' },
                take: 50,
            });
            expect(result).toEqual(mockActivities);
        });
    });
});
//# sourceMappingURL=activities.test.js.map