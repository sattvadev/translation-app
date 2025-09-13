"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitIntoSegments = splitIntoSegments;
exports.alignSegments = alignSegments;
exports.createSegmentPairs = createSegmentPairs;
exports.validateSegments = validateSegments;
const sentence_splitter_1 = require("sentence-splitter");
/**
 * Split text into sentence-like segments using sentence-splitter
 */
function splitIntoSegments(text) {
    if (!text || text.trim().length === 0) {
        return [];
    }
    const sentences = (0, sentence_splitter_1.split)(text);
    return sentences
        .filter(sentence => sentence.type === 'Sentence')
        .map(sentence => sentence.raw.trim())
        .filter(segment => segment.length > 0);
}
/**
 * Align source and target segments, padding shorter array with empty strings
 */
function alignSegments(sourceSegments, targetSegments) {
    const maxLength = Math.max(sourceSegments.length, targetSegments.length);
    const hasMisalignment = sourceSegments.length !== targetSegments.length;
    // Pad shorter array with empty strings
    const alignedSource = [...sourceSegments];
    const alignedTarget = [...targetSegments];
    while (alignedSource.length < maxLength) {
        alignedSource.push('');
    }
    while (alignedTarget.length < maxLength) {
        alignedTarget.push('');
    }
    return {
        segments: alignedSource, // We'll use source segments as the base
        hasMisalignment,
    };
}
/**
 * Create segment pairs from aligned source and target text
 */
function createSegmentPairs(sourceText, targetText) {
    const sourceSegments = splitIntoSegments(sourceText);
    const targetSegments = splitIntoSegments(targetText);
    const alignment = alignSegments(sourceSegments, targetSegments);
    return {
        sourceSegments: alignment.segments,
        targetSegments: targetSegments.length < sourceSegments.length
            ? [...targetSegments, ...Array(sourceSegments.length - targetSegments.length).fill('')]
            : targetSegments.slice(0, sourceSegments.length),
        hasMisalignment: alignment.hasMisalignment,
    };
}
/**
 * Validate segment data before saving
 */
function validateSegments(segments) {
    return segments.every(segment => typeof segment.sourceText === 'string' &&
        typeof segment.targetText === 'string');
}
//# sourceMappingURL=segmentation.js.map