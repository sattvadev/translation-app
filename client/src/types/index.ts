// Shared types between client and server
export interface Project {
  id: string;
  name: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  projectId: string;
  kind: 'SOURCE' | 'TARGET';
  language: string;
  originalFileName: string | null;
  storagePath: string | null;
  createdAt: string;
  documentText: DocumentText | null;
}

export interface DocumentText {
  id: string;
  documentId: string;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  language: string;
  status: 'NEW' | 'MT_DONE' | 'IN_REVIEW' | 'COMPLETE';
  assignees: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Segment {
  id: string;
  documentId: string;
  index: number;
  sourceText: string;
  targetText: string | null;
  createdAt: string;
  updatedAt: string;
}

// API Request/Response types
export interface CreateProjectRequest {
  name: string;
  title: string;
}

export interface CreateProjectResponse {
  project: Project;
}

export interface GetProjectsResponse {
  projects: Array<Project & { taskCount: number }>;
}

export interface GetProjectResponse {
  project: Project & {
    documents: Document[];
    tasks: Task[];
  };
}

export interface CreateSourceDocumentRequest {
  language: string;
  originalFileName?: string;
  storagePath?: string;
  text?: string; // For paste mode
  mode?: 'paste' | 'txt' | 'docx';
}

export interface CreateSourceDocumentResponse {
  document: Document;
  preview: string;
}

export interface CreateTasksRequest {
  languages: string[];
}

export interface CreateTasksResponse {
  tasks: Task[];
}

export interface GetTasksResponse {
  tasks: Task[];
}

export interface GetTaskResponse {
  task: Task;
}

export interface TranslateRequest {
  sourceLanguage: string; // 'auto' or BCP-47 code
  destLanguages: string[]; // Array of BCP-47 codes
}

export interface TranslateResponse {
  results: Array<{
    language: string;
    taskId: string;
    documentId: string;
    translatedText: string;
    success: boolean;
  }>;
  errors: Array<{
    language: string;
    error: string;
  }>;
  detectedLanguage?: string;
  totalProcessed: number;
  successful: number;
  failed: number;
}

// Segment-related types
export interface GetSegmentsResponse {
  segments: Segment[];
  hasMisalignment: boolean;
  memoryMatches?: TranslationMemoryResponse | null;
}

export interface UpdateSegmentRequest {
  targetText: string;
}

export interface UpdateSegmentResponse {
  segment: Segment;
}

export interface SaveAllSegmentsRequest {
  segments: Array<{
    id: string;
    targetText: string;
  }>;
}

export interface SaveAllSegmentsResponse {
  segments: Segment[];
  updated: number;
  version: Version;
}

export interface Version {
  id: string;
  taskId: string;
  documentId: string;
  number: number;
  createdBy: string;
  createdAt: string;
  summary: string | null;
  document: Document;
}

export interface GetVersionsResponse {
  versions: Version[];
}

export interface GetVersionDiffResponse {
  version: Version;
  previousVersion: Version | null;
  diff: DiffOperation[];
}

export interface DiffOperation {
  type: 'insert' | 'delete' | 'equal';
  text: string;
}

export interface Comment {
  id: string;
  taskId: string;
  segmentId: string | null;
  author: string;
  text: string;
  createdAt: string;
  resolved: boolean;
  parentId: string | null;
}

export interface CommentWithReplies extends Comment {
  replies: Comment[];
}

export interface GetCommentsResponse {
  comments: CommentWithReplies[];
}

export interface CreateCommentRequest {
  text: string;
  author: string;
  parentId?: string;
}

export interface CreateCommentResponse {
  comment: Comment;
}

export interface UpdateCommentRequest {
  text?: string;
  resolved?: boolean;
}

export interface UpdateCommentResponse {
  comment: Comment;
}

// Activity-related types
export interface Activity {
  id: string;
  actor: string;
  projectId: string;
  taskId: string | null;
  type: ActivityType;
  data: string; // JSON string
  createdAt: string;
}

export type ActivityType =
  | 'INVITED'
  | 'COMMENTED'
  | 'STATUS_CHANGED'
  | 'VERSION_CREATED';

export interface GetActivitiesResponse {
  activities: Activity[];
}

// Glossary-related types
export interface GlossaryTerm {
  id: string;
  projectId: string;
  sourceTerm: string;
  targetTerm: string;
  language: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGlossaryTermRequest {
  sourceTerm: string;
  targetTerm: string;
  language: string;
}

export interface UpdateGlossaryTermRequest {
  sourceTerm?: string;
  targetTerm?: string;
}

export interface GetGlossaryTermsResponse {
  terms: GlossaryTerm[];
}

export interface CreateGlossaryTermResponse {
  term: GlossaryTerm;
}

export interface UpdateGlossaryTermResponse {
  term: GlossaryTerm;
}

// Translation Memory types
export interface TranslationUnit {
  id: string;
  projectId: string;
  sourceSegment: string;
  targetSegment: string;
  language: string;
  approved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TranslationMemoryMatch {
  sourceSegment: string;
  targetSegment: string;
  similarity: number;
  approved: boolean;
}

// Evaluation-related types
export interface EvaluationRun {
  id: string;
  taskId: string;
  versionId: string;
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  overallScore: number | null;
  detectedSourceLanguage: string | null;
  llmModel: string;
  rubric: EvaluationRubric;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
}

export interface CriteriaScore {
  id: string;
  evaluationRunId: string;
  name: string;
  weight: number;
  score: number;
  notes: string | null;
}

export interface SegmentScore {
  id: string;
  evaluationRunId: string;
  segmentIndex: number;
  score: number;
  flags: string[];
  suggestedFix: string | null;
  evidence: any | null;
}

export interface EvaluationRubric {
  criteria: Array<{
    name: string;
    weight: number;
    description: string;
  }>;
  overallWeight: number;
}

export interface EvaluationRunWithScores extends EvaluationRun {
  criteriaScores: CriteriaScore[];
  segmentScores: SegmentScore[];
}

export interface CreateEvaluationRequest {
  rubric: EvaluationRubric;
  model?: string;
}

export interface CreateEvaluationResponse {
  evaluationRun: EvaluationRun;
}

export interface GetEvaluationResponse {
  evaluationRun: EvaluationRunWithScores;
}

export interface GetEvaluationsResponse {
  evaluationRuns: EvaluationRunWithScores[];
}

export interface TranslationMemoryResponse {
  exactMatches: TranslationMemoryMatch[];
  fuzzyMatches: TranslationMemoryMatch[];
}

export interface SaveTranslationUnitsRequest {
  units: Array<{
    sourceSegment: string;
    targetSegment: string;
  }>;
  language: string;
}

export interface SaveTranslationUnitsResponse {
  saved: number;
  updated: number;
}

// Utility types
export interface ProjectWithCounts extends Project {
  taskCount: number;
  documentCount: number;
}
