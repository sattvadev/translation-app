"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const translationService_1 = require("../services/translationService");
// Mock the Google Cloud Translate library
jest.mock('@google-cloud/translate/build/src/v2', () => ({
    Translate: jest.fn().mockImplementation(() => ({
        translate: jest.fn(),
    })),
}));
describe('GoogleTranslationService', () => {
    let translationService;
    let mockTranslate;
    beforeEach(() => {
        jest.clearAllMocks();
        translationService = new translationService_1.GoogleTranslationService();
        // Get the mocked translate function
        const Translate = require('@google-cloud/translate/build/src/v2').Translate;
        const mockInstance = new Translate();
        mockTranslate = mockInstance.translate;
    });
    describe('translateText', () => {
        it('should translate text with explicit source language', async () => {
            const mockTranslation = 'Hola mundo';
            const mockMetadata = {
                data: {
                    translations: [{
                            detectedSourceLanguage: 'en',
                        }],
                },
            };
            mockTranslate.mockResolvedValue([mockTranslation, mockMetadata]);
            const result = await translationService.translateText('Hello world', 'es', 'en');
            expect(result).toEqual({
                translatedText: 'Hola mundo',
                detectedLanguage: 'en',
                success: true,
            });
            expect(mockTranslate).toHaveBeenCalledWith('Hello world', {
                to: 'es',
                from: 'en',
            });
        });
        it('should translate text with auto-detection', async () => {
            const mockTranslation = 'Hola mundo';
            const mockMetadata = {
                data: {
                    translations: [{
                            detectedSourceLanguage: 'en',
                        }],
                },
            };
            mockTranslate.mockResolvedValue([mockTranslation, mockMetadata]);
            const result = await translationService.translateText('Hello world', 'es');
            expect(result).toEqual({
                translatedText: 'Hola mundo',
                detectedLanguage: 'en',
                success: true,
            });
            expect(mockTranslate).toHaveBeenCalledWith('Hello world', {
                to: 'es',
            });
        });
        it('should handle translation errors', async () => {
            const mockError = new Error('API quota exceeded');
            mockTranslate.mockRejectedValue(mockError);
            const result = await translationService.translateText('Hello world', 'es', 'en');
            expect(result).toEqual({
                translatedText: '',
                success: false,
                error: 'API quota exceeded',
            });
        });
        it('should handle auto mode with sourceLanguage parameter', async () => {
            const mockTranslation = 'Hola mundo';
            const mockMetadata = {
                data: {
                    translations: [{
                            detectedSourceLanguage: 'en',
                        }],
                },
            };
            mockTranslate.mockResolvedValue([mockTranslation, mockMetadata]);
            const result = await translationService.translateText('Hello world', 'es', 'auto');
            expect(result).toEqual({
                translatedText: 'Hola mundo',
                detectedLanguage: 'en',
                success: true,
            });
            expect(mockTranslate).toHaveBeenCalledWith('Hello world', {
                to: 'es',
            });
        });
    });
});
//# sourceMappingURL=translationService.test.js.map