import { TranslationService } from './translationService';

export interface ContentDocument {
  id: string;
  title: string;
  content: string;
  language: string;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  isPublished: boolean;
  metadata: any;
  _count: {
    translations: number;
    versions: number;
  };
}

export interface ContentTranslation {
  id: string;
  sourceText: string;
  targetText: string;
  sourceLanguage: string;
  targetLanguage: string;
  positionStart: number;
  positionEnd: number;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  isApproved: boolean;
}

export interface CreateContentRequest {
  title: string;
  content: string;
  language?: string;
}

export interface UpdateContentRequest {
  title?: string;
  content?: string;
  language?: string;
  isPublished?: boolean;
}

export interface CreateTranslationRequest {
  sourceText: string;
  targetText: string;
  sourceLanguage: string;
  targetLanguage: string;
  positionStart?: number;
  positionEnd?: number;
}

class ContentService {
  private baseUrl = '/api';

  // Content Document CRUD operations
  async getContentDocuments(projectId: string, page = 1, limit = 10, search?: string): Promise<{
    documents: ContentDocument[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    if (search) {
      params.append('search', search);
    }

    const response = await fetch(`${this.baseUrl}/projects/${projectId}/content?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch content documents: ${response.statusText}`);
    }

    return response.json();
  }

  async getContentDocument(id: string): Promise<{ document: ContentDocument & { translations: ContentTranslation[]; versions: any[] } }> {
    const response = await fetch(`${this.baseUrl}/content/${id}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch content document: ${response.statusText}`);
    }

    return response.json();
  }

  async createContentDocument(projectId: string, data: CreateContentRequest): Promise<{ document: ContentDocument }> {
    const response = await fetch(`${this.baseUrl}/projects/${projectId}/content`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to create content document: ${response.statusText}`);
    }

    return response.json();
  }

  async updateContentDocument(id: string, data: UpdateContentRequest): Promise<{ document: ContentDocument }> {
    const response = await fetch(`${this.baseUrl}/content/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to update content document: ${response.statusText}`);
    }

    return response.json();
  }

  async deleteContentDocument(id: string): Promise<{ message: string }> {
    const response = await fetch(`${this.baseUrl}/content/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete content document: ${response.statusText}`);
    }

    return response.json();
  }

  // Translation operations
  async getContentTranslations(id: string, targetLanguage?: string): Promise<{ translations: ContentTranslation[] }> {
    const params = new URLSearchParams();
    if (targetLanguage) {
      params.append('targetLanguage', targetLanguage);
    }

    const response = await fetch(`${this.baseUrl}/content/${id}/translations?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch translations: ${response.statusText}`);
    }

    return response.json();
  }

  async createContentTranslation(id: string, data: CreateTranslationRequest): Promise<{ translation: ContentTranslation }> {
    const response = await fetch(`${this.baseUrl}/content/${id}/translations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to create translation: ${response.statusText}`);
    }

    return response.json();
  }

  async deleteContentTranslation(translationId: string): Promise<{ message: string }> {
    const response = await fetch(`${this.baseUrl}/translations/${translationId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete translation: ${response.statusText}`);
    }

    return response.json();
  }

  // Translation with AI
  async translateSelectedText(
    text: string, 
    sourceLanguage: string, 
    targetLanguage: string,
    documentId: string,
    position: { start: number; end: number }
  ): Promise<ContentTranslation> {
    try {
      // Use existing translation service
      const translationService = new TranslationService();
      const translatedText = await translationService.translateText(text, sourceLanguage, targetLanguage);

      // Save translation to database
      const translationData: CreateTranslationRequest = {
        sourceText: text,
        targetText: translatedText,
        sourceLanguage,
        targetLanguage,
        positionStart: position.start,
        positionEnd: position.end,
      };

      const result = await this.createContentTranslation(documentId, translationData);
      return result.translation;
    } catch (error) {
      console.error('Translation failed:', error);
      throw new Error('Failed to translate text');
    }
  }

  // Export operations
  async exportContentAsHTML(id: string, targetLanguage?: string): Promise<Blob> {
    const params = new URLSearchParams();
    if (targetLanguage) {
      params.append('targetLanguage', targetLanguage);
    }

    const response = await fetch(`${this.baseUrl}/content/${id}/export/html?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to export content: ${response.statusText}`);
    }

    return response.blob();
  }

  async exportContentAsPDF(id: string, targetLanguage?: string): Promise<Blob> {
    const params = new URLSearchParams();
    if (targetLanguage) {
      params.append('targetLanguage', targetLanguage);
    }

    const response = await fetch(`${this.baseUrl}/content/${id}/export/pdf?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to export PDF: ${response.statusText}`);
    }

    return response.blob();
  }

  async exportContentAsWord(id: string, targetLanguage?: string): Promise<Blob> {
    const params = new URLSearchParams();
    if (targetLanguage) {
      params.append('targetLanguage', targetLanguage);
    }

    const response = await fetch(`${this.baseUrl}/content/${id}/export/docx?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to export Word document: ${response.statusText}`);
    }

    return response.blob();
  }

  // Utility methods
  downloadBlob(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  // Get content as plain text (for translation matching)
  extractPlainTextFromContent(content: string): string {
    try {
      // If content is Draft.js JSON, extract plain text
      const parsed = JSON.parse(content);
      if (parsed.blocks) {
        return parsed.blocks.map((block: any) => block.text).join('\n');
      }
    } catch {
      // If not JSON, assume it's already plain text or HTML
      // Remove HTML tags for plain text extraction
      return content.replace(/<[^>]*>/g, '');
    }
    return content;
  }

  // Apply translations to content
  applyTranslationsToContent(content: string, translations: ContentTranslation[]): string {
    let updatedContent = content;
    
    // Sort translations by position (reverse order to avoid position shifts)
    const sortedTranslations = [...translations].sort((a, b) => b.positionStart - a.positionStart);
    
    for (const translation of sortedTranslations) {
      // Simple text replacement (can be enhanced for Draft.js content)
      updatedContent = updatedContent.replace(translation.sourceText, translation.targetText);
    }
    
    return updatedContent;
  }
}

export const contentService = new ContentService();
