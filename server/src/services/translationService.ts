import { Translate } from '@google-cloud/translate/build/src/v2';

export interface TranslationResult {
  translatedText: string;
  detectedLanguage?: string;
  success: boolean;
  error?: string;
}

export interface TranslationService {
  translateText(
    text: string,
    targetLanguage: string,
    sourceLanguage?: string
  ): Promise<TranslationResult>;
}

class GoogleTranslationService implements TranslationService {
  private translate: Translate;

  constructor() {
    this.translate = new Translate({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
    });
  }

  async translateText(
    text: string,
    targetLanguage: string,
    sourceLanguage?: string
  ): Promise<TranslationResult> {
    try {
      // Mock translation for testing when Google API is not configured
      if (!process.env.GOOGLE_CLOUD_PROJECT_ID || !process.env.GOOGLE_CLOUD_KEY_FILE) {
        const mockTranslations: Record<string, string> = {
          'es': `[Spanish] ${text}`,
          'fr': `[French] ${text}`,
          'de': `[German] ${text}`,
          'it': `[Italian] ${text}`,
          'pt': `[Portuguese] ${text}`,
          'ru': `[Russian] ${text}`,
          'ja': `[Japanese] ${text}`,
          'ko': `[Korean] ${text}`,
          'zh': `[Chinese] ${text}`,
          'ar': `[Arabic] ${text}`,
        };

        return {
          translatedText: mockTranslations[targetLanguage] || `[${targetLanguage}] ${text}`,
          detectedLanguage: sourceLanguage === 'auto' ? 'en' : sourceLanguage,
          success: true,
        };
      }

      const options: any = {
        to: targetLanguage,
      };

      // If sourceLanguage is provided and not 'auto', use it
      if (sourceLanguage && sourceLanguage !== 'auto') {
        options.from = sourceLanguage;
      }

      const result = await this.translate.translate(text, options);
      const translation = result[0];
      const metadata = result[1];

      return {
        translatedText: translation,
        detectedLanguage: metadata?.data?.translations?.[0]?.detectedSourceLanguage,
        success: true,
      };
    } catch (error) {
      console.error('Translation error:', error);
      return {
        translatedText: '',
        success: false,
        error: error instanceof Error ? error.message : 'Translation failed',
      };
    }
  }
}

// Export singleton instance
export const translationService = new GoogleTranslationService();

// Export for testing
export { GoogleTranslationService };
