import axios from 'axios';

import {
  CreateProjectRequest,
  CreateProjectResponse,
  GetProjectsResponse,
  GetProjectResponse,
  CreateSourceDocumentRequest,
  CreateSourceDocumentResponse,
  CreateTasksRequest,
  CreateTasksResponse,
  GetTasksResponse,
  GetTaskResponse,
  TranslateRequest,
  TranslateResponse,
  GetSegmentsResponse,
  UpdateSegmentRequest,
  UpdateSegmentResponse,
  SaveAllSegmentsRequest,
  SaveAllSegmentsResponse,
  GetVersionsResponse,
  GetVersionDiffResponse,
  GetCommentsResponse,
  CreateCommentRequest,
  CreateCommentResponse,
  UpdateCommentRequest,
  UpdateCommentResponse,
} from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Projects API
export const projectsApi = {
  create: (data: CreateProjectRequest): Promise<CreateProjectResponse> =>
    apiClient.post('/projects', data).then(res => res.data),

  getAll: (): Promise<GetProjectsResponse> =>
    apiClient.get('/projects').then(res => res.data),

  getById: (id: string): Promise<GetProjectResponse> =>
    apiClient.get(`/projects/${id}`).then(res => res.data),
};

// Documents API
export const documentsApi = {
  createSource: (
    projectId: string,
    data: CreateSourceDocumentRequest,
    file?: File
  ): Promise<CreateSourceDocumentResponse> => {
    const formData = new FormData();

    // Add text fields
    formData.append('language', data.language);
    formData.append('mode', data.mode || 'paste');

    if (data.mode === 'paste' && data.text) {
      formData.append('text', data.text);
    } else if ((data.mode === 'txt' || data.mode === 'docx') && file) {
      formData.append('file', file);
    }

    return apiClient
      .post(`/projects/${projectId}/documents/source`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      .then(res => res.data);
  },
};

// Tasks API
export const tasksApi = {
  getByProject: (projectId: string): Promise<GetTasksResponse> =>
    apiClient.get(`/projects/${projectId}/tasks`).then(res => res.data),

  create: (
    projectId: string,
    data: CreateTasksRequest
  ): Promise<CreateTasksResponse> =>
    apiClient.post(`/projects/${projectId}/tasks`, data).then(res => res.data),

  getById: (projectId: string, taskId: string): Promise<GetTaskResponse> =>
    apiClient
      .get(`/projects/${projectId}/tasks/${taskId}`)
      .then(res => res.data),

  update: (
    projectId: string,
    taskId: string,
    data: any
  ): Promise<GetTaskResponse> =>
    apiClient
      .put(`/projects/${projectId}/tasks/${taskId}`, data)
      .then(res => res.data),
};

// Translation API
export const translationApi = {
  translate: (
    projectId: string,
    data: TranslateRequest
  ): Promise<TranslateResponse> =>
    apiClient
      .post(`/projects/${projectId}/translate`, data)
      .then(res => res.data),
};

// Segments API
export const segmentsApi = {
  getByTask: (
    taskId: string,
    withMemory?: boolean
  ): Promise<GetSegmentsResponse> => {
    const params = withMemory ? '?withMemory=true' : '';
    return apiClient
      .get(`/tasks/${taskId}/segments${params}`)
      .then(res => res.data);
  },

  update: (
    taskId: string,
    segmentId: string,
    data: UpdateSegmentRequest
  ): Promise<UpdateSegmentResponse> =>
    apiClient
      .patch(`/tasks/${taskId}/segments/${segmentId}`, data)
      .then(res => res.data),

  saveAll: (
    taskId: string,
    data: SaveAllSegmentsRequest
  ): Promise<SaveAllSegmentsResponse> =>
    apiClient
      .post(`/tasks/${taskId}/segments/save-all`, data)
      .then(res => res.data),

  getVersions: (taskId: string): Promise<GetVersionsResponse> =>
    apiClient.get(`/tasks/${taskId}/versions`).then(res => res.data),
};

// Versions API
export const versionsApi = {
  getDiff: (versionId: string): Promise<GetVersionDiffResponse> =>
    apiClient.get(`/versions/${versionId}/diff`).then(res => res.data),
};

// Comments API
export const commentsApi = {
  getByTask: (taskId: string): Promise<GetCommentsResponse> =>
    apiClient.get(`/tasks/${taskId}/comments`).then(res => res.data),

  createTaskComment: (
    taskId: string,
    data: CreateCommentRequest
  ): Promise<CreateCommentResponse> =>
    apiClient.post(`/tasks/${taskId}/comments`, data).then(res => res.data),

  createSegmentComment: (
    taskId: string,
    segmentId: string,
    data: CreateCommentRequest
  ): Promise<CreateCommentResponse> =>
    apiClient
      .post(`/tasks/${taskId}/segments/${segmentId}/comments`, data)
      .then(res => res.data),

  update: (
    commentId: string,
    data: UpdateCommentRequest
  ): Promise<UpdateCommentResponse> =>
    apiClient.patch(`/comments/${commentId}`, data).then(res => res.data),
};

// DOCX Export/Import API
export const docxApi = {
  exportDocx: async (taskId: string): Promise<Blob> => {
    const response = await apiClient.get(`/tasks/${taskId}/export/docx`, {
      responseType: 'blob',
    });
    return response.data;
  },

  importDocx: (taskId: string, file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient
      .post(`/tasks/${taskId}/import/docx`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      .then(res => res.data);
  },
};

// Activities API
export const activitiesApi = {
  getByProject: (
    projectId: string,
    limit?: number
  ): Promise<GetActivitiesResponse> => {
    const params = limit ? `?limit=${limit}` : '';
    return apiClient
      .get(`/projects/${projectId}/activities${params}`)
      .then(res => res.data);
  },

  getByTask: (
    taskId: string,
    limit?: number
  ): Promise<GetActivitiesResponse> => {
    const params = limit ? `?limit=${limit}` : '';
    return apiClient
      .get(`/tasks/${taskId}/activities${params}`)
      .then(res => res.data);
  },
};

// Glossary API
export const glossaryApi = {
  getByProject: (
    projectId: string,
    language?: string
  ): Promise<GetGlossaryTermsResponse> => {
    const params = language ? `?language=${language}` : '';
    return apiClient
      .get(`/projects/${projectId}/glossary${params}`)
      .then(res => res.data);
  },

  create: (
    projectId: string,
    data: CreateGlossaryTermRequest
  ): Promise<CreateGlossaryTermResponse> => {
    return apiClient
      .post(`/projects/${projectId}/glossary`, data)
      .then(res => res.data);
  },

  update: (
    id: string,
    data: UpdateGlossaryTermRequest
  ): Promise<UpdateGlossaryTermResponse> => {
    return apiClient.put(`/glossary/${id}`, data).then(res => res.data);
  },

  delete: (id: string): Promise<void> => {
    return apiClient.delete(`/glossary/${id}`).then(res => res.data);
  },

  findMatches: (
    projectId: string,
    language: string,
    text: string
  ): Promise<{
    matches: Array<{
      term: GlossaryTerm;
      startIndex: number;
      endIndex: number;
    }>;
  }> => {
    return apiClient
      .get(
        `/projects/${projectId}/glossary/matches?language=${language}&text=${encodeURIComponent(text)}`
      )
      .then(res => res.data);
  },
};

// Translation Memory API
export const translationMemoryApi = {
  findMatches: (
    projectId: string,
    language: string,
    segments: string[]
  ): Promise<TranslationMemoryResponse> => {
    return apiClient
      .get(
        `/projects/${projectId}/translation-memory?language=${language}&segments=${encodeURIComponent(JSON.stringify(segments))}`
      )
      .then(res => res.data);
  },

  saveUnits: (
    projectId: string,
    data: SaveTranslationUnitsRequest
  ): Promise<SaveTranslationUnitsResponse> => {
    return apiClient
      .post(`/projects/${projectId}/translation-memory`, data)
      .then(res => res.data);
  },

  getUnits: (
    projectId: string,
    language: string,
    limit?: number
  ): Promise<{ units: TranslationUnit[] }> => {
    const params = limit
      ? `?language=${language}&limit=${limit}`
      : `?language=${language}`;
    return apiClient
      .get(`/projects/${projectId}/translation-memory/units${params}`)
      .then(res => res.data);
  },

  deleteUnit: (id: string): Promise<void> => {
    return apiClient.delete(`/translation-memory/${id}`).then(res => res.data);
  },
};

export default apiClient;
