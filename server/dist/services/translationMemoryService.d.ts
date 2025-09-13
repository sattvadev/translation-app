import { PrismaClient, TranslationUnit } from '@prisma/client';
import { TranslationMemoryResponse } from '../types';
export declare class TranslationMemoryService {
    private prisma;
    constructor(prisma: PrismaClient);
    findMatches(projectId: string, language: string, sourceSegments: string[]): Promise<TranslationMemoryResponse>;
    saveTranslationUnits(projectId: string, language: string, units: Array<{
        sourceSegment: string;
        targetSegment: string;
    }>): Promise<{
        saved: number;
        updated: number;
    }>;
    getTranslationUnits(projectId: string, language: string, limit?: number): Promise<TranslationUnit[]>;
    deleteTranslationUnit(id: string): Promise<void>;
}
//# sourceMappingURL=translationMemoryService.d.ts.map