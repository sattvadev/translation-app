export class TranslationService {
  private baseUrl = '/api';

  async translateText(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          text,
          sourceLanguage,
          targetLanguage,
        }),
      });

      if (!response.ok) {
        throw new Error(`Translation failed: ${response.statusText}`);
      }

      const result = await response.json();
      return result.translatedText || result.text || text;
    } catch (error) {
      console.error('Translation error:', error);
      // Fallback to a simple mock translation for development
      return this.getMockTranslation(text, sourceLanguage, targetLanguage);
    }
  }

  private getMockTranslation(text: string, sourceLanguage: string, targetLanguage: string): string {
    // Simple mock translations for development
    const mockTranslations: Record<string, Record<string, string>> = {
      'en': {
        'es': 'Texto traducido al español',
        'fr': 'Texte traduit en français',
        'de': 'Text ins Deutsche übersetzt',
        'it': 'Testo tradotto in italiano',
        'pt': 'Texto traduzido para português',
        'nl': 'Tekst vertaald naar het Nederlands',
      },
      'es': {
        'en': 'Text translated to English',
        'fr': 'Texte traduit en français',
        'de': 'Text ins Deutsche übersetzt',
      },
      'fr': {
        'en': 'Text translated to English',
        'es': 'Texto traducido al español',
        'de': 'Text ins Deutsche übersetzt',
      },
    };

    const translation = mockTranslations[sourceLanguage]?.[targetLanguage];
    if (translation) {
      return `${translation}: ${text}`;
    }

    // If no specific translation, return the original text with a prefix
    return `[${targetLanguage.toUpperCase()}] ${text}`;
  }

  async translateBatch(texts: string[], sourceLanguage: string, targetLanguage: string): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/translate/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          texts,
          sourceLanguage,
          targetLanguage,
        }),
      });

      if (!response.ok) {
        throw new Error(`Batch translation failed: ${response.statusText}`);
      }

      const result = await response.json();
      return result.translations || texts;
    } catch (error) {
      console.error('Batch translation error:', error);
      // Fallback to individual translations
      return Promise.all(texts.map(text => this.translateText(text, sourceLanguage, targetLanguage)));
    }
  }

  async getSupportedLanguages(): Promise<Array<{ code: string; name: string }>> {
    return [
      { code: 'en', name: 'English' },
      { code: 'es', name: 'Spanish' },
      { code: 'fr', name: 'French' },
      { code: 'de', name: 'German' },
      { code: 'it', name: 'Italian' },
      { code: 'pt', name: 'Portuguese' },
      { code: 'nl', name: 'Dutch' },
      { code: 'ru', name: 'Russian' },
      { code: 'ja', name: 'Japanese' },
      { code: 'ko', name: 'Korean' },
      { code: 'zh', name: 'Chinese' },
      { code: 'ar', name: 'Arabic' },
    ];
  }
}
