"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GoogleTranslationService = exports.translationService = void 0;
const v2_1 = require("@google-cloud/translate/build/src/v2");
class GoogleTranslationService {
    constructor() {
        this.translate = new v2_1.Translate({
            projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
            keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
        });
    }
    async translateText(text, targetLanguage, sourceLanguage) {
        try {
            // Mock translation for testing when Google API is not configured
            if (!process.env.GOOGLE_CLOUD_PROJECT_ID || !process.env.GOOGLE_CLOUD_KEY_FILE) {
                const mockTranslations = {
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
            const options = {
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
        }
        catch (error) {
            console.error('Translation error:', error);
            return {
                translatedText: '',
                success: false,
                error: error instanceof Error ? error.message : 'Translation failed',
            };
        }
    }
}
exports.GoogleTranslationService = GoogleTranslationService;
// Export singleton instance
exports.translationService = new GoogleTranslationService();
//# sourceMappingURL=translationService.js.map