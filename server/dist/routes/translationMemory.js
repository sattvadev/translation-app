"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const translationMemoryService_1 = require("../services/translationMemoryService");
const router = (0, express_1.Router)();
// GET /api/projects/:id/translation-memory - Get translation memory matches
router.get('/:projectId/translation-memory', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const { language, segments } = req.query;
        if (!language || !segments) {
            throw (0, errorHandler_1.createError)('Language and segments are required', 400);
        }
        const sourceSegments = JSON.parse(segments);
        if (!Array.isArray(sourceSegments)) {
            throw (0, errorHandler_1.createError)('Segments must be an array', 400);
        }
        const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
        const matches = await translationMemoryService.findMatches(projectId, language, sourceSegments);
        res.json(matches);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/projects/:id/translation-memory - Save translation units
router.post('/:projectId/translation-memory', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const data = req.body;
        if (!data.language || !data.units || !Array.isArray(data.units)) {
            throw (0, errorHandler_1.createError)('Language and units array are required', 400);
        }
        const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
        const result = await translationMemoryService.saveTranslationUnits(projectId, data.language, data.units);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/projects/:id/translation-memory/units - Get translation units
router.get('/:projectId/translation-memory/units', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const { language, limit } = req.query;
        if (!language) {
            throw (0, errorHandler_1.createError)('Language is required', 400);
        }
        const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
        const units = await translationMemoryService.getTranslationUnits(projectId, language, limit ? parseInt(limit) : 100);
        res.json({ units });
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/translation-memory/:id - Delete a translation unit
router.delete('/:id', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
        await translationMemoryService.deleteTranslationUnit(id);
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=translationMemory.js.map