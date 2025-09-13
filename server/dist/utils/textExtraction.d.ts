export interface TextExtractionResult {
    text: string;
    success: boolean;
    error?: string;
}
/**
 * Extract text from a file based on its extension
 */
export declare function extractTextFromFile(filePath: string): Promise<TextExtractionResult>;
/**
 * Get preview text (first 30 lines)
 */
export declare function getPreviewText(text: string, maxLines?: number): string;
/**
 * Validate text content
 */
export declare function validateText(text: string): {
    isValid: boolean;
    error?: string;
};
//# sourceMappingURL=textExtraction.d.ts.map