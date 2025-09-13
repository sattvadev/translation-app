"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTextFromFile = extractTextFromFile;
exports.getPreviewText = getPreviewText;
exports.validateText = validateText;
const mammoth = __importStar(require("mammoth"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * Extract text from a file based on its extension
 */
async function extractTextFromFile(filePath) {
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
    }
    catch (error) {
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
function extractTextFromTxt(filePath) {
    try {
        const text = fs.readFileSync(filePath, 'utf-8');
        return {
            text: text.trim(),
            success: true
        };
    }
    catch (error) {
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
async function extractTextFromDocx(filePath) {
    try {
        const result = await mammoth.extractRawText({ path: filePath });
        return {
            text: result.value.trim(),
            success: true
        };
    }
    catch (error) {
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
function getPreviewText(text, maxLines = 30) {
    const lines = text.split('\n');
    return lines.slice(0, maxLines).join('\n');
}
/**
 * Validate text content
 */
function validateText(text) {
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
//# sourceMappingURL=textExtraction.js.map