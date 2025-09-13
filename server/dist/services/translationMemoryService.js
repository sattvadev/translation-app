"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TranslationMemoryService = void 0;
const fuse_js_1 = __importDefault(require("fuse.js"));
class TranslationMemoryService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findMatches(projectId, language, sourceSegments) {
        // Get all translation units for this project and language
        const translationUnits = await this.prisma.translationUnit.findMany({
            where: {
                projectId,
                language,
                approved: true,
            },
        });
        const exactMatches = [];
        const fuzzyMatches = [];
        // Create Fuse instance for fuzzy matching
        const fuse = new fuse_js_1.default(translationUnits, {
            keys: ['sourceSegment'],
            threshold: 0.6, // Lower threshold = more strict matching
            includeScore: true,
        });
        for (const sourceSegment of sourceSegments) {
            // Check for exact matches first
            const exactMatch = translationUnits.find(unit => unit.sourceSegment.toLowerCase().trim() === sourceSegment.toLowerCase().trim());
            if (exactMatch) {
                exactMatches.push({
                    sourceSegment: exactMatch.sourceSegment,
                    targetSegment: exactMatch.targetSegment,
                    similarity: 1.0,
                    approved: exactMatch.approved,
                });
            }
            else {
                // Look for fuzzy matches
                const fuzzyResults = fuse.search(sourceSegment);
                const topMatches = fuzzyResults.slice(0, 3); // Top 3 matches
                for (const result of topMatches) {
                    const unit = result.item;
                    const similarity = 1 - (result.score || 0); // Convert Fuse score to similarity
                    fuzzyMatches.push({
                        sourceSegment: unit.sourceSegment,
                        targetSegment: unit.targetSegment,
                        similarity,
                        approved: unit.approved,
                    });
                }
            }
        }
        return {
            exactMatches,
            fuzzyMatches,
        };
    }
    async saveTranslationUnits(projectId, language, units) {
        let saved = 0;
        let updated = 0;
        for (const unit of units) {
            try {
                // Try to create new unit
                await this.prisma.translationUnit.create({
                    data: {
                        projectId,
                        language,
                        sourceSegment: unit.sourceSegment,
                        targetSegment: unit.targetSegment,
                        approved: true,
                    },
                });
                saved++;
            }
            catch (error) {
                // If unique constraint fails, update existing
                if (error instanceof Error && error.message.includes('Unique constraint')) {
                    await this.prisma.translationUnit.updateMany({
                        where: {
                            projectId,
                            language,
                            sourceSegment: unit.sourceSegment,
                        },
                        data: {
                            targetSegment: unit.targetSegment,
                            approved: true,
                            updatedAt: new Date(),
                        },
                    });
                    updated++;
                }
                else {
                    throw error;
                }
            }
        }
        return { saved, updated };
    }
    async getTranslationUnits(projectId, language, limit = 100) {
        return this.prisma.translationUnit.findMany({
            where: {
                projectId,
                language,
            },
            orderBy: {
                updatedAt: 'desc',
            },
            take: limit,
        });
    }
    async deleteTranslationUnit(id) {
        await this.prisma.translationUnit.delete({
            where: { id },
        });
    }
}
exports.TranslationMemoryService = TranslationMemoryService;
//# sourceMappingURL=translationMemoryService.js.map