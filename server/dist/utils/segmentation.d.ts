export interface SegmentationResult {
    segments: string[];
    hasMisalignment: boolean;
}
/**
 * Split text into contextual segments with better length for translation
 * Groups sentences into meaningful chunks for better context
 */
export declare function splitIntoSegments(text: string): string[];
/**
 * Align source and target segments, padding shorter array with empty strings
 */
export declare function alignSegments(sourceSegments: string[], targetSegments: string[]): SegmentationResult;
/**
 * Create segment pairs from aligned source and target text
 * This is the OLD method that causes misalignment - use createSegmentPairsFromSegments instead
 */
export declare function createSegmentPairs(sourceText: string, targetText: string): {
    sourceSegments: string[];
    targetSegments: string[];
    hasMisalignment: boolean;
};
/**
 * Create segment pairs from pre-translated segments
 * This ensures proper 1:1 alignment between source and target segments
 */
export declare function createSegmentPairsFromSegments(sourceSegments: string[], targetSegments: string[]): {
    sourceSegments: string[];
    targetSegments: string[];
    hasMisalignment: boolean;
};
/**
 * Validate segment data before saving
 */
export declare function validateSegments(segments: Array<{
    sourceText: string;
    targetText: string;
}>): boolean;
//# sourceMappingURL=segmentation.d.ts.map