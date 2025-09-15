import { split } from 'sentence-splitter';

export interface SegmentationResult {
  segments: string[];
  hasMisalignment: boolean;
}

/**
 * Split text into contextual segments with better length for translation
 * Groups sentences into meaningful chunks for better context
 */
export function splitIntoSegments(text: string): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const sentences = split(text);
  const sentenceList = sentences
    .filter(sentence => sentence.type === 'Sentence')
    .map(sentence => sentence.raw.trim())
    .filter(segment => segment.length > 0);

  // Group sentences into contextual segments
  const segments: string[] = [];
  let currentSegment = '';
  let sentenceCount = 0;
  const maxSentencesPerSegment = 3; // Group up to 3 sentences for better context
  const minSegmentLength = 50; // Minimum characters per segment
  const maxSegmentLength = 500; // Maximum characters per segment

  for (const sentence of sentenceList) {
    // If adding this sentence would exceed limits, start a new segment
    if (
      (sentenceCount >= maxSentencesPerSegment && currentSegment.length >= minSegmentLength) ||
      (currentSegment + ' ' + sentence).length > maxSegmentLength
    ) {
      if (currentSegment.trim()) {
        segments.push(currentSegment.trim());
      }
      currentSegment = sentence;
      sentenceCount = 1;
    } else {
      // Add sentence to current segment
      if (currentSegment) {
        currentSegment += ' ' + sentence;
      } else {
        currentSegment = sentence;
      }
      sentenceCount++;
    }
  }

  // Add the last segment if it exists
  if (currentSegment.trim()) {
    segments.push(currentSegment.trim());
  }

  // If no segments were created (very short text), return the original text
  return segments.length > 0 ? segments : [text.trim()];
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
 * This is the OLD method that causes misalignment - use createSegmentPairsFromSegments instead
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
 * Create segment pairs from pre-translated segments
 * This ensures proper 1:1 alignment between source and target segments
 */
export function createSegmentPairsFromSegments(
  sourceSegments: string[],
  targetSegments: string[]
): { sourceSegments: string[]; targetSegments: string[]; hasMisalignment: boolean } {
  const maxLength = Math.max(sourceSegments.length, targetSegments.length);
  const hasMisalignment = sourceSegments.length !== targetSegments.length;

  // Ensure both arrays have the same length by padding with empty strings
  const alignedSource = [...sourceSegments];
  const alignedTarget = [...targetSegments];

  while (alignedSource.length < maxLength) {
    alignedSource.push('');
  }

  while (alignedTarget.length < maxLength) {
    alignedTarget.push('');
  }

  return {
    sourceSegments: alignedSource,
    targetSegments: alignedTarget,
    hasMisalignment,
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

