"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlossaryService = void 0;
class GlossaryService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createTerm(projectId, data) {
        return this.prisma.glossaryTerm.create({
            data: {
                projectId,
                sourceTerm: data.sourceTerm,
                targetTerm: data.targetTerm,
                language: data.language,
            },
        });
    }
    async updateTerm(id, data) {
        return this.prisma.glossaryTerm.update({
            where: { id },
            data: {
                sourceTerm: data.sourceTerm,
                targetTerm: data.targetTerm,
                updatedAt: new Date(),
            },
        });
    }
    async deleteTerm(id) {
        await this.prisma.glossaryTerm.delete({
            where: { id },
        });
    }
    async getTermsByProject(projectId, language) {
        return this.prisma.glossaryTerm.findMany({
            where: {
                projectId,
                ...(language && { language }),
            },
            orderBy: {
                sourceTerm: 'asc',
            },
        });
    }
    async getTermsByLanguage(projectId, language) {
        return this.prisma.glossaryTerm.findMany({
            where: {
                projectId,
                language,
            },
            orderBy: {
                sourceTerm: 'asc',
            },
        });
    }
    async findTermMatches(projectId, language, text) {
        const terms = await this.getTermsByLanguage(projectId, language);
        const matches = [];
        for (const term of terms) {
            const regex = new RegExp(`\\b${this.escapeRegex(term.sourceTerm)}\\b`, 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                matches.push({
                    term,
                    startIndex: match.index,
                    endIndex: match.index + match[0].length,
                });
            }
        }
        return matches;
    }
    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
}
exports.GlossaryService = GlossaryService;
//# sourceMappingURL=glossaryService.js.map