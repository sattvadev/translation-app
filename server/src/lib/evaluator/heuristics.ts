import { SegmentPair, EvaluationFlag } from './types';

/**
 * Extract numeric tokens from text
 */
function extractNumbers(text: string): string[] {
  const numberRegex = /\b\d+(?:\.\d+)?\b/g;
  return text.match(numberRegex) || [];
}

/**
 * Extract URLs from text
 */
function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s]+/g;
  return text.match(urlRegex) || [];
}

/**
 * Extract email addresses from text
 */
function extractEmails(text: string): string[] {
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  return text.match(emailRegex) || [];
}

/**
 * Calculate length ratio between source and target text
 */
function calculateLengthRatio(source: string, target: string): number {
  if (!source || !target) return 1;
  return target.length / source.length;
}

/**
 * Check if length ratio is an outlier (too short or too long)
 */
function isLengthRatioOutlier(ratio: number): boolean {
  // Consider ratios outside 0.5-2.0 as outliers
  return ratio < 0.5 || ratio > 2.0;
}

/**
 * Check for numeric mismatches between source and target
 */
function hasNumericMismatch(source: string, target: string): boolean {
  const sourceNumbers = extractNumbers(source);
  const targetNumbers = extractNumbers(target);
  
  // Check if all source numbers appear in target
  return sourceNumbers.some(num => !targetNumbers.includes(num));
}

/**
 * Check for URL mismatches between source and target
 */
function hasUrlMismatch(source: string, target: string): boolean {
  const sourceUrls = extractUrls(source);
  const targetUrls = extractUrls(target);
  
  // Check if all source URLs appear in target
  return sourceUrls.some(url => !targetUrls.includes(url));
}

/**
 * Check for email mismatches between source and target
 */
function hasEmailMismatch(source: string, target: string): boolean {
  const sourceEmails = extractEmails(source);
  const targetEmails = extractEmails(target);
  
  // Check if all source emails appear in target
  return sourceEmails.some(email => !targetEmails.includes(email));
}

/**
 * Generate heuristic flags based on quick checks
 */
export function generateHeuristicFlags(source: string, target: string): EvaluationFlag[] {
  const flags: EvaluationFlag[] = [];
  
  const lengthRatio = calculateLengthRatio(source, target);
  
  if (isLengthRatioOutlier(lengthRatio)) {
    flags.push('length_ratio_outlier');
  }
  
  if (hasNumericMismatch(source, target)) {
    flags.push('numeric_mismatch');
  }
  
  if (hasUrlMismatch(source, target)) {
    flags.push('url_mismatch');
  }
  
  if (hasEmailMismatch(source, target)) {
    flags.push('email_mismatch');
  }
  
  return flags;
}

/**
 * Enhance segment pair with heuristic data
 */
export function enhanceSegmentWithHeuristics(segment: SegmentPair): SegmentPair {
  const { source, target } = segment;
  
  const heuristics = {
    length_ratio: calculateLengthRatio(source, target),
    numeric_mismatch: hasNumericMismatch(source, target),
    url_mismatch: hasUrlMismatch(source, target),
    email_mismatch: hasEmailMismatch(source, target),
  };
  
  return {
    ...segment,
    heuristics,
  };
}

/**
 * Batch segments into chunks of specified size
 */
export function batchSegments<T>(items: T[], batchSize: number): T[][] {
  const batches: T[][] = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }
  
  return batches;
}
