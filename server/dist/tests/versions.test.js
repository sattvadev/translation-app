"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const diff_match_patch_1 = require("diff-match-patch");
describe('Version System', () => {
    let prisma;
    beforeAll(async () => {
        prisma = new client_1.PrismaClient();
    });
    afterAll(async () => {
        await prisma.$disconnect();
    });
    beforeEach(async () => {
        // Clean up test data
        await prisma.version.deleteMany();
        await prisma.documentText.deleteMany();
        await prisma.document.deleteMany();
        await prisma.segment.deleteMany();
        await prisma.task.deleteMany();
        await prisma.project.deleteMany();
    });
    describe('Version Numbering', () => {
        it('should create version 1 for the first save', async () => {
            // Create test project and task
            const project = await prisma.project.create({
                data: {
                    name: 'test-project',
                    title: 'Test Project',
                },
            });
            const task = await prisma.task.create({
                data: {
                    projectId: project.id,
                    language: 'es',
                    status: 'NEW',
                },
            });
            // Create source document
            const sourceDoc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'SOURCE',
                    language: 'en',
                    originalFileName: 'source.txt',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: sourceDoc.id,
                    text: 'Hello world\nThis is a test',
                },
            });
            // Create target document
            const targetDoc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'target.txt',
                },
            });
            // Create segments
            await prisma.segment.createMany({
                data: [
                    {
                        documentId: targetDoc.id,
                        index: 0,
                        sourceText: 'Hello world',
                        targetText: 'Hola mundo',
                    },
                    {
                        documentId: targetDoc.id,
                        index: 1,
                        sourceText: 'This is a test',
                        targetText: 'Esto es una prueba',
                    },
                ],
            });
            // Simulate save all - create version
            const segments = await prisma.segment.findMany({
                where: { documentId: targetDoc.id },
                orderBy: { index: 'asc' },
            });
            const textBlob = segments
                .map(segment => segment.targetText || '')
                .join('\n');
            const versionDocument = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'version-1',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: versionDocument.id,
                    text: textBlob,
                },
            });
            const version = await prisma.version.create({
                data: {
                    taskId: task.id,
                    documentId: versionDocument.id,
                    number: 1,
                    createdBy: 'system',
                    summary: 'Version 1 - Initial save',
                },
            });
            expect(version.number).toBe(1);
            expect(version.taskId).toBe(task.id);
            expect(version.createdBy).toBe('system');
        });
        it('should increment version number for subsequent saves', async () => {
            // Create test project and task
            const project = await prisma.project.create({
                data: {
                    name: 'test-project',
                    title: 'Test Project',
                },
            });
            const task = await prisma.task.create({
                data: {
                    projectId: project.id,
                    language: 'es',
                    status: 'NEW',
                },
            });
            // Create first version
            const version1Doc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'version-1',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: version1Doc.id,
                    text: 'Hola mundo\nEsto es una prueba',
                },
            });
            const version1 = await prisma.version.create({
                data: {
                    taskId: task.id,
                    documentId: version1Doc.id,
                    number: 1,
                    createdBy: 'system',
                    summary: 'Version 1',
                },
            });
            // Create second version
            const version2Doc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'version-2',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: version2Doc.id,
                    text: 'Hola mundo\nEsto es una prueba actualizada',
                },
            });
            const version2 = await prisma.version.create({
                data: {
                    taskId: task.id,
                    documentId: version2Doc.id,
                    number: 2,
                    createdBy: 'system',
                    summary: 'Version 2',
                },
            });
            expect(version1.number).toBe(1);
            expect(version2.number).toBe(2);
            expect(version2.taskId).toBe(task.id);
        });
        it('should get next version number correctly', async () => {
            // Create test project and task
            const project = await prisma.project.create({
                data: {
                    name: 'test-project',
                    title: 'Test Project',
                },
            });
            const task = await prisma.task.create({
                data: {
                    projectId: project.id,
                    language: 'es',
                    status: 'NEW',
                },
            });
            // Create versions 1, 2, 3
            for (let i = 1; i <= 3; i++) {
                const versionDoc = await prisma.document.create({
                    data: {
                        projectId: project.id,
                        kind: 'TARGET',
                        language: 'es',
                        originalFileName: `version-${i}`,
                    },
                });
                await prisma.documentText.create({
                    data: {
                        documentId: versionDoc.id,
                        text: `Version ${i} content`,
                    },
                });
                await prisma.version.create({
                    data: {
                        taskId: task.id,
                        documentId: versionDoc.id,
                        number: i,
                        createdBy: 'system',
                        summary: `Version ${i}`,
                    },
                });
            }
            // Get the last version to determine next number
            const lastVersion = await prisma.version.findFirst({
                where: { taskId: task.id },
                orderBy: { number: 'desc' },
            });
            const nextVersionNumber = (lastVersion?.number || 0) + 1;
            expect(nextVersionNumber).toBe(4);
        });
    });
    describe('Diff Generation', () => {
        it('should generate word-level diff between versions', () => {
            const dmp = new diff_match_patch_1.diff_match_patch();
            const text1 = 'Hello world\nThis is a test';
            const text2 = 'Hello beautiful world\nThis is a great test';
            const diffs = dmp.diff_main(text1, text2);
            dmp.diff_cleanupSemantic(diffs);
            // Convert to our structured format
            const diffOps = diffs.map(([operation, text]) => ({
                type: operation === 1 ? 'insert' : operation === -1 ? 'delete' : 'equal',
                text,
            }));
            expect(diffOps.length).toBeGreaterThan(0);
            // Should have some insertions and equal parts
            const hasInserts = diffOps.some(op => op.type === 'insert');
            const hasEqual = diffOps.some(op => op.type === 'equal');
            expect(hasInserts).toBe(true);
            expect(hasEqual).toBe(true);
        });
        it('should handle identical text correctly', () => {
            const dmp = new diff_match_patch_1.diff_match_patch();
            const text1 = 'Hello world';
            const text2 = 'Hello world';
            const diffs = dmp.diff_main(text1, text2);
            dmp.diff_cleanupSemantic(diffs);
            const diffOps = diffs.map(([operation, text]) => ({
                type: operation === 1 ? 'insert' : operation === -1 ? 'delete' : 'equal',
                text,
            }));
            // Should only have equal operations
            const allEqual = diffOps.every(op => op.type === 'equal');
            expect(allEqual).toBe(true);
            expect(diffOps[0].text).toBe('Hello world');
        });
        it('should handle completely different text', () => {
            const dmp = new diff_match_patch_1.diff_match_patch();
            const text1 = 'Hello world';
            const text2 = 'Goodbye universe';
            const diffs = dmp.diff_main(text1, text2);
            dmp.diff_cleanupSemantic(diffs);
            const diffOps = diffs.map(([operation, text]) => ({
                type: operation === 1 ? 'insert' : operation === -1 ? 'delete' : 'equal',
                text,
            }));
            // Should have both delete and insert operations
            const hasInserts = diffOps.some(op => op.type === 'insert');
            const hasDeletes = diffOps.some(op => op.type === 'delete');
            expect(hasInserts).toBe(true);
            expect(hasDeletes).toBe(true);
        });
    });
    describe('Version Immutability', () => {
        it('should not allow duplicate version numbers for the same task', async () => {
            // Create test project and task
            const project = await prisma.project.create({
                data: {
                    name: 'test-project',
                    title: 'Test Project',
                },
            });
            const task = await prisma.task.create({
                data: {
                    projectId: project.id,
                    language: 'es',
                    status: 'NEW',
                },
            });
            // Create first version
            const version1Doc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'version-1',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: version1Doc.id,
                    text: 'Version 1 content',
                },
            });
            await prisma.version.create({
                data: {
                    taskId: task.id,
                    documentId: version1Doc.id,
                    number: 1,
                    createdBy: 'system',
                    summary: 'Version 1',
                },
            });
            // Try to create another version with the same number
            const version2Doc = await prisma.document.create({
                data: {
                    projectId: project.id,
                    kind: 'TARGET',
                    language: 'es',
                    originalFileName: 'version-1-duplicate',
                },
            });
            await prisma.documentText.create({
                data: {
                    documentId: version2Doc.id,
                    text: 'Version 1 duplicate content',
                },
            });
            // This should fail due to unique constraint
            await expect(prisma.version.create({
                data: {
                    taskId: task.id,
                    documentId: version2Doc.id,
                    number: 1, // Same number as first version
                    createdBy: 'system',
                    summary: 'Version 1 duplicate',
                },
            })).rejects.toThrow();
        });
    });
});
//# sourceMappingURL=versions.test.js.map