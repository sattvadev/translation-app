import { PrismaClient, GlossaryTerm } from '@prisma/client';
import { CreateGlossaryTermRequest, UpdateGlossaryTermRequest } from '../types';
export declare class GlossaryService {
    private prisma;
    constructor(prisma: PrismaClient);
    createTerm(projectId: string, data: CreateGlossaryTermRequest): Promise<GlossaryTerm>;
    updateTerm(id: string, data: UpdateGlossaryTermRequest): Promise<GlossaryTerm>;
    deleteTerm(id: string): Promise<void>;
    getTermsByProject(projectId: string, language?: string): Promise<GlossaryTerm[]>;
    getTermsByLanguage(projectId: string, language: string): Promise<GlossaryTerm[]>;
    findTermMatches(projectId: string, language: string, text: string): Promise<Array<{
        term: GlossaryTerm;
        startIndex: number;
        endIndex: number;
    }>>;
    private escapeRegex;
}
//# sourceMappingURL=glossaryService.d.ts.map