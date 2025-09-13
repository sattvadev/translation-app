import multer from 'multer';
export declare const upload: multer.Multer;
/**
 * Get the full storage path for a file
 */
export declare function getStoragePath(projectId: string, filename: string): string;
/**
 * Delete a file from storage
 */
export declare function deleteFile(filePath: string): boolean;
//# sourceMappingURL=fileUpload.d.ts.map