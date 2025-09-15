// LLM Evaluation Types

export interface EvaluationCriteria {
  name: 'Adequacy' | 'Fluency' | 'Faithfulness' | 'Terminology' | 'Accuracy';
  weight: number;
  score: number;
  notes: string;
}

export interface SegmentEvaluation {
  index: number;
  score: number;
  flags: EvaluationFlag[];
  error_spans: {
    source: string;
    target: string;
  };
  suggested_fix: string;
}

export type EvaluationFlag = 
  | 'missing_number'
  | 'terminology_mismatch'
  | 'hallucination'
  | 'grammar'
  | 'punctuation'
  | 'formatting'
  | 'entity_mismatch'
  | 'length_ratio_outlier'
  | 'numeric_mismatch'
  | 'url_mismatch'
  | 'email_mismatch';

export interface LLMEvaluationResponse {
  overall: {
    score: number;
    explanation: string;
  };
  criteria: EvaluationCriteria[];
  segments: SegmentEvaluation[];
}

export interface SegmentPair {
  index: number;
  source: string;
  target: string;
  heuristics?: {
    length_ratio: number;
    numeric_mismatch: boolean;
    url_mismatch: boolean;
    email_mismatch: boolean;
  };
}

export interface GlossaryEntry {
  sourceTerm: string;
  targetTerm: string;
  language: string;
}

export interface SegmentBatchRequest {
  sourceLanguage: string;
  targetLanguage: string;
  glossary: GlossaryEntry[];
  segments: SegmentPair[];
}

export interface DocumentEvaluationRequest {
  sourceLanguage: string;
  targetLanguage: string;
  segmentResults: SegmentEvaluation[];
  criteria: EvaluationCriteria[];
}

// Default rubric configuration
export const DEFAULT_RUBRIC = {
  criteria: [
    { name: 'Adequacy' as const, weight: 35, description: 'Does the target convey all meaning of the source without omission or addition' },
    { name: 'Fluency' as const, weight: 20, description: 'Is the target natural and grammatically correct in the target language' },
    { name: 'Faithfulness' as const, weight: 20, description: 'No hallucinations or distortions' },
    { name: 'Terminology' as const, weight: 15, description: 'Preferred glossary terms used when present' },
    { name: 'Accuracy' as const, weight: 10, description: 'Numbers, entities, and links match' },
  ],
  overallWeight: 100,
} as const;

export const BATCH_SIZE = 20;
export const MAX_RETRIES = 2; // Increased from 1 to 2 for better reliability
export const LLM_TEMPERATURE = 0;

// Token budget and safety limits
export const MAX_TOKENS_PER_REQUEST = 8000; // Safe limit for GPT-4
export const MAX_SEGMENT_LENGTH = 1000; // Characters per segment
export const TRUNCATION_MARKER = '... [TRUNCATED]';
export const ESTIMATED_TOKENS_PER_CHAR = 0.25; // Conservative estimate
