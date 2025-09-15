"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fileUpload_1 = require("../utils/fileUpload");
const textExtraction_1 = require("../utils/textExtraction");
const translationService_1 = require("../services/translationService");
const segmentation_1 = require("../utils/segmentation");
const errorHandler_1 = require("../middleware/errorHandler");
const activityService_1 = require("../services/activityService");
const router = (0, express_1.Router)();
// Helper to parse assignees JSON
const parseAssignees = (assignees) => {
    try {
        return JSON.parse(assignees);
    }
    catch {
        return [];
    }
};
// Helper to format task with parsed assignees
const formatTask = (task) => ({
    ...task,
    assignees: parseAssignees(task.assignees),
});
// POST /api/projects - Create project
router.post('/', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { name, title } = req.body;
        if (!name || !title) {
            throw (0, errorHandler_1.createError)('Name and title are required', 400);
        }
        const project = await prisma.project.create({
            data: { name, title },
        });
        const response = { project };
        res.status(201).json(response);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/projects - List projects
router.get('/', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const projects = await prisma.project.findMany({
            include: {
                _count: {
                    select: { tasks: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
        const projectsWithCounts = projects.map(project => ({
            ...project,
            taskCount: project._count.tasks,
        }));
        const response = { projects: projectsWithCounts };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/projects/:id - Get project
router.get('/:id', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const project = await prisma.project.findUnique({
            where: { id },
            include: {
                documents: {
                    include: {
                        documentText: true,
                    },
                },
                tasks: true,
            },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        const response = {
            project: project
        };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/projects/:id - Delete project
router.delete('/:id', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        // Check if project exists
        const project = await prisma.project.findUnique({
            where: { id },
            include: {
                documents: true,
                tasks: true,
            },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        // Delete project and all related data in a transaction
        await prisma.$transaction(async (tx) => {
            // Delete all segments first (they reference documents)
            await tx.segment.deleteMany({
                where: {
                    document: {
                        projectId: id,
                    },
                },
            });
            // Delete all document texts
            await tx.documentText.deleteMany({
                where: {
                    document: {
                        projectId: id,
                    },
                },
            });
            // Delete all documents
            await tx.document.deleteMany({
                where: { projectId: id },
            });
            // Delete all tasks
            await tx.task.deleteMany({
                where: { projectId: id },
            });
            // Delete all activities
            await tx.activity.deleteMany({
                where: { projectId: id },
            });
            // Finally delete the project
            await tx.project.delete({
                where: { id },
            });
        });
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
// POST /api/projects/:id/documents/source - Upload source document (paste, txt, docx)
router.post('/:id/documents/source', fileUpload_1.upload.single('file'), async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const { language, text, mode } = req.body;
        if (!language) {
            throw (0, errorHandler_1.createError)('Language is required', 400);
        }
        // Check if project exists
        const project = await prisma.project.findUnique({
            where: { id },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        let documentData = {
            projectId: id,
            kind: 'SOURCE',
            language,
            originalFileName: null,
            storagePath: null,
        };
        let extractedText = '';
        let preview = '';
        // Handle different modes
        if (mode === 'paste') {
            // Paste mode - text is provided directly
            if (!text || text.trim().length === 0) {
                throw (0, errorHandler_1.createError)('Text content cannot be empty', 400);
            }
            extractedText = text.trim();
            preview = (0, textExtraction_1.getPreviewText)(extractedText);
        }
        else if ((mode === 'txt' || mode === 'docx') && req.file) {
            // File upload mode
            const filePath = req.file.path;
            const originalFileName = req.file.originalname;
            documentData.originalFileName = originalFileName;
            documentData.storagePath = filePath;
            // Extract text from file
            const extractionResult = await (0, textExtraction_1.extractTextFromFile)(filePath);
            if (!extractionResult.success) {
                // Clean up uploaded file if extraction failed
                (0, fileUpload_1.deleteFile)(filePath);
                throw (0, errorHandler_1.createError)(extractionResult.error || 'Failed to extract text from file', 400);
            }
            extractedText = extractionResult.text;
            preview = (0, textExtraction_1.getPreviewText)(extractedText);
        }
        else {
            throw (0, errorHandler_1.createError)('Invalid mode or missing file', 400);
        }
        // Validate extracted text
        const validation = (0, textExtraction_1.validateText)(extractedText);
        if (!validation.isValid) {
            // Clean up uploaded file if validation failed
            if (req.file) {
                (0, fileUpload_1.deleteFile)(req.file.path);
            }
            throw (0, errorHandler_1.createError)(validation.error || 'Invalid text content', 400);
        }
        // Create document, document text, and segments in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const document = await tx.document.create({
                data: documentData,
            });
            const documentText = await tx.documentText.create({
                data: {
                    documentId: document.id,
                    text: extractedText,
                },
            });
            // Create segments for the source document
            const sourceSegments = (0, segmentation_1.splitIntoSegments)(extractedText);
            const segments = [];
            for (let i = 0; i < sourceSegments.length; i++) {
                const segment = await tx.segment.create({
                    data: {
                        documentId: document.id,
                        index: i,
                        sourceText: sourceSegments[i],
                        targetText: null,
                    },
                });
                segments.push(segment);
            }
            console.log(`📝 Created ${segments.length} source segments for pasted text`);
            return { document, documentText, segments };
        });
        const response = {
            document: {
                ...result.document,
                documentText: result.documentText,
            },
            preview,
        };
        res.status(201).json(response);
    }
    catch (error) {
        // Clean up uploaded file if there was an error
        if (req.file) {
            (0, fileUpload_1.deleteFile)(req.file.path);
        }
        next(error);
    }
});
// GET /api/projects/:id/tasks - List tasks
router.get('/:id/tasks', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        // Check if project exists
        const project = await prisma.project.findUnique({
            where: { id },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        const tasks = await prisma.task.findMany({
            where: { projectId: id },
            orderBy: { createdAt: 'desc' },
        });
        const formattedTasks = tasks.map(formatTask);
        const response = { tasks: formattedTasks };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
// POST /api/projects/:id/tasks - Create placeholder tasks
router.post('/:id/tasks', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const { languages } = req.body;
        if (!languages || !Array.isArray(languages) || languages.length === 0) {
            throw (0, errorHandler_1.createError)('Languages array is required', 400);
        }
        // Check if project exists
        const project = await prisma.project.findUnique({
            where: { id },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        // Check for existing tasks to avoid duplicates
        const existingTasks = await prisma.task.findMany({
            where: {
                projectId: id,
                language: { in: languages },
            },
        });
        const existingLanguages = existingTasks.map(task => task.language);
        const newLanguages = languages.filter(lang => !existingLanguages.includes(lang));
        if (newLanguages.length === 0) {
            throw (0, errorHandler_1.createError)('Tasks for all specified languages already exist', 400);
        }
        // Create tasks for new languages
        const tasks = await Promise.all(newLanguages.map(language => prisma.task.create({
            data: {
                projectId: id,
                language,
                status: 'NEW',
                assignees: '[]',
            },
        })));
        // Emit activities for task creation (invite)
        const activityService = new activityService_1.ActivityService(prisma);
        await Promise.all(tasks.map(task => activityService.createActivity('system', // TODO: Get from auth
        id, 'INVITED', {
            language: task.language,
            status: task.status,
        }, task.id)));
        const formattedTasks = tasks.map(formatTask);
        const response = { tasks: formattedTasks };
        res.status(201).json(response);
    }
    catch (error) {
        next(error);
    }
});
// GET /api/projects/:id/tasks/:taskId - Get specific task
router.get('/:id/tasks/:taskId', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id, taskId } = req.params;
        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                projectId: id,
            },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Auto-update status from NEW to IN_REVIEW when task is first viewed
        let updatedTask = task;
        if (task.status === 'NEW') {
            updatedTask = await prisma.task.update({
                where: { id: taskId },
                data: { status: 'IN_REVIEW' },
            });
            console.log(`🔄 Auto-updated task ${taskId} status from NEW to IN_REVIEW`);
        }
        const formattedTask = formatTask(updatedTask);
        const response = { task: formattedTask };
        res.json(response);
    }
    catch (error) {
        next(error);
    }
});
// PUT /api/projects/:id/tasks/:taskId - Update task
router.put('/:id/tasks/:taskId', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id, taskId } = req.params;
        const { status, assignees } = req.body;
        // Verify project exists
        const project = await prisma.project.findUnique({
            where: { id },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        // Update task
        const updatedTask = await prisma.task.update({
            where: { id: taskId },
            data: {
                ...(status && { status }),
                ...(assignees && { assignees: JSON.stringify(assignees) }),
            },
        });
        // Parse assignees for response
        const taskWithAssignees = {
            ...updatedTask,
            assignees: JSON.parse(updatedTask.assignees),
        };
        res.json({ task: taskWithAssignees });
    }
    catch (error) {
        next(error);
    }
});
// DELETE /api/projects/:id/tasks/:taskId - Delete task
router.delete('/:id/tasks/:taskId', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id, taskId } = req.params;
        // Verify project exists
        const project = await prisma.project.findUnique({
            where: { id },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        // Check if task exists and belongs to this project
        const task = await prisma.task.findFirst({
            where: {
                id: taskId,
                projectId: id,
            },
        });
        if (!task) {
            throw (0, errorHandler_1.createError)('Task not found', 404);
        }
        // Delete task and all related data in a transaction
        await prisma.$transaction(async (tx) => {
            // Delete all segments for target documents of this task's language
            await tx.segment.deleteMany({
                where: {
                    document: {
                        projectId: id,
                        kind: 'TARGET',
                        language: task.language,
                    },
                },
            });
            // Delete document texts for target documents
            await tx.documentText.deleteMany({
                where: {
                    document: {
                        projectId: id,
                        kind: 'TARGET',
                        language: task.language,
                    },
                },
            });
            // Delete target documents for this language
            await tx.document.deleteMany({
                where: {
                    projectId: id,
                    kind: 'TARGET',
                    language: task.language,
                },
            });
            // Delete all comments for this task
            await tx.comment.deleteMany({
                where: { taskId },
            });
            // Delete all activities for this task
            await tx.activity.deleteMany({
                where: { taskId },
            });
            // Delete all evaluation runs for this task
            await tx.evaluationRun.deleteMany({
                where: { taskId },
            });
            // Delete all versions for this task
            await tx.version.deleteMany({
                where: { taskId },
            });
            // Finally delete the task
            await tx.task.delete({
                where: { id: taskId },
            });
        });
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
// POST /api/projects/:id/translate - Translate source text to multiple languages
router.post('/:id/translate', async (req, res, next) => {
    try {
        const prisma = req.prisma;
        const { id } = req.params;
        const { sourceLanguage, destLanguages } = req.body;
        if (!destLanguages || !Array.isArray(destLanguages) || destLanguages.length === 0) {
            throw (0, errorHandler_1.createError)('destLanguages array is required', 400);
        }
        // Get project and latest source document
        const project = await prisma.project.findUnique({
            where: { id },
            include: {
                documents: {
                    where: { kind: 'SOURCE' },
                    include: {
                        documentText: true,
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                },
            },
        });
        if (!project) {
            throw (0, errorHandler_1.createError)('Project not found', 404);
        }
        if (project.documents.length === 0 || !project.documents[0].documentText) {
            throw (0, errorHandler_1.createError)('No source document found for translation', 400);
        }
        const sourceDocument = project.documents[0];
        const sourceText = sourceDocument.documentText.text;
        let detectedLanguage;
        const results = [];
        const errors = [];
        // Process each destination language
        for (const destLanguage of destLanguages) {
            try {
                // Split source text into segments first
                const sourceSegments = (0, segmentation_1.splitIntoSegments)(sourceText);
                console.log(`Translating ${sourceSegments.length} segments to ${destLanguage}`);
                // Translate each segment individually to ensure proper alignment
                const targetSegments = [];
                let detectedLanguageFromFirstSegment;
                for (let i = 0; i < sourceSegments.length; i++) {
                    const segment = sourceSegments[i];
                    console.log(`Translating segment ${i + 1}/${sourceSegments.length}: "${segment.substring(0, 50)}..."`);
                    const segmentTranslationResult = await translationService_1.translationService.translateText(segment, destLanguage, sourceLanguage === 'auto' ? undefined : sourceLanguage);
                    if (!segmentTranslationResult.success) {
                        console.error(`Failed to translate segment ${i + 1}:`, segmentTranslationResult.error);
                        targetSegments.push(''); // Add empty string for failed translation
                    }
                    else {
                        targetSegments.push(segmentTranslationResult.translatedText);
                        // Capture detected language from first successful translation if auto mode
                        if (sourceLanguage === 'auto' && !detectedLanguageFromFirstSegment && segmentTranslationResult.detectedLanguage) {
                            detectedLanguageFromFirstSegment = segmentTranslationResult.detectedLanguage;
                        }
                    }
                }
                // Capture detected language from first translation if auto mode
                if (sourceLanguage === 'auto' && !detectedLanguage && detectedLanguageFromFirstSegment) {
                    detectedLanguage = detectedLanguageFromFirstSegment;
                }
                // Create segment pairs with proper 1:1 alignment
                const segmentPairs = (0, segmentation_1.createSegmentPairsFromSegments)(sourceSegments, targetSegments);
                // Combine all target segments into full text for document storage
                const fullTranslatedText = targetSegments.join('\n\n');
                // Create or update TARGET document and task in a transaction
                const result = await prisma.$transaction(async (tx) => {
                    // Find existing TARGET document
                    let targetDocument = await tx.document.findFirst({
                        where: {
                            projectId: id,
                            kind: 'TARGET',
                            language: destLanguage,
                        },
                    });
                    // Create TARGET document if it doesn't exist
                    if (!targetDocument) {
                        targetDocument = await tx.document.create({
                            data: {
                                projectId: id,
                                kind: 'TARGET',
                                language: destLanguage,
                                originalFileName: null,
                                storagePath: null,
                                hasMisalignment: false,
                            },
                        });
                    }
                    // Create or update DocumentText
                    const existingDocumentText = await tx.documentText.findUnique({
                        where: { documentId: targetDocument.id },
                    });
                    if (existingDocumentText) {
                        await tx.documentText.update({
                            where: { documentId: targetDocument.id },
                            data: {
                                text: fullTranslatedText,
                            },
                        });
                    }
                    else {
                        await tx.documentText.create({
                            data: {
                                documentId: targetDocument.id,
                                text: fullTranslatedText,
                            },
                        });
                    }
                    // Update document with misalignment flag
                    await tx.document.update({
                        where: { id: targetDocument.id },
                        data: {
                            hasMisalignment: segmentPairs.hasMisalignment,
                        },
                    });
                    // Delete existing segments and create new ones
                    await tx.segment.deleteMany({
                        where: { documentId: targetDocument.id },
                    });
                    // Create new segments
                    const segments = [];
                    for (let i = 0; i < segmentPairs.sourceSegments.length; i++) {
                        const segment = await tx.segment.create({
                            data: {
                                documentId: targetDocument.id,
                                index: i,
                                sourceText: segmentPairs.sourceSegments[i],
                                targetText: segmentPairs.targetSegments[i] || '',
                            },
                        });
                        segments.push(segment);
                    }
                    // Find existing task
                    let task = await tx.task.findFirst({
                        where: {
                            projectId: id,
                            language: destLanguage,
                        },
                    });
                    // Create or update Task
                    if (task) {
                        task = await tx.task.update({
                            where: { id: task.id },
                            data: {
                                status: 'NEW',
                            },
                        });
                    }
                    else {
                        task = await tx.task.create({
                            data: {
                                projectId: id,
                                language: destLanguage,
                                status: 'NEW',
                                assignees: '[]',
                            },
                        });
                    }
                    return {
                        language: destLanguage,
                        taskId: task.id,
                        documentId: targetDocument.id,
                        translatedText: fullTranslatedText,
                        segmentsCreated: segments.length,
                        hasMisalignment: segmentPairs.hasMisalignment,
                        success: true,
                    };
                });
                results.push(result);
            }
            catch (error) {
                console.error(`Translation error for ${destLanguage}:`, error);
                errors.push({
                    language: destLanguage,
                    error: error instanceof Error ? error.message : 'Translation failed',
                });
            }
        }
        // Update project with detected language if auto mode was used
        if (sourceLanguage === 'auto' && detectedLanguage) {
            await prisma.project.update({
                where: { id },
                data: {
                // Note: We need to add sourceLangDetected field to Project model
                // For now, we'll skip this update
                },
            });
        }
        // Emit activities for newly created tasks
        const activityService = new activityService_1.ActivityService(prisma);
        await Promise.all(results
            .filter(result => result.success)
            .map(result => activityService.createActivity('system', // TODO: Get from auth
        id, 'INVITED', {
            language: result.language,
            status: 'NEW',
        }, result.taskId)));
        res.json({
            results,
            errors,
            detectedLanguage,
            totalProcessed: destLanguages.length,
            successful: results.length,
            failed: errors.length,
        });
    }
    catch (error) {
        next(error);
    }
});
// PATCH /api/projects/:id/quality-threshold - Update quality threshold and daily eval limit
router.patch('/projects/:id/quality-threshold', async (req, res, next) => {
    try {
        const { id } = req.params;
        const { qualityThreshold, dailyEvalLimit } = req.body;
        if (qualityThreshold !== undefined && (typeof qualityThreshold !== 'number' || qualityThreshold < 0 || qualityThreshold > 100)) {
            return res.status(400).json({ error: 'Quality threshold must be a number between 0 and 100' });
        }
        if (dailyEvalLimit !== undefined && (typeof dailyEvalLimit !== 'number' || dailyEvalLimit < 1 || dailyEvalLimit > 1000)) {
            return res.status(400).json({ error: 'Daily evaluation limit must be a number between 1 and 1000' });
        }
        const prisma = req.prisma;
        const updateData = {};
        if (qualityThreshold !== undefined)
            updateData.qualityThreshold = qualityThreshold;
        if (dailyEvalLimit !== undefined)
            updateData.dailyEvalLimit = dailyEvalLimit;
        const project = await prisma.project.update({
            where: { id },
            data: updateData,
        });
        res.json({ success: true, project });
    }
    catch (error) {
        console.error('Error updating quality threshold:', error);
        next((0, errorHandler_1.createError)('Failed to update quality threshold', 500));
    }
});
exports.default = router;
//# sourceMappingURL=projects.js.map