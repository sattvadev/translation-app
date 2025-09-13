"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const textExtraction_1 = require("../utils/textExtraction");
// Mock mammoth
jest.mock('mammoth', () => ({
    extractRawText: jest.fn(),
}));
// Mock fs
jest.mock('fs', () => ({
    readFileSync: jest.fn(),
}));
describe('Text Extraction Utils', () => {
    const mockMammoth = require('mammoth');
    const mockFs = require('fs');
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('getPreviewText', () => {
        it('should return first 30 lines by default', () => {
            const text = Array(50).fill('Line content').join('\n');
            const preview = (0, textExtraction_1.getPreviewText)(text);
            const lines = preview.split('\n');
            expect(lines).toHaveLength(30);
        });
        it('should return first N lines when specified', () => {
            const text = Array(20).fill('Line content').join('\n');
            const preview = (0, textExtraction_1.getPreviewText)(text, 10);
            const lines = preview.split('\n');
            expect(lines).toHaveLength(10);
        });
        it('should handle text with fewer lines than requested', () => {
            const text = 'Line 1\nLine 2\nLine 3';
            const preview = (0, textExtraction_1.getPreviewText)(text, 10);
            const lines = preview.split('\n');
            expect(lines).toHaveLength(3);
        });
    });
    describe('validateText', () => {
        it('should validate non-empty text', () => {
            const result = (0, textExtraction_1.validateText)('This is valid text');
            expect(result.isValid).toBe(true);
            expect(result.error).toBeUndefined();
        });
        it('should reject empty text', () => {
            const result = (0, textExtraction_1.validateText)('');
            expect(result.isValid).toBe(false);
            expect(result.error).toBe('Text content cannot be empty');
        });
        it('should reject whitespace-only text', () => {
            const result = (0, textExtraction_1.validateText)('   \n\t  ');
            expect(result.isValid).toBe(false);
            expect(result.error).toBe('Text content cannot be empty');
        });
        it('should reject text that is too large', () => {
            const largeText = 'a'.repeat(1000001);
            const result = (0, textExtraction_1.validateText)(largeText);
            expect(result.isValid).toBe(false);
            expect(result.error).toBe('Text content is too large (max 1MB)');
        });
    });
    describe('extractTextFromFile', () => {
        it('should extract text from TXT file', async () => {
            const mockText = 'This is test content';
            mockFs.readFileSync.mockReturnValue(mockText);
            const result = await (0, textExtraction_1.extractTextFromFile)('/path/to/test.txt');
            expect(result.success).toBe(true);
            expect(result.text).toBe(mockText);
            expect(result.error).toBeUndefined();
        });
        it('should extract text from DOCX file', async () => {
            const mockText = 'This is DOCX content';
            mockMammoth.extractRawText.mockResolvedValue({ value: mockText });
            const result = await (0, textExtraction_1.extractTextFromFile)('/path/to/test.docx');
            expect(result.success).toBe(true);
            expect(result.text).toBe(mockText);
            expect(result.error).toBeUndefined();
            expect(mockMammoth.extractRawText).toHaveBeenCalledWith({ path: '/path/to/test.docx' });
        });
        it('should reject unsupported file types', async () => {
            const result = await (0, textExtraction_1.extractTextFromFile)('/path/to/test.pdf');
            expect(result.success).toBe(false);
            expect(result.text).toBe('');
            expect(result.error).toBe('Unsupported file type: .pdf');
        });
        it('should handle file read errors', async () => {
            mockFs.readFileSync.mockImplementation(() => {
                throw new Error('File not found');
            });
            const result = await (0, textExtraction_1.extractTextFromFile)('/path/to/nonexistent.txt');
            expect(result.success).toBe(false);
            expect(result.text).toBe('');
            expect(result.error).toBe('File not found');
        });
        it('should handle DOCX extraction errors', async () => {
            mockMammoth.extractRawText.mockRejectedValue(new Error('Corrupt DOCX file'));
            const result = await (0, textExtraction_1.extractTextFromFile)('/path/to/corrupt.docx');
            expect(result.success).toBe(false);
            expect(result.text).toBe('');
            expect(result.error).toBe('Corrupt DOCX file');
        });
    });
});
//# sourceMappingURL=textExtraction.test.js.map