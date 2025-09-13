import { split } from 'sentence-splitter';

export interface SegmentationResult {
  segments: string[];
  hasMisalignment: boolean;
}

/**
 * Split text into sentence-like segments using sentence-splitter
 */
export function splitIntoSegments(text: string): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const sentences = split(text);
  return sentences
    .filter(sentence => sentence.type === 'Sentence')
    .map(sentence => sentence.raw.trim())
    .filter(segment => segment.length > 0);
}

/**
 * Align source and target segments, padding shorter array with empty strings
 */
export function alignSegments(sourceSegments: string[], targetSegments: string[]): SegmentationResult {
  const maxLength = Math.max(sourceSegments.length, targetSegments.length);
  const hasMisalignment = sourceSegments.length !== targetSegments.length;

  // Pad shorter array with empty strings
  const alignedSource = [...sourceSegments];
  const alignedTarget = [...targetSegments];

  while (alignedSource.length < maxLength) {
    alignedSource.push('');
  }

  while (alignedTarget.length < maxLength) {
    alignedTarget.push('');
  }

  return {
    segments: alignedSource, // We'll use source segments as the base
    hasMisalignment,
  };
}

/**
 * Create segment pairs from aligned source and target text
 */
export function createSegmentPairs(
  sourceText: string,
  targetText: string
): { sourceSegments: string[]; targetSegments: string[]; hasMisalignment: boolean } {
  const sourceSegments = splitIntoSegments(sourceText);
  const targetSegments = splitIntoSegments(targetText);
  
  const alignment = alignSegments(sourceSegments, targetSegments);
  
  return {
    sourceSegments: alignment.segments,
    targetSegments: targetSegments.length < sourceSegments.length 
      ? [...targetSegments, ...Array(sourceSegments.length - targetSegments.length).fill('')]
      : targetSegments.slice(0, sourceSegments.length),
    hasMisalignment: alignment.hasMisalignment,
  };
}

/**
 * Validate segment data before saving
 */
export function validateSegments(segments: Array<{ sourceText: string; targetText: string }>): boolean {
  return segments.every(segment => 
    typeof segment.sourceText === 'string' && 
    typeof segment.targetText === 'string'
  );
}

