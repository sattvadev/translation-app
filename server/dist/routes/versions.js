"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const diff_match_patch_1 = require("diff-match-patch");
const router = (0, express_1.Router)();
// GET /api/versions/:id/diff - Get diff between this version and its previous
router.get('/:id/diff', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: versionId } = req.params;
        // Get the current version with its document and text
        const version = await prisma.version.findUnique({
            where: { id: versionId },
            include: {
                document: {
                    include: {
                        documentText: true,
                    },
                },
            },
        });
        if (!version) {
            throw (0, errorHandler_1.createError)('Version not found', 404);
        }
        // Get the previous version (lower number)
        const previousVersion = await prisma.version.findFirst({
            where: {
                taskId: version.taskId,
                number: { lt: version.number },
            },
            orderBy: { number: 'desc' },
            include: {
                document: {
                    include: {
                        documentText: true,
                    },
                },
            },
        });
        // If no previous version, return empty diff
        if (!previousVersion || !previousVersion.document.documentText) {
            return res.json({
                version,
                previousVersion: null,
                diff: [],
            });
        }
        // Get the text content
        const currentText = version.document.documentText?.text || '';
        const previousText = previousVersion.document.documentText.text;
        // Generate word-level diff using diff-match-patch
        const dmp = new diff_match_patch_1.diff_match_patch();
        const diffs = dmp.diff_main(previousText, currentText);
        dmp.diff_cleanupSemantic(diffs);
        // Convert to our structured format
        const diffOps = diffs.map(([operation, text]) => ({
            type: operation === 1 ? 'insert' : operation === -1 ? 'delete' : 'equal',
            text,
        }));
        res.json({
            version,
            previousVersion,
            diff: diffOps,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=versions.js.map