import React, { useState, useEffect } from 'react';
import { translationMemoryApi } from '../api/client';
import { TranslationMemoryMatch } from '../types';

interface TranslationMemorySuggestionsProps {
  sourceText: string;
  projectId: string;
  language: string;
  onSelectSuggestion: (suggestion: TranslationMemoryMatch) => void;
  className?: string;
}

export default function TranslationMemorySuggestions({
  sourceText,
  projectId,
  language,
  onSelectSuggestion,
  className = '',
}: TranslationMemorySuggestionsProps) {
  const [suggestions, setSuggestions] = useState<TranslationMemoryMatch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!sourceText.trim() || !projectId || !language) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const response = await translationMemoryApi.findMatches(
          projectId,
          language,
          [sourceText]
        );

        // Combine exact and fuzzy matches, limit to 3 total
        const allMatches = [
          ...response.exactMatches,
          ...response.fuzzyMatches,
        ].slice(0, 3);

        setSuggestions(allMatches);
        setShowSuggestions(allMatches.length > 0);
      } catch (error) {
        console.error('Error fetching translation memory suggestions:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce the API call
    const timeoutId = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [sourceText, projectId, language]);

  const handleSuggestionClick = (suggestion: TranslationMemoryMatch) => {
    onSelectSuggestion(suggestion);
    setShowSuggestions(false);
  };

  const getSimilarityColor = (similarity: number) => {
    if (similarity >= 0.9) return 'text-green-600';
    if (similarity >= 0.7) return 'text-yellow-600';
    return 'text-orange-600';
  };

  const getSimilarityLabel = (similarity: number) => {
    if (similarity >= 0.9) return 'Exact';
    if (similarity >= 0.7) return 'Good';
    return 'Fuzzy';
  };

  if (!showSuggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <div className={`relative ${className}`}>
      <div className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-300 rounded-md shadow-lg mt-1">
        <div className="p-2 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">
              Translation Memory
            </span>
            {isLoading && (
              <div className="text-xs text-gray-500">Loading...</div>
            )}
          </div>
        </div>
        
        <div className="max-h-48 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <div
              key={index}
              className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              onClick={() => handleSuggestionClick(suggestion)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-900 mb-1">
                    {suggestion.targetSegment}
                  </div>
                  <div className="text-xs text-gray-500">
                    Source: {suggestion.sourceSegment}
                  </div>
                </div>
                <div className="ml-2 flex flex-col items-end">
                  <span
                    className={`text-xs font-medium ${getSimilarityColor(suggestion.similarity)}`}
                  >
                    {getSimilarityLabel(suggestion.similarity)}
                  </span>
                  <span className="text-xs text-gray-400">
                    {Math.round(suggestion.similarity * 100)}%
                  </span>
                  {suggestion.approved && (
                    <span className="text-xs text-green-600">✓</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="p-2 border-t border-gray-200 bg-gray-50">
          <div className="text-xs text-gray-500 text-center">
            Click to use suggestion
          </div>
        </div>
      </div>
    </div>
  );
}
