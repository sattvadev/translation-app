import { PrismaClient } from '@prisma/client';
import { TranslationMemoryService } from '../services/translationMemoryService';

// Mock Prisma client
const mockPrisma = {
  translationUnit: {
    findMany: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
};

describe('TranslationMemoryService', () => {
  let translationMemoryService: TranslationMemoryService;

  beforeEach(() => {
    jest.clearAllMocks();
    translationMemoryService = new TranslationMemoryService(mockPrisma as any);
  });

  describe('findMatches', () => {
    it('should find exact matches', async () => {
      const mockUnits = [
        {
          id: 'unit-1',
          sourceSegment: 'Hello world',
          targetSegment: 'Hola mundo',
          approved: true,
        },
        {
          id: 'unit-2',
          sourceSegment: 'Good morning',
          targetSegment: 'Buenos días',
          approved: true,
        },
      ];

      mockPrisma.translationUnit.findMany.mockResolvedValue(mockUnits);

      const result = await translationMemoryService.findMatches(
        'project-1',
        'Spanish',
        ['Hello world', 'Good evening']
      );

      expect(result.exactMatches).toHaveLength(1);
      expect(result.exactMatches[0]).toEqual({
        sourceSegment: 'Hello world',
        targetSegment: 'Hola mundo',
        similarity: 1.0,
        approved: true,
      });

      expect(result.fuzzyMatches.length).toBeGreaterThan(0);
    });

    it('should handle empty source segments', async () => {
      mockPrisma.translationUnit.findMany.mockResolvedValue([]);

      const result = await translationMemoryService.findMatches(
        'project-1',
        'Spanish',
        []
      );

      expect(result.exactMatches).toHaveLength(0);
      expect(result.fuzzyMatches).toHaveLength(0);
    });
  });

  describe('saveTranslationUnits', () => {
    it('should save new translation units', async () => {
      mockPrisma.translationUnit.create.mockResolvedValue({ id: 'unit-1' });

      const result = await translationMemoryService.saveTranslationUnits(
        'project-1',
        'Spanish',
        [
          { sourceSegment: 'Hello', targetSegment: 'Hola' },
          { sourceSegment: 'World', targetSegment: 'Mundo' },
        ]
      );

      expect(result.saved).toBe(2);
      expect(result.updated).toBe(0);
      expect(mockPrisma.translationUnit.create).toHaveBeenCalledTimes(2);
    });

    it('should update existing translation units on unique constraint error', async () => {
      const uniqueConstraintError = new Error('Unique constraint failed');
      uniqueConstraintError.message = 'Unique constraint failed';
      
      mockPrisma.translationUnit.create
        .mockResolvedValueOnce({ id: 'unit-1' })
        .mockRejectedValueOnce(uniqueConstraintError);
      
      mockPrisma.translationUnit.updateMany.mockResolvedValue({ count: 1 });

      const result = await translationMemoryService.saveTranslationUnits(
        'project-1',
        'Spanish',
        [
          { sourceSegment: 'Hello', targetSegment: 'Hola' },
          { sourceSegment: 'Hello', targetSegment: 'Hola Updated' },
        ]
      );

      expect(result.saved).toBe(1);
      expect(result.updated).toBe(1);
      expect(mockPrisma.translationUnit.updateMany).toHaveBeenCalledTimes(1);
    });
  });

  describe('getTranslationUnits', () => {
    it('should retrieve translation units with limit', async () => {
      const mockUnits = [
        { id: 'unit-1', sourceSegment: 'Hello', targetSegment: 'Hola' },
        { id: 'unit-2', sourceSegment: 'World', targetSegment: 'Mundo' },
      ];

      mockPrisma.translationUnit.findMany.mockResolvedValue(mockUnits);

      const result = await translationMemoryService.getTranslationUnits(
        'project-1',
        'Spanish',
        10
      );

      expect(result).toEqual(mockUnits);
      expect(mockPrisma.translationUnit.findMany).toHaveBeenCalledWith({
        where: {
          projectId: 'project-1',
          language: 'Spanish',
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: 10,
      });
    });
  });
});
