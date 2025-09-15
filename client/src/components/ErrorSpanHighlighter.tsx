import React from 'react';

interface ErrorSpanHighlighterProps {
  text: string;
  errorSpan?: string;
  className?: string;
  isFixed?: boolean;
  suggestedFix?: string; // The complete suggested fix to highlight when isFixed is true
}

export default function ErrorSpanHighlighter({
  text,
  errorSpan,
  className = '',
  isFixed = false,
  suggestedFix,
}: ErrorSpanHighlighterProps) {
  if (!errorSpan || !text) {
    return <span className={className}>{text}</span>;
  }

  // When fixed, we want to highlight the complete error span (the actual fixed text)
  // The errorSpan contains the text that was actually fixed in the target
  const textToHighlight = errorSpan;
  
  // Find the text to highlight in the original text (case-insensitive)
  const errorIndex = text.toLowerCase().indexOf(textToHighlight.toLowerCase());
  
  if (errorIndex === -1) {
    // If exact match not found, try to find partial matches
    const words = textToHighlight.split(' ');
    let bestMatch = { start: -1, end: -1, score: 0 };
    
    for (let i = 0; i < text.length; i++) {
      let score = 0;
      let wordIndex = 0;
      
      for (let j = i; j < text.length && wordIndex < words.length; j++) {
        const currentWord = text.substring(j, j + words[wordIndex].length).toLowerCase();
        if (currentWord === words[wordIndex].toLowerCase()) {
          score += words[wordIndex].length;
          wordIndex++;
          j += words[wordIndex - 1].length - 1; // Skip the matched word
        }
      }
      
      if (wordIndex === words.length && score > bestMatch.score) {
        bestMatch = { start: i, end: i + textToHighlight.length, score };
      }
    }
    
    if (bestMatch.start !== -1) {
      const highlightClass = isFixed 
        ? "bg-green-200 border-b-2 border-green-400 px-1 rounded"
        : "bg-red-200 border-b-2 border-red-400 px-1 rounded";
      
      return (
        <span className={className}>
          {text.substring(0, bestMatch.start)}
          <span className={highlightClass}>
            {text.substring(bestMatch.start, bestMatch.end)}
          </span>
          {text.substring(bestMatch.end)}
        </span>
      );
    }
    
    // If no match found, return original text
    return <span className={className}>{text}</span>;
  }

  // Highlight the exact match
  const highlightClass = isFixed 
    ? "bg-green-200 border-b-2 border-green-400 px-1 rounded"
    : "bg-red-200 border-b-2 border-red-400 px-1 rounded";
  
  return (
    <span className={className}>
      {text.substring(0, errorIndex)}
      <span className={highlightClass}>
        {text.substring(errorIndex, errorIndex + textToHighlight.length)}
      </span>
      {text.substring(errorIndex + textToHighlight.length)}
    </span>
  );
}
