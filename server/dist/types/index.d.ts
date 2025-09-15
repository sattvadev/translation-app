import { Project, Document, Task, DocumentKind, TaskStatus, DocumentText, Segment, Version, Comment, Activity, ActivityType, GlossaryTerm, TranslationUnit, EvaluationRun, CriteriaScore, SegmentScore, EvaluationStatus, SegmentEvalCache } from '@prisma/client';
export type { Project, Document, Task, DocumentKind, TaskStatus, DocumentText, Segment, Version, Comment, Activity, ActivityType, GlossaryTerm, TranslationUnit, EvaluationRun, CriteriaScore, SegmentScore, EvaluationStatus, SegmentEvalCache };
export interface CreateProjectRequest {
    name: string;
    title: string;
}
export interface CreateProjectResponse {
    project: Project;
}
export interface GetProjectsResponse {
    projects: Array<Project & {
        taskCount: number;
    }>;
}
export interface GetProjectResponse {
    project: Project & {
        documents: (Document & {
            documentText: DocumentText | null;
        })[];
        tasks: Task[];
    };
}
export interface CreateSourceDocumentRequest {
    language: string;
    originalFileName?: string;
    storagePath?: string;
    text?: string;
}
export interface CreateSourceDocumentResponse {
    document: Document & {
        documentText: DocumentText | null;
    };
    preview: string;
}
export interface CreateTasksRequest {
    languages: string[];
}
export interface CreateTasksResponse {
    tasks: TaskWithAssignees[];
}
export interface GetTasksResponse {
    tasks: TaskWithAssignees[];
}
export interface GetTaskResponse {
    task: TaskWithAssignees;
}
export interface TaskWithAssignees extends Omit<Task, 'assignees'> {
    assignees: string[];
}
export interface ProjectWithCounts extends Project {
    taskCount: number;
    documentCount: number;
}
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
export interface GetCommentsResponse {
    comments: CommentWithReplies[];
}
export interface CommentWithReplies extends Comment {
    replies: Comment[];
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
export interface CreateActivityRequest {
    actor: string;
    projectId: string;
    taskId?: string;
    type: ActivityType;
    data: any;
}
export interface GetActivitiesResponse {
    activities: Activity[];
}
export interface ActivityData {
    [key: string]: any;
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
export interface TranslationMemoryMatch {
    sourceSegment: string;
    targetSegment: string;
    similarity: number;
    approved: boolean;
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
export interface EvaluationResult {
    overallScore: number;
    criteriaScores: Array<{
        name: string;
        weight: number;
        score: number;
        notes?: string;
    }>;
    segmentScores: Array<{
        segmentIndex: number;
        score: number;
        flags: string[];
        suggestedFix?: string;
        evidence?: any;
    }>;
    detectedSourceLanguage?: string;
}
//# sourceMappingURL=index.d.ts.map