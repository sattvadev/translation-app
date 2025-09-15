export interface TranslationResult {
    translatedText: string;
    detectedLanguage?: string;
    success: boolean;
    error?: string;
}
export interface TranslationService {
    translateText(text: string, targetLanguage: string, sourceLanguage?: string): Promise<TranslationResult>;
}
declare class GoogleTranslationService implements TranslationService {
    private translate?;
    constructor();
    translateText(text: string, targetLanguage: string, sourceLanguage?: string): Promise<TranslationResult>;
}
export declare const translationService: GoogleTranslationService;
export { GoogleTranslationService };
//# sourceMappingURL=translationService.d.ts.map