import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { SegmentEvalCache } from '../../types';

export interface CacheKey {
  sourceText: string;
  targetText: string;
  model: string;
  rubric: any;
}

export interface CacheEntry {
  response: any;
  score: number;
}

export class EvaluationCache {
  constructor(private prisma: PrismaClient) {}

  /**
   * Generate a hash for the given text
   */
  private hash(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  /**
   * Generate a cache key hash from the evaluation parameters
   */
  private getCacheKey(key: CacheKey): {
    sourceHash: string;
    targetHash: string;
    model: string;
    rubricHash: string;
  } {
    return {
      sourceHash: this.hash(key.sourceText),
      targetHash: this.hash(key.targetText),
      model: key.model,
      rubricHash: this.hash(JSON.stringify(key.rubric)),
    };
  }

  /**
   * Check if a segment evaluation is cached
   */
  async get(key: CacheKey): Promise<CacheEntry | null> {
    const cacheKey = this.getCacheKey(key);
    
    const cached = await this.prisma.segmentEvalCache.findUnique({
      where: {
        sourceHash_targetHash_model_rubricHash: cacheKey,
      },
    });

    if (!cached) {
      return null;
    }

    return {
      response: JSON.parse(cached.response),
      score: cached.score,
    };
  }

  /**
   * Store a segment evaluation in the cache
   */
  async set(key: CacheKey, entry: CacheEntry): Promise<void> {
    const cacheKey = this.getCacheKey(key);
    
    await this.prisma.segmentEvalCache.upsert({
      where: {
        sourceHash_targetHash_model_rubricHash: cacheKey,
      },
      update: {
        response: JSON.stringify(entry.response),
        score: entry.score,
        updatedAt: new Date(),
      },
      create: {
        ...cacheKey,
        response: JSON.stringify(entry.response),
        score: entry.score,
      },
    });
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalEntries: number;
    uniqueModels: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  }> {
    const [count, models, oldest, newest] = await Promise.all([
      this.prisma.segmentEvalCache.count(),
      this.prisma.segmentEvalCache.groupBy({
        by: ['model'],
        _count: { model: true },
      }),
      this.prisma.segmentEvalCache.findFirst({
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
      }),
      this.prisma.segmentEvalCache.findFirst({
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    return {
      totalEntries: count,
      uniqueModels: models.length,
      oldestEntry: oldest?.createdAt || null,
      newestEntry: newest?.createdAt || null,
    };
  }

  /**
   * Clear old cache entries (older than specified days)
   */
  async cleanup(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await this.prisma.segmentEvalCache.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    });

    return result.count;
  }
}
