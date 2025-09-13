import * as mammoth from 'mammoth';
import * as fs from 'fs';
import * as path from 'path';

export interface TextExtractionResult {
  text: string;
  success: boolean;
  error?: string;
}

/**
 * Extract text from a file based on its extension
 */
export async function extractTextFromFile(filePath: string): Promise<TextExtractionResult> {
  try {
    const ext = path.extname(filePath).toLowerCase();
    
    switch (ext) {
      case '.txt':
        return extractTextFromTxt(filePath);
      case '.docx':
        return extractTextFromDocx(filePath);
      default:
        return {
          text: '',
          success: false,
          error: `Unsupported file type: ${ext}`
        };
    }
  } catch (error) {
    return {
      text: '',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

/**
 * Extract text from a TXT file
 */
function extractTextFromTxt(filePath: string): TextExtractionResult {
  try {
    const text = fs.readFileSync(filePath, 'utf-8');
    return {
      text: text.trim(),
      success: true
    };
  } catch (error) {
    return {
      text: '',
      success: false,
      error: error instanceof Error ? error.message : 'Failed to read TXT file'
    };
  }
}

/**
 * Extract text from a DOCX file using mammoth
 */
async function extractTextFromDocx(filePath: string): Promise<TextExtractionResult> {
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    return {
      text: result.value.trim(),
      success: true
    };
  } catch (error) {
    return {
      text: '',
      success: false,
      error: error instanceof Error ? error.message : 'Failed to extract text from DOCX file'
    };
  }
}

/**
 * Get preview text (first 30 lines)
 */
export function getPreviewText(text: string, maxLines: number = 30): string {
  const lines = text.split('\n');
  return lines.slice(0, maxLines).join('\n');
}

/**
 * Validate text content
 */
export function validateText(text: string): { isValid: boolean; error?: string } {
  if (!text || text.trim().length === 0) {
    return {
      isValid: false,
      error: 'Text content cannot be empty'
    };
  }
  
  if (text.length > 1000000) { // 1MB limit
    return {
      isValid: false,
      error: 'Text content is too large (max 1MB)'
    };
  }
  
  return { isValid: true };
}
