import React, { useState, useEffect } from 'react';

import { glossaryApi } from '../api/client';
import { GlossaryTerm } from '../types';

interface GlossaryHighlighterProps {
  text: string;
  projectId: string;
  language: string;
  className?: string;
}

interface HighlightedSegment {
  text: string;
  isHighlighted: boolean;
  term?: GlossaryTerm;
  startIndex: number;
  endIndex: number;
}

export default function GlossaryHighlighter({
  text,
  projectId,
  language,
  className = '',
}: GlossaryHighlighterProps) {
  const [highlights, setHighlights] = useState<HighlightedSegment[]>([]);
  const [hoveredTerm, setHoveredTerm] = useState<GlossaryTerm | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });


  useEffect(() => {
    const findHighlights = async () => {
      try {
        const response = await glossaryApi.findMatches(
          projectId,
          language,
          text
        );
        const matches = response.matches || [];

        // Sort matches by start index (descending) to avoid index shifting issues
        const sortedMatches = matches.sort(
          (a, b) => b.startIndex - a.startIndex
        );

        let segments: HighlightedSegment[] = [];
        let lastIndex = 0;

        // Process matches from end to beginning
        for (const match of sortedMatches) {
          // Add text before the match
          if (match.startIndex > lastIndex) {
            segments.unshift({
              text: text.substring(lastIndex, match.startIndex),
              isHighlighted: false,
              startIndex: lastIndex,
              endIndex: match.startIndex,
            });
          }

          // Add the highlighted match
          segments.unshift({
            text: text.substring(match.startIndex, match.endIndex),
            isHighlighted: true,
            term: match.term,
            startIndex: match.startIndex,
            endIndex: match.endIndex,
          });

          lastIndex = match.endIndex;
        }

        // Add remaining text after the last match
        if (lastIndex < text.length) {
          segments.unshift({
            text: text.substring(lastIndex),
            isHighlighted: false,
            startIndex: lastIndex,
            endIndex: text.length,
          });
        }

        // If no matches, add the entire text as one segment
        if (segments.length === 0) {
          segments = [
            {
              text,
              isHighlighted: false,
              startIndex: 0,
              endIndex: text.length,
            },
          ];
        }

        setHighlights(segments);
      } catch (error) {
        console.error('Error finding glossary matches:', error);
        // Fallback to unhighlighted text
        setHighlights([
          {
            text,
            isHighlighted: false,
            startIndex: 0,
            endIndex: text.length,
          },
        ]);
      }
    };

    if (text && projectId && language) {
      findHighlights();
    }
  }, [text, projectId, language]);

  const handleMouseEnter = (term: GlossaryTerm, event: React.MouseEvent) => {
    setHoveredTerm(term);
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  const handleMouseLeave = () => {
    setHoveredTerm(null);
  };

  const handleMouseMove = (event: React.MouseEvent) => {
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  return (
    <div className={`relative ${className}`}>
      <span>
        {highlights.length > 0 ? (
          highlights.map((segment, index) => (
            <span key={index}>
              {segment.isHighlighted ? (
                <span
                  className='bg-yellow-200 cursor-help border-b-2 border-yellow-400'
                  onMouseEnter={e =>
                    segment.term && handleMouseEnter(segment.term, e)
                  }
                  onMouseLeave={handleMouseLeave}
                  onMouseMove={handleMouseMove}
                  title={
                    segment.term
                      ? `${segment.term.sourceTerm} → ${segment.term.targetTerm}`
                      : ''
                  }
                >
                  {segment.text}
                </span>
              ) : (
                segment.text
              )}
            </span>
          ))
        ) : (
          <span>{text || ''}</span>
        )}
      </span>

      {/* Tooltip */}
      {hoveredTerm && (
        <div
          className='fixed z-50 bg-gray-900 text-white px-3 py-2 rounded-lg shadow-lg text-sm max-w-xs'
          style={{
            left: mousePosition.x + 10,
            top: mousePosition.y - 40,
            pointerEvents: 'none',
          }}
        >
          <div className='font-medium'>{hoveredTerm.sourceTerm}</div>
          <div className='text-gray-300'>→ {hoveredTerm.targetTerm}</div>
          {hoveredTerm.language && (
            <div className='text-xs text-gray-400 mt-1'>
              Language: {hoveredTerm.language}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
