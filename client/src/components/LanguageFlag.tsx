import React from 'react';

// Language mapping for full names and flag emojis
const LANGUAGE_MAP: Record<string, { name: string; flag: string }> = {
  'en': { name: 'English', flag: '🇺🇸' },
  'it': { name: 'Italian', flag: '🇮🇹' },
  'hi': { name: 'Hindi', flag: '🇮🇳' },
  'es': { name: 'Spanish', flag: '🇪🇸' },
  'fr': { name: 'French', flag: '🇫🇷' },
  'de': { name: 'German', flag: '🇩🇪' },
  'pt': { name: 'Portuguese', flag: '🇵🇹' },
  'ru': { name: 'Russian', flag: '🇷🇺' },
  'ja': { name: 'Japanese', flag: '🇯🇵' },
  'ko': { name: 'Korean', flag: '🇰🇷' },
  'zh': { name: 'Chinese', flag: '🇨🇳' },
  'ar': { name: 'Arabic', flag: '🇸🇦' },
  'nl': { name: 'Dutch', flag: '🇳🇱' },
  'sv': { name: 'Swedish', flag: '🇸🇪' },
  'no': { name: 'Norwegian', flag: '🇳🇴' },
  'da': { name: 'Danish', flag: '🇩🇰' },
  'fi': { name: 'Finnish', flag: '🇫🇮' },
  'pl': { name: 'Polish', flag: '🇵🇱' },
  'tr': { name: 'Turkish', flag: '🇹🇷' },
  'th': { name: 'Thai', flag: '🇹🇭' },
  'vi': { name: 'Vietnamese', flag: '🇻🇳' },
  'id': { name: 'Indonesian', flag: '🇮🇩' },
  'ms': { name: 'Malay', flag: '🇲🇾' },
  'tl': { name: 'Filipino', flag: '🇵🇭' },
  'uk': { name: 'Ukrainian', flag: '🇺🇦' },
  'cs': { name: 'Czech', flag: '🇨🇿' },
  'hu': { name: 'Hungarian', flag: '🇭🇺' },
  'ro': { name: 'Romanian', flag: '🇷🇴' },
  'bg': { name: 'Bulgarian', flag: '🇧🇬' },
  'hr': { name: 'Croatian', flag: '🇭🇷' },
  'sk': { name: 'Slovak', flag: '🇸🇰' },
  'sl': { name: 'Slovenian', flag: '🇸🇮' },
  'et': { name: 'Estonian', flag: '🇪🇪' },
  'lv': { name: 'Latvian', flag: '🇱🇻' },
  'lt': { name: 'Lithuanian', flag: '🇱🇹' },
  'el': { name: 'Greek', flag: '🇬🇷' },
  'he': { name: 'Hebrew', flag: '🇮🇱' },
  'fa': { name: 'Persian', flag: '🇮🇷' },
  'ur': { name: 'Urdu', flag: '🇵🇰' },
  'bn': { name: 'Bengali', flag: '🇧🇩' },
  'ta': { name: 'Tamil', flag: '🇮🇳' },
  'te': { name: 'Telugu', flag: '🇮🇳' },
  'ml': { name: 'Malayalam', flag: '🇮🇳' },
  'kn': { name: 'Kannada', flag: '🇮🇳' },
  'gu': { name: 'Gujarati', flag: '🇮🇳' },
  'pa': { name: 'Punjabi', flag: '🇮🇳' },
  'mr': { name: 'Marathi', flag: '🇮🇳' },
  'ne': { name: 'Nepali', flag: '🇳🇵' },
  'si': { name: 'Sinhala', flag: '🇱🇰' },
  'my': { name: 'Burmese', flag: '🇲🇲' },
  'km': { name: 'Khmer', flag: '🇰🇭' },
  'lo': { name: 'Lao', flag: '🇱🇦' },
  'ka': { name: 'Georgian', flag: '🇬🇪' },
  'am': { name: 'Amharic', flag: '🇪🇹' },
  'sw': { name: 'Swahili', flag: '🇰🇪' },
  'zu': { name: 'Zulu', flag: '🇿🇦' },
  'af': { name: 'Afrikaans', flag: '🇿🇦' },
  'is': { name: 'Icelandic', flag: '🇮🇸' },
  'mt': { name: 'Maltese', flag: '🇲🇹' },
  'cy': { name: 'Welsh', flag: '🇬🇧' },
  'ga': { name: 'Irish', flag: '🇮🇪' },
  'eu': { name: 'Basque', flag: '🇪🇸' },
  'ca': { name: 'Catalan', flag: '🇪🇸' },
  'gl': { name: 'Galician', flag: '🇪🇸' },
};

// Helper function to get language info
const getLanguageInfo = (langCode: string) => {
  return LANGUAGE_MAP[langCode.toLowerCase()] || { name: langCode.toUpperCase(), flag: '🌐' };
};

interface LanguageFlagProps {
  language: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showName?: boolean;
  className?: string;
}

export default function LanguageFlag({ 
  language, 
  size = 'md', 
  showName = false, 
  className = '' 
}: LanguageFlagProps) {
  const languageInfo = getLanguageInfo(language);
  
  const sizeClasses = {
    sm: 'w-6 h-6 text-sm',
    md: 'w-8 h-8 text-lg',
    lg: 'w-12 h-12 text-2xl',
    xl: 'w-16 h-16 text-3xl',
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={`${sizeClasses[size]} rounded-full bg-white border-2 border-gray-200 flex items-center justify-center shadow-sm`}>
        {languageInfo.flag}
      </div>
      {showName && (
        <span className="text-sm font-medium text-gray-700">
          {languageInfo.name}
        </span>
      )}
    </div>
  );
}
