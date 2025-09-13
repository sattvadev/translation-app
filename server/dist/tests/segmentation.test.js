"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const segmentation_1 = require("../utils/segmentation");
describe('Segmentation Utils', () => {
    describe('splitIntoSegments', () => {
        it('should split text into sentences', () => {
            const text = 'Hello world. This is a test. How are you?';
            const segments = (0, segmentation_1.splitIntoSegments)(text);
            expect(segments).toHaveLength(3);
            expect(segments[0]).toBe('Hello world.');
            expect(segments[1]).toBe('This is a test.');
            expect(segments[2]).toBe('How are you?');
        });
        it('should handle empty text', () => {
            const segments = (0, segmentation_1.splitIntoSegments)('');
            expect(segments).toHaveLength(0);
        });
        it('should handle text with no sentences', () => {
            const segments = (0, segmentation_1.splitIntoSegments)('   ');
            expect(segments).toHaveLength(0);
        });
        it('should handle single sentence', () => {
            const text = 'This is a single sentence.';
            const segments = (0, segmentation_1.splitIntoSegments)(text);
            expect(segments).toHaveLength(1);
            expect(segments[0]).toBe('This is a single sentence.');
        });
    });
    describe('alignSegments', () => {
        it('should align segments of equal length', () => {
            const source = ['Hello.', 'World.'];
            const target = ['Hola.', 'Mundo.'];
            const result = (0, segmentation_1.alignSegments)(source, target);
            expect(result.segments).toEqual(['Hello.', 'World.']);
            expect(result.hasMisalignment).toBe(false);
        });
        it('should pad shorter target array', () => {
            const source = ['Hello.', 'World.', 'Test.'];
            const target = ['Hola.', 'Mundo.'];
            const result = (0, segmentation_1.alignSegments)(source, target);
            expect(result.segments).toEqual(['Hello.', 'World.', 'Test.']);
            expect(result.hasMisalignment).toBe(true);
        });
        it('should pad shorter source array', () => {
            const source = ['Hello.', 'World.'];
            const target = ['Hola.', 'Mundo.', 'Prueba.'];
            const result = (0, segmentation_1.alignSegments)(source, target);
            expect(result.segments).toEqual(['Hello.', 'World.', '']);
            expect(result.hasMisalignment).toBe(true);
        });
        it('should handle empty arrays', () => {
            const result = (0, segmentation_1.alignSegments)([], []);
            expect(result.segments).toEqual([]);
            expect(result.hasMisalignment).toBe(false);
        });
    });
    describe('createSegmentPairs', () => {
        it('should create aligned segment pairs', () => {
            const sourceText = 'Hello world. This is a test.';
            const targetText = 'Hola mundo. Esto es una prueba.';
            const result = (0, segmentation_1.createSegmentPairs)(sourceText, targetText);
            expect(result.sourceSegments).toHaveLength(2);
            expect(result.targetSegments).toHaveLength(2);
            expect(result.hasMisalignment).toBe(false);
            expect(result.sourceSegments[0]).toBe('Hello world.');
            expect(result.targetSegments[0]).toBe('Hola mundo.');
        });
        it('should handle misalignment', () => {
            const sourceText = 'Hello world. This is a test. How are you?';
            const targetText = 'Hola mundo. Esto es una prueba.';
            const result = (0, segmentation_1.createSegmentPairs)(sourceText, targetText);
            expect(result.sourceSegments).toHaveLength(3);
            expect(result.targetSegments).toHaveLength(3);
            expect(result.hasMisalignment).toBe(true);
            expect(result.targetSegments[2]).toBe(''); // Padded with empty string
        });
    });
    describe('validateSegments', () => {
        it('should validate correct segment data', () => {
            const segments = [
                { sourceText: 'Hello.', targetText: 'Hola.' },
                { sourceText: 'World.', targetText: 'Mundo.' },
            ];
            expect((0, segmentation_1.validateSegments)(segments)).toBe(true);
        });
        it('should reject invalid segment data', () => {
            const segments = [
                { sourceText: 'Hello.', targetText: 123 }, // Invalid type
                { sourceText: 'World.', targetText: 'Mundo.' },
            ];
            expect((0, segmentation_1.validateSegments)(segments)).toBe(false);
        });
        it('should handle empty array', () => {
            expect((0, segmentation_1.validateSegments)([])).toBe(true);
        });
    });
});
//# sourceMappingURL=segmentation.test.js.map