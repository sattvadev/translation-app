"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const activityService_1 = require("../services/activityService");
const router = (0, express_1.Router)();
// GET /api/projects/:id/activities - Get activities for a project
router.get('/:projectId/activities', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const limit = parseInt(req.query.limit) || 50;
        const activityService = new activityService_1.ActivityService(prisma);
        const activities = await activityService.getProjectActivities(projectId, limit);
        res.json({ activities });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/tasks/:id/activities - Get activities for a task
router.get('/:taskId/activities', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { taskId } = req.params;
        const limit = parseInt(req.query.limit) || 50;
        const activityService = new activityService_1.ActivityService(prisma);
        const activities = await activityService.getTaskActivities(taskId, limit);
        res.json({ activities });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=activities.js.map