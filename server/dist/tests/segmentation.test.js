"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const segmentation_1 = require("../utils/segmentation");
describe('Segmentation Utils', () => {
    describe('splitIntoSegments', () => {
        it('should group sentences into contextual segments', () => {
            const text = 'Hello world. This is a test. How are you?';
            const segments = (0, segmentation_1.splitIntoSegments)(text);
            // With the new logic, short sentences get grouped together
            expect(segments).toHaveLength(1);
            expect(segments[0]).toBe('Hello world. This is a test. How are you?');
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
        it('should split longer text into multiple contextual segments', () => {
            const text = 'This is the first sentence with some content. This is the second sentence that adds more context. This is the third sentence that continues the thought. This is a fourth sentence that might be grouped separately. This is a fifth sentence that could be in the same group. This is a sixth sentence that might start a new group.';
            const segments = (0, segmentation_1.splitIntoSegments)(text);
            // Should create multiple segments due to length
            expect(segments.length).toBeGreaterThan(1);
            expect(segments.length).toBeLessThanOrEqual(3); // Should group sentences together
            // Each segment should contain multiple sentences
            segments.forEach(segment => {
                expect(segment.length).toBeGreaterThan(50); // Minimum segment length
                expect(segment.length).toBeLessThanOrEqual(500); // Maximum segment length
            });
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
            // With contextual grouping, these short sentences get grouped together
            expect(result.sourceSegments).toHaveLength(1);
            expect(result.targetSegments).toHaveLength(1);
            expect(result.hasMisalignment).toBe(false);
            expect(result.sourceSegments[0]).toBe('Hello world. This is a test.');
            expect(result.targetSegments[0]).toBe('Hola mundo. Esto es una prueba.');
        });
        it('should handle misalignment', () => {
            const sourceText = 'Hello world. This is a test. How are you?';
            const targetText = 'Hola mundo. Esto es una prueba.';
            const result = (0, segmentation_1.createSegmentPairs)(sourceText, targetText);
            // With contextual grouping, source gets 1 segment, target gets 1 segment
            expect(result.sourceSegments).toHaveLength(1);
            expect(result.targetSegments).toHaveLength(1);
            expect(result.hasMisalignment).toBe(false);
            expect(result.sourceSegments[0]).toBe('Hello world. This is a test. How are you?');
            expect(result.targetSegments[0]).toBe('Hola mundo. Esto es una prueba.');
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