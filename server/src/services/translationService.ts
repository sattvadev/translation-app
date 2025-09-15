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
  private translate?: Translate;

  constructor() {
    // Check if Google Cloud credentials are configured
    const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
    const keyFile = process.env.GOOGLE_CLOUD_KEY_FILE;
    
    if (projectId && keyFile) {
      console.log('🌐 Initializing Google Translation API...');
      console.log(`   Project ID: ${projectId}`);
      console.log(`   Key File: ${keyFile}`);
      
      this.translate = new Translate({
        projectId,
        keyFilename: keyFile,
      });
    } else {
      console.log('⚠️  Google Translation API not configured. Using mock translations.');
      console.log('   Set GOOGLE_CLOUD_PROJECT_ID and GOOGLE_CLOUD_KEY_FILE environment variables to enable real translations.');
    }
  }

  async translateText(
    text: string,
    targetLanguage: string,
    sourceLanguage?: string
  ): Promise<TranslationResult> {
    try {
      // Mock translation for testing when Google API is not configured
      if (!process.env.GOOGLE_CLOUD_PROJECT_ID || !process.env.GOOGLE_CLOUD_KEY_FILE) {
        console.log(`🔄 Using mock translation: "${text}" → ${targetLanguage}`);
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

      console.log(`🌐 Google Translation: "${text}" → ${targetLanguage}${sourceLanguage ? ` (from ${sourceLanguage})` : ''}`);

      if (!this.translate) {
        throw new Error('Google Translation API not initialized');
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

      const detectedLanguage = metadata?.data?.translations?.[0]?.detectedSourceLanguage;
      
      console.log(`✅ Translation successful: "${translation}"${detectedLanguage ? ` (detected: ${detectedLanguage})` : ''}`);

      return {
        translatedText: translation,
        detectedLanguage,
        success: true,
      };
    } catch (error) {
      console.error('❌ Translation error:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Translation failed';
      if (error instanceof Error) {
        if (error.message.includes('credentials')) {
          errorMessage = 'Invalid Google Cloud credentials';
        } else if (error.message.includes('API not enabled')) {
          errorMessage = 'Cloud Translation API not enabled';
        } else if (error.message.includes('quota')) {
          errorMessage = 'Translation API quota exceeded';
        } else {
          errorMessage = error.message;
        }
      }
      
      return {
        translatedText: '',
        success: false,
        error: errorMessage,
      };
    }
  }
}

// Export singleton instance
export const translationService = new GoogleTranslationService();

// Export for testing
export { GoogleTranslationService };
