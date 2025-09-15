import { 
  MAX_SEGMENT_LENGTH, 
  TRUNCATION_MARKER, 
  ESTIMATED_TOKENS_PER_CHAR,
  MAX_TOKENS_PER_REQUEST 
} from './types';

export interface TruncationResult {
  text: string;
  wasTruncated: boolean;
  originalLength: number;
}

/**
 * Truncate text if it exceeds the maximum segment length
 */
export function truncateSegmentText(text: string): TruncationResult {
  if (text.length <= MAX_SEGMENT_LENGTH) {
    return {
      text,
      wasTruncated: false,
      originalLength: text.length,
    };
  }

  const maxLength = MAX_SEGMENT_LENGTH - TRUNCATION_MARKER.length;
  const truncated = text.substring(0, maxLength) + TRUNCATION_MARKER;

  return {
    text: truncated,
    wasTruncated: true,
    originalLength: text.length,
  };
}

/**
 * Estimate token count for a given text
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length * ESTIMATED_TOKENS_PER_CHAR);
}

/**
 * Calculate the estimated token count for a batch of segments
 */
export function estimateBatchTokens(segments: Array<{ source: string; target: string }>, promptOverhead: number = 1000): number {
  const segmentTokens = segments.reduce((total, segment) => {
    return total + estimateTokenCount(segment.source) + estimateTokenCount(segment.target);
  }, 0);

  return segmentTokens + promptOverhead;
}

/**
 * Split a large batch into smaller chunks that fit within token limits
 */
export function splitBatchByTokens<T extends { source: string; target: string }>(
  segments: T[], 
  maxTokens: number = MAX_TOKENS_PER_REQUEST,
  promptOverhead: number = 1000
): T[][] {
  const batches: T[][] = [];
  let currentBatch: T[] = [];
  let currentTokens = promptOverhead;

  for (const segment of segments) {
    const segmentTokens = estimateTokenCount(segment.source) + estimateTokenCount(segment.target);
    
    // If adding this segment would exceed the limit, start a new batch
    if (currentTokens + segmentTokens > maxTokens && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [segment];
      currentTokens = promptOverhead + segmentTokens;
    } else {
      currentBatch.push(segment);
      currentTokens += segmentTokens;
    }
  }

  // Add the last batch if it has segments
  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}

/**
 * Prepare segments for evaluation with truncation and token safety
 */
export function prepareSegmentsForEvaluation<T extends { source: string; target: string; index: number }>(
  segments: T[]
): Array<T & { 
  sourceTruncated?: boolean; 
  targetTruncated?: boolean; 
  originalSourceLength?: number;
  originalTargetLength?: number;
}> {
  return segments.map(segment => {
    const sourceResult = truncateSegmentText(segment.source);
    const targetResult = truncateSegmentText(segment.target);

    const result = {
      ...segment,
      source: sourceResult.text,
      target: targetResult.text,
    };

    // Add truncation metadata if needed
    if (sourceResult.wasTruncated) {
      (result as any).sourceTruncated = true;
      (result as any).originalSourceLength = sourceResult.originalLength;
    }

    if (targetResult.wasTruncated) {
      (result as any).targetTruncated = true;
      (result as any).originalTargetLength = targetResult.originalLength;
    }

    return result;
  });
}

/**
 * Log token usage statistics
 */
export function logTokenUsage(segments: Array<{ source: string; target: string }>, batchCount: number): void {
  const totalTokens = estimateBatchTokens(segments, 0);
  const avgTokensPerSegment = totalTokens / segments.length;
  const estimatedCost = calculateEstimatedCost(totalTokens);

  console.log(`📊 Token Usage Stats:`);
  console.log(`   Total segments: ${segments.length}`);
  console.log(`   Estimated tokens: ${totalTokens.toLocaleString()}`);
  console.log(`   Avg tokens/segment: ${avgTokensPerSegment.toFixed(1)}`);
  console.log(`   Batches created: ${batchCount}`);
  console.log(`   Estimated cost: $${estimatedCost.toFixed(4)}`);
}

/**
 * Calculate estimated cost based on token count (GPT-4 pricing)
 */
export function calculateEstimatedCost(tokens: number): number {
  // GPT-4 pricing (approximate): $0.03 per 1K input tokens, $0.06 per 1K output tokens
  // Assuming 70% input, 30% output for evaluation tasks
  const inputTokens = tokens * 0.7;
  const outputTokens = tokens * 0.3;
  
  const inputCost = (inputTokens / 1000) * 0.03;
  const outputCost = (outputTokens / 1000) * 0.06;
  
  return inputCost + outputCost;
}
