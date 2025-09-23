"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const docx_1 = require("docx");
const mammoth = __importStar(require("mammoth"));
const fileUpload_1 = require("../utils/fileUpload");
const activityService_1 = require("../services/activityService");
const translationMemoryService_1 = require("../services/translationMemoryService");
const router = (0, express_1.Router)();
// GET /api/tasks/:id/segments - Get all segments for a task
router.get('/:id/segments', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId } = req.params;
        // Find the task and its associated target document
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: {
                    include: {
                        documents: {
                            where: {
                                kind: 'TARGET',
                                language: undefined, // We'll get this from the task
                            },
                        },
                    },
                },
            },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Find the target document for this task's language
        const targetDocument = await prisma.document.findFirst({
            where: {
                projectId: task.projectId,
                kind: 'TARGET',
                language: task.language,
            },
        });
        if (!targetDocument) {
            throw (0, errorHandler_1.createError)('Target document not found for this task', 404);
        }
        // Get segments ordered by index
        const segments = await prisma.segment.findMany({
            where: { documentId: targetDocument.id },
            orderBy: { index: 'asc' },
        });
        // Check if translation memory is requested
        const { withMemory } = req.query;
        let memoryMatches = null;
        if (withMemory === 'true') {
            const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
            const sourceSegments = segments.map(s => s.sourceText);
            memoryMatches = await translationMemoryService.findMatches(task.projectId, task.language, sourceSegments);
        }
        res.json({
            segments,
            hasMisalignment: targetDocument.hasMisalignment,
            memoryMatches,
        });
    }
    catch (error) {
        next(error);
    }
});
// PATCH /api/tasks/:id/segments/:segmentId - Update a single segment
router.patch('/:id/segments/:segmentId', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId, segmentId } = req.params;
        const { targetText } = req.body;
        if (typeof targetText !== 'string') {
            throw (0, errorHandler_1.createError)('targetText must be a string', 400);
        }
        // Verify the task exists and get the target document
        const task = await prisma.task.findUnique({
            where: { id: taskId },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        const targetDocument = await prisma.document.findFirst({
            where: {
                projectId: task.projectId,
                kind: 'TARGET',
                language: task.language,
            },
        });
        if (!targetDocument) {
            throw (0, errorHandler_1.createError)('Target document not found for this task', 404);
        }
        // Update the segment
        const segment = await prisma.segment.update({
            where: {
                id: segmentId,
                documentId: targetDocument.id, // Ensure segment belongs to this document
            },
            data: {
                targetText,
                updatedAt: new Date(),
            },
        });
        res.json({ segment });
    }
    catch (error) {
        if (error.code === 'P2025') {
            // Record not found
            throw (0, errorHandler_1.createError)('Segment not found', 404);
        }
        next(error);
    }
});
// POST /api/tasks/:id/segments/save-all - Save all segments at once
router.post('/:id/segments/save-all', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId } = req.params;
        const { segments } = req.body;
        if (!Array.isArray(segments)) {
            throw (0, errorHandler_1.createError)('segments must be an array', 400);
        }
        // Verify the task exists and get the target document
        const task = await prisma.task.findUnique({
            where: { id: taskId },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        const targetDocument = await prisma.document.findFirst({
            where: {
                projectId: task.projectId,
                kind: 'TARGET',
                language: task.language,
            },
        });
        if (!targetDocument) {
            throw (0, errorHandler_1.createError)('Target document not found for this task', 404);
        }
        // Update all segments and create version in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const updatedSegments = [];
            let updatedCount = 0;
            // Update segments
            for (const segmentData of segments) {
                if (!segmentData.id || typeof segmentData.targetText !== 'string') {
                    continue; // Skip invalid segments
                }
                try {
                    const updatedSegment = await tx.segment.update({
                        where: {
                            id: segmentData.id,
                            documentId: targetDocument.id, // Ensure segment belongs to this document
                        },
                        data: {
                            targetText: segmentData.targetText,
                            updatedAt: new Date(),
                        },
                    });
                    updatedSegments.push(updatedSegment);
                    updatedCount++;
                }
                catch (error) {
                    // Skip segments that don't exist or don't belong to this document
                    console.warn(`Failed to update segment ${segmentData.id}:`, error);
                }
            }
            // Get the next version number
            const lastVersion = await tx.version.findFirst({
                where: { taskId },
                orderBy: { number: 'desc' },
            });
            const nextVersionNumber = (lastVersion?.number || 0) + 1;
            // Serialize target segments into a text blob
            const sortedSegments = updatedSegments.sort((a, b) => a.index - b.index);
            const textBlob = sortedSegments
                .map(segment => segment.targetText || '')
                .join('\n');
            // Create a new TARGET Document and DocumentText
            const versionDocument = await tx.document.create({
                data: {
                    projectId: task.projectId,
                    kind: 'TARGET',
                    language: task.language,
                    originalFileName: `version-${nextVersionNumber}`,
                },
            });
            await tx.documentText.create({
                data: {
                    documentId: versionDocument.id,
                    text: textBlob,
                },
            });
            // Create Version
            const version = await tx.version.create({
                data: {
                    taskId,
                    documentId: versionDocument.id,
                    number: nextVersionNumber,
                    createdBy: 'system', // TODO: Get from auth context
                    summary: `Version ${nextVersionNumber} - ${updatedCount} segments updated`,
                },
            });
            return { updatedSegments, updatedCount, version };
        });
        // Emit activity for version creation
        const activityService = new activityService_1.ActivityService(prisma);
        await activityService.createActivity('system', // TODO: Get from auth
        task.projectId, 'VERSION_CREATED', {
            versionNumber: result.version.number,
            segmentsUpdated: result.updatedCount,
            summary: result.version.summary,
        }, taskId);
        // Save translation units to memory
        const translationMemoryService = new translationMemoryService_1.TranslationMemoryService(prisma);
        const translationUnits = result.updatedSegments
            .filter(segment => segment.targetText && segment.targetText.trim())
            .map(segment => ({
            sourceSegment: segment.sourceText,
            targetSegment: segment.targetText,
        }));
        if (translationUnits.length > 0) {
            await translationMemoryService.saveTranslationUnits(task.projectId, task.language, translationUnits);
        }
        res.json({
            segments: result.updatedSegments,
            updated: result.updatedCount,
            version: result.version,
        });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/tasks/:id/versions - Get all versions for a task
