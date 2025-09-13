import { PrismaClient, GlossaryTerm } from '@prisma/client';
import { CreateGlossaryTermRequest, UpdateGlossaryTermRequest } from '../types';

export class GlossaryService {
  constructor(private prisma: PrismaClient) {}

  async createTerm(
    projectId: string,
    data: CreateGlossaryTermRequest
  ): Promise<GlossaryTerm> {
    return this.prisma.glossaryTerm.create({
      data: {
        projectId,
        sourceTerm: data.sourceTerm,
        targetTerm: data.targetTerm,
        language: data.language,
      },
    });
  }

  async updateTerm(
    id: string,
    data: UpdateGlossaryTermRequest
  ): Promise<GlossaryTerm> {
    return this.prisma.glossaryTerm.update({
      where: { id },
      data: {
        sourceTerm: data.sourceTerm,
        targetTerm: data.targetTerm,
        updatedAt: new Date(),
      },
    });
  }

  async deleteTerm(id: string): Promise<void> {
    await this.prisma.glossaryTerm.delete({
      where: { id },
    });
  }

  async getTermsByProject(
    projectId: string,
    language?: string
  ): Promise<GlossaryTerm[]> {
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

  async getTermsByLanguage(
    projectId: string,
    language: string
  ): Promise<GlossaryTerm[]> {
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

  async findTermMatches(
    projectId: string,
    language: string,
    text: string
  ): Promise<Array<{ term: GlossaryTerm; startIndex: number; endIndex: number }>> {
    const terms = await this.getTermsByLanguage(projectId, language);
    const matches: Array<{ term: GlossaryTerm; startIndex: number; endIndex: number }> = [];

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

  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
