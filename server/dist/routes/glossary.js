"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const glossaryService_1 = require("../services/glossaryService");
const router = (0, express_1.Router)();
// GET /api/projects/:id/glossary - Get glossary terms for a project
router.get('/:projectId/glossary', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const { language } = req.query;
        const glossaryService = new glossaryService_1.GlossaryService(prisma);
        const terms = await glossaryService.getTermsByProject(projectId, language);
        res.json({ terms });
    }
    catch (error) {
        next(error);
    }
});
// POST /api/projects/:id/glossary - Create a new glossary term
router.post('/:projectId/glossary', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const data = req.body;
        if (!data.sourceTerm || !data.targetTerm || !data.language) {
            throw (0, errorHandler_1.createError)('Source term, target term, and language are required', 400);
        }
        const glossaryService = new glossaryService_1.GlossaryService(prisma);
        const term = await glossaryService.createTerm(projectId, data);
        res.status(201).json({ term });
    }
    catch (error) {
        next(error);
    }
});
// PUT /api/glossary/:id - Update a glossary term
router.put('/:id', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const data = req.body;
        if (!data.sourceTerm && !data.targetTerm) {
            throw (0, errorHandler_1.createError)('At least one field (sourceTerm or targetTerm) is required', 400);
        }
        const glossaryService = new glossaryService_1.GlossaryService(prisma);
        const term = await glossaryService.updateTerm(id, data);
        res.json({ term });
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/glossary/:id - Delete a glossary term
router.delete('/:id', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const glossaryService = new glossaryService_1.GlossaryService(prisma);
        await glossaryService.deleteTerm(id);
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
// GET /api/projects/:id/glossary/matches - Find glossary term matches in text
router.get('/:projectId/glossary/matches', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { projectId } = req.params;
        const { language, text } = req.query;
        if (!language || !text) {
            throw (0, errorHandler_1.createError)('Language and text are required', 400);
        }
        const glossaryService = new glossaryService_1.GlossaryService(prisma);
        const matches = await glossaryService.findTermMatches(projectId, language, text);
        res.json({ matches });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=glossary.js.map