router.get('/:id/versions', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId } = req.params;
        // Verify the task exists
        const task = await prisma.task.findUnique({
            where: { id: taskId },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Get all versions for this task, ordered by number descending (newest first)
        const versions = await prisma.version.findMany({
            where: { taskId },
            orderBy: { number: 'desc' },
            include: {
                document: {
                    include: {
                        documentText: true,
                    },
                },
            },
        });
        res.json({ versions });
    }
    catch (error) {
        next(error);
    }
});
// GET /api/tasks/:id/export/docx - Export task segments to DOCX
router.get('/:id/export/docx', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId } = req.params;
        const { type = 'both-languages' } = req.query; // 'target-only', 'both-languages', or 'pure-text'
        console.log(`🔍 Export request - type: ${type}, query:`, req.query);
        // Try DOCX instrumentation first (preserves original Word formatting)
        try {
            const { enhanceDocxExport } = await Promise.resolve().then(() => __importStar(require('../lib/docx-instrumentation/integration')));
            const enhancement = await enhanceDocxExport(taskId, type, prisma);
            if (enhancement.enhanced && enhancement.result) {
                console.log('✅ Using DOCX instrumentation for formatting preservation');
                // Set appropriate content type and filename
                const isTextFile = type === 'pure-text';
                const contentType = isTextFile ? 'text/plain' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                res.setHeader('Content-Type', contentType);
                res.setHeader('Content-Disposition', `attachment; filename="${enhancement.result.filename}"`);
                res.send(enhancement.result.buffer);
                return;
            }
        }
        catch (error) {
            console.log('📦 DOCX instrumentation not available, using standard export');
        }
        // Get task with project information
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: true,
                versions: {
                    orderBy: { number: 'desc' },
                    take: 1,
                },
            },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Get segments only from the current task's target document
        const segments = await prisma.segment.findMany({
            where: {
                document: {
                    projectId: task.projectId,
                    kind: 'TARGET',
                    language: task.language,
                },
            },
            orderBy: { index: 'asc' },
        });
        if (segments.length === 0) {
            throw (0, errorHandler_1.createError)('No segments found for this task', 404);
        }
        // Get the next version number
        const nextVersionNumber = (task.versions[0]?.number || 0) + 1;
        // Create table rows for segments based on export type
        const tableRows = segments.map((segment) => {
            if (type === 'target-only') {
                // Export only target text
                return new docx_1.TableRow({
                    children: [
                        new docx_1.TableCell({
                            children: [
                                new docx_1.Paragraph({
                                    children: [
                                        new docx_1.TextRun({
                                            text: segment.targetText || '',
                                            size: 24,
                                        }),
                                    ],
                                }),
                            ],
                            width: {
                                size: 100,
                                type: docx_1.WidthType.PERCENTAGE,
                            },
                        }),
                    ],
                });
            }
            else {
                // Export both source and target text (default)
                return new docx_1.TableRow({
                    children: [
                        new docx_1.TableCell({
                            children: [
                                new docx_1.Paragraph({
                                    children: [
                                        new docx_1.TextRun({
                                            text: segment.sourceText,
                                            size: 24,
                                        }),
                                    ],
                                }),
                            ],
                            width: {
                                size: 50,
                                type: docx_1.WidthType.PERCENTAGE,
                            },
                        }),
                        new docx_1.TableCell({
                            children: [
                                new docx_1.Paragraph({
                                    children: [
                                        new docx_1.TextRun({
                                            text: segment.targetText || '',
                                            size: 24,
                                        }),
                                    ],
                                }),
                            ],
                            width: {
                                size: 50,
                                type: docx_1.WidthType.PERCENTAGE,
                            },
                        }),
                    ],
                });
            }
        });
        // Create the document
        const doc = new docx_1.Document({
            sections: [
                {
                    properties: {},
                    children: [
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({
                                    text: `${task.project.title} - ${task.language} - v${nextVersionNumber}`,
                                    bold: true,
                                    size: 32,
                                }),
                            ],
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({
                                    text: `Export Date: ${new Date().toLocaleDateString()}`,
                                    size: 20,
                                    color: '666666',
                                }),
                            ],
                        }),
                        new docx_1.Paragraph({
                            children: [
                                new docx_1.TextRun({
                                    text: type === 'target-only'
                                        ? `Instructions: Edit the ${task.language} translation text as needed.`
                                        : 'Instructions: Edit the target text in the right column as needed.',
                                    size: 20,
                                    color: '666666',
                                }),
                            ],
                        }),
                        new docx_1.Table({
                            width: {
                                size: 100,
                                type: docx_1.WidthType.PERCENTAGE,
                            },
                            rows: [
                                new docx_1.TableRow({
                                    children: type === 'target-only' ? [
                                        new docx_1.TableCell({
                                            children: [
                                                new docx_1.Paragraph({
                                                    children: [
                                                        new docx_1.TextRun({
                                                            text: `${task.language.toUpperCase()} Translation`,
                                                            bold: true,
                                                            size: 24,
                                                        }),
                                                    ],
                                                }),
                                            ],
                                            width: {
                                                size: 100,
                                                type: docx_1.WidthType.PERCENTAGE,
                                            },
                                        }),
                                    ] : [
                                        new docx_1.TableCell({
                                            children: [
                                                new docx_1.Paragraph({
                                                    children: [
                                                        new docx_1.TextRun({
                                                            text: 'Source Text',
                                                            bold: true,
                                                            size: 24,
                                                        }),
                                                    ],
                                                }),
                                            ],
                                            width: {
                                                size: 50,
                                                type: docx_1.WidthType.PERCENTAGE,
                                            },
                                        }),
                                        new docx_1.TableCell({
                                            children: [
                                                new docx_1.Paragraph({
                                                    children: [
                                                        new docx_1.TextRun({
                                                            text: 'Target Text (Editable)',
                                                            bold: true,
                                                            size: 24,
                                                        }),
                                                    ],
                                                }),
                                            ],
                                            width: {
                                                size: 50,
                                                type: docx_1.WidthType.PERCENTAGE,
                                            },
                                        }),
                                    ],
                                }),
                                ...tableRows,
                            ],
                        }),
                    ],
                },
            ],
        });
        // Handle pure text export
        if (type === 'pure-text') {
            console.log(`📝 Exporting as pure text - ${segments.length} segments`);
            // Create plain text content - always export only target text for pure text
            const textContent = segments.map(segment => segment.targetText || '').join('\n\n');
            // Set headers for text download
            const fileName = `${task.project.name}-${task.language}-v${nextVersionNumber}.txt`;
            console.log(`📝 Sending TXT file: ${fileName}`);
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
            res.setHeader('Content-Length', Buffer.byteLength(textContent, 'utf8'));
            res.send(textContent);
            return;
        }
        // Generate the DOCX buffer
        const buffer = await docx_1.Packer.toBuffer(doc);
        // Set headers for download
        const fileName = `${task.project.name}-${task.language}-v${nextVersionNumber}.docx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Length', buffer.length);
        res.send(buffer);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/tasks/:id/import/docx - Import edited DOCX and update segments
router.post('/:id/import/docx', fileUpload_1.upload.single('file'), async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id: taskId } = req.params;
        if (!req.file) {
            throw (0, errorHandler_1.createError)('No DOCX file provided', 400);
        }
        // Get task information
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                project: true,
                versions: {
                    orderBy: { number: 'desc' },
                    take: 1,
                },
            },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Parse the DOCX file
        const result = await mammoth.convertToHtml({ buffer: req.file.buffer });
        const html = result.value;
        // Extract segment updates from the HTML
        const segmentUpdates = [];
        const warnings = [];
        // Parse HTML to find table rows with segment markers
        const tableRowRegex = /<tr[^>]*>.*?<\/tr>/gs;
        const tableRows = html.match(tableRowRegex) || [];
        for (const row of tableRows) {
            // Look for SEG: markers in the row
            const segmentMarkerRegex = /SEG:([a-f0-9-]+)/i;
            const markerMatch = row.match(segmentMarkerRegex);
            if (markerMatch) {
                const segmentId = markerMatch[1];
                // Extract text from the second column (target text)
                const cellRegex = /<td[^>]*>(.*?)<\/td>/gs;
                const cells = row.match(cellRegex) || [];
                if (cells.length >= 2) {
                    // Get the second cell (target text)
                    const targetCell = cells[1];
                    // Remove HTML tags and decode entities
                    const targetText = targetCell
                        .replace(/<[^>]*>/g, '') // Remove HTML tags
                        .replace(/&nbsp;/g, ' ') // Replace non-breaking spaces
                        .replace(/&amp;/g, '&') // Decode ampersands
                        .replace(/&lt;/g, '<') // Decode less than
                        .replace(/&gt;/g, '>') // Decode greater than
                        .replace(/&quot;/g, '"') // Decode quotes
                        .trim();
                    segmentUpdates.push({ segmentId, targetText });
                }
                else {
                    warnings.push(`Row with segment ${segmentId} has unexpected structure`);
                }
            }
        }
        if (segmentUpdates.length === 0) {
            throw (0, errorHandler_1.createError)('No valid segment markers found in the DOCX file', 400);
        }
        // Verify segments exist and update them
        const updatedSegments = [];
        const notFoundSegments = [];
        for (const update of segmentUpdates) {
            const segment = await prisma.segment.findFirst({
                where: {
                    id: update.segmentId,
                    document: {
                        projectId: task.projectId,
                    },
                },
            });
            if (segment) {
                await prisma.segment.update({
                    where: { id: update.segmentId },
                    data: { targetText: update.targetText },
                });
                updatedSegments.push({ id: update.segmentId, targetText: update.targetText });
            }
            else {
                notFoundSegments.push(update.segmentId);
                warnings.push(`Segment ${update.segmentId} not found or doesn't belong to this task`);
            }
        }
        // Create a new version with the updated segments
        const nextVersionNumber = (task.versions[0]?.number || 0) + 1;
        // Serialize the updated segments into a text blob
        const textBlob = updatedSegments
            .map(segment => segment.targetText)
            .join('\n');
        // Create a new TARGET Document and DocumentText for the version
        const versionDocument = await prisma.document.create({
            data: {
                projectId: task.projectId,
                kind: 'TARGET',
                language: task.language,
                originalFileName: `import-v${nextVersionNumber}.docx`,
                storagePath: null,
            },
        });
        await prisma.documentText.create({
            data: {
                documentId: versionDocument.id,
                text: textBlob,
            },
        });
        // Create the version record
        const version = await prisma.version.create({
            data: {
                taskId: task.id,
                documentId: versionDocument.id,
                number: nextVersionNumber,
                createdBy: 'system', // TODO: Get from auth
                summary: `Import from DOCX - ${updatedSegments.length} segments updated`,
            },
        });
        // Emit activity for version creation from DOCX import
        const activityService = new activityService_1.ActivityService(prisma);
        await activityService.createActivity('system', // TODO: Get from auth
        task.projectId, 'VERSION_CREATED', {
            versionNumber: version.number,
            segmentsUpdated: updatedSegments.length,
            summary: version.summary,
            source: 'DOCX_IMPORT',
        }, taskId);
        res.json({
            success: true,
            version,
            updatedSegments: updatedSegments.length,
            warnings: warnings.length > 0 ? warnings : undefined,
            notFoundSegments: notFoundSegments.length > 0 ? notFoundSegments : undefined,
        });
    }
    catch (error) {
        next(error);
    }
});
// PATCH /api/tasks/:taskId/segments/:segmentId/apply-fix - Apply suggested fix to a segment
router.patch('/:taskId/segments/:segmentId/apply-fix', async (req, res, next) => {
    try {
        const { taskId, segmentId } = req.params;
        const { suggestedFix } = req.body;
        if (!suggestedFix) {
            return res.status(400).json({ error: 'Suggested fix is required' });
        }
        const prisma = req.prisma;
        // Validate that the task exists
        const task = await prisma.task.findUnique({
            where: { id: taskId },
        });
        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }
        // Find the target document for this task's language
        const targetDocument = await prisma.document.findFirst({
            where: {
                projectId: task.projectId,
                kind: 'TARGET',
                language: task.language,
            },
        });
        if (!targetDocument) {
            return res.status(404).json({ error: 'Target document not found for this task' });
        }
        // Validate that the segment exists and belongs to the target document
        const segment = await prisma.segment.findUnique({
            where: {
                id: segmentId,
                documentId: targetDocument.id,
            },
        });
        if (!segment) {
            return res.status(404).json({ error: 'Segment not found' });
        }
        // Get the latest version for this document
        const latestVersion = await prisma.version.findFirst({
            where: { documentId: targetDocument.id },
            orderBy: { createdAt: 'desc' },
        });
        // If no version exists, we'll create the first version (version 1)
        const nextVersionNumber = latestVersion ? latestVersion.number + 1 : 1;
        // Get the latest evaluation to find the specific problematic text
        const latestEvaluation = await prisma.evaluationRun.findFirst({
            where: { taskId },
            orderBy: { createdAt: 'desc' },
        });
        let updatedTargetText = segment.targetText;
        if (latestEvaluation) {
            // Get the segment score for this specific segment
            const segmentScore = await prisma.segmentScore.findFirst({
                where: {
                    evaluationRunId: latestEvaluation.id,
                    segmentIndex: segment.index
                },
            });
            if (segmentScore) {
                const evidence = segmentScore.evidence ? JSON.parse(segmentScore.evidence) : null;
                if (evidence?.error_spans?.target && segmentScore.suggestedFix) {
                    // Replace only the problematic text with the suggested fix
                    const problematicText = evidence.error_spans.target;
                    const fixText = segmentScore.suggestedFix;
                    // Use the suggested fix from the request if provided, otherwise use the one from evaluation
                    const finalFix = suggestedFix || fixText;
                    // Replace the problematic text with the fix
                    updatedTargetText = (segment.targetText || '').replace(problematicText, finalFix);
                }
                else {
                    // Fallback: if no specific error spans, replace the entire text (old behavior)
                    updatedTargetText = suggestedFix;
                }
            }
            else {
                // Fallback: if no segment score, replace the entire text (old behavior)
                updatedTargetText = suggestedFix;
            }
        }
        else {
            // Fallback: if no evaluation data, replace the entire text (old behavior)
            updatedTargetText = suggestedFix;
        }
        // Update the segment with the granular fix
        const updatedSegment = await prisma.segment.update({
            where: { id: segmentId },
            data: {
                targetText: updatedTargetText,
            },
        });
        // Create a new version with the updated segment
        const newVersion = await prisma.version.create({
            data: {
                taskId: taskId,
                documentId: targetDocument.id,
                number: nextVersionNumber,
                createdBy: 'system', // TODO: Get from auth
                summary: `Applied suggested fix to segment ${segment.index}`,
            },
        });
        // Log activity
        const activityService = new activityService_1.ActivityService(prisma);
        await activityService.createActivity('system', // actor
        task.projectId, 'VERSION_CREATED', {
            segmentId,
            suggestedFix,
            previousText: segment.targetText,
        }, taskId);
        res.json({
            success: true,
            segment: updatedSegment,
            newVersion: newVersion,
        });
    }
    catch (error) {
        console.error('Error applying fix:', error);
        next((0, errorHandler_1.createError)('Failed to apply fix', 500));
    }
});
exports.default = router;
//# sourceMappingURL=segments.js.map