export interface SegmentationResult {
    segments: string[];
    hasMisalignment: boolean;
}
/**
 * Split text into sentence-like segments using sentence-splitter
 */
export declare function splitIntoSegments(text: string): string[];
/**
 * Align source and target segments, padding shorter array with empty strings
 */
export declare function alignSegments(sourceSegments: string[], targetSegments: string[]): SegmentationResult;
/**
 * Create segment pairs from aligned source and target text
 */
export declare function createSegmentPairs(sourceText: string, targetText: string): {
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