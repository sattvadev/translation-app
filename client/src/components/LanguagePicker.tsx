import React, { useState } from 'react';

interface LanguagePickerProps {
  onTranslate: (sourceLanguage: string, destLanguages: string[]) => void;
  isTranslating: boolean;
  translationResults?: Array<{
    language: string;
    success: boolean;
    error?: string;
    timestamp: string;
  }>;
}

const COMMON_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'fi', name: 'Finnish' },
  { code: 'pl', name: 'Polish' },
  { code: 'tr', name: 'Turkish' },
  { code: 'th', name: 'Thai' },
];

export default function LanguagePicker({
  onTranslate,
  isTranslating,
  translationResults = [],
}: LanguagePickerProps) {
  const [sourceLanguage, setSourceLanguage] = useState('auto');
  const [destLanguages, setDestLanguages] = useState<string[]>([]);
  const [isAutoDetect, setIsAutoDetect] = useState(true);

  const handleSourceLanguageChange = (value: string) => {
    if (value === 'auto') {
      setIsAutoDetect(true);
      setSourceLanguage('auto');
    } else {
      setIsAutoDetect(false);
      setSourceLanguage(value);
    }
  };

  const handleDestLanguageToggle = (languageCode: string) => {
    setDestLanguages(prev =>
      prev.includes(languageCode)
        ? prev.filter(lang => lang !== languageCode)
        : [...prev, languageCode]
    );
  };

  const handleTranslate = () => {
    if (destLanguages.length === 0) return;
    onTranslate(sourceLanguage, destLanguages);
  };

  const getLanguageName = (code: string) => {
    return COMMON_LANGUAGES.find(lang => lang.code === code)?.name || code;
  };

  return (
    <div className='bg-white p-6 rounded-lg shadow'>
      <h2 className='text-xl font-semibold mb-4'>Translation</h2>

      {/* Source Language Selection */}
      <div className='mb-6'>
        <label className='block text-sm font-medium text-gray-700 mb-2'>
          Source Language
        </label>
        <div className='flex items-center space-x-4'>
          <div className='flex items-center'>
            <input
              type='checkbox'
              id='auto-detect'
              checked={isAutoDetect}
              onChange={e => {
                setIsAutoDetect(e.target.checked);
                if (e.target.checked) {
                  setSourceLanguage('auto');
                }
              }}
              className='mr-2'
            />
            <label htmlFor='auto-detect' className='text-sm text-gray-700'>
              Auto-detect
            </label>
          </div>
          {!isAutoDetect && (
            <select
              value={sourceLanguage}
              onChange={e => setSourceLanguage(e.target.value)}
              className='px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500'
            >
              {COMMON_LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Destination Languages */}
      <div className='mb-6'>
        <label className='block text-sm font-medium text-gray-700 mb-2'>
          Destination Languages
        </label>
        <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-md p-3'>
          {COMMON_LANGUAGES.map(lang => (
            <label
              key={lang.code}
              className='flex items-center space-x-2 cursor-pointer'
            >
              <input
                type='checkbox'
                checked={destLanguages.includes(lang.code)}
                onChange={() => handleDestLanguageToggle(lang.code)}
                className='rounded'
              />
              <span className='text-sm text-gray-700'>{lang.name}</span>
            </label>
          ))}
        </div>
        {destLanguages.length > 0 && (
          <div className='mt-2'>
            <p className='text-sm text-gray-600'>
              Selected: {destLanguages.map(getLanguageName).join(', ')}
            </p>
          </div>
        )}
      </div>

      {/* Translate Button */}
      <button
        onClick={handleTranslate}
        disabled={destLanguages.length === 0 || isTranslating}
        className='w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-md font-medium'
      >
        {isTranslating
          ? 'Translating...'
          : `Translate to ${destLanguages.length} language${destLanguages.length !== 1 ? 's' : ''}`}
      </button>

      {/* Translation Results */}
      {translationResults.length > 0 && (
        <div className='mt-6'>
          <h3 className='text-lg font-medium text-gray-900 mb-3'>
            Translation Progress
          </h3>
          <div className='space-y-2'>
            {translationResults.map((result, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-3 rounded-md ${
                  result.success
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}
              >
                <div className='flex items-center space-x-3'>
                  <div
                    className={`w-3 h-3 rounded-full ${
                      result.success ? 'bg-green-500' : 'bg-red-500'
                    }`}
                  />
                  <span className='font-medium'>
                    {getLanguageName(result.language)}
                  </span>
                  {result.error && (
                    <span className='text-sm text-red-600'>{result.error}</span>
                  )}
                </div>
                <span className='text-sm text-gray-500'>
                  {result.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
