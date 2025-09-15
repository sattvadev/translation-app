import { SegmentBatchRequest } from '../types';

export function buildSegmentPrompt(request: SegmentBatchRequest): string {
  const { sourceLanguage, targetLanguage, glossary, segments } = request;
  
  const glossaryJSON = JSON.stringify(glossary, null, 2);
  const segmentsJSON = JSON.stringify(segments, null, 2);

  return `You are an expert bilingual reviewer. Judge translation quality conservatively. Never invent content. Respond only with JSON that matches the provided schema.

Source language code: ${sourceLanguage}
Target language code: ${targetLanguage}
Glossary entries: ${glossaryJSON}
For each pair, score from 0 to 100 and list flags and a suggested concise fix if needed.
Pairs:
${segmentsJSON}

Respond with JSON matching this exact schema:
{
  "overall": {
    "score": 0,
    "explanation": ""
  },
  "criteria": [
    { "name": "Adequacy", "weight": 35, "score": 0, "notes": "" },
    { "name": "Fluency", "weight": 20, "score": 0, "notes": "" },
    { "name": "Faithfulness", "weight": 20, "score": 0, "notes": "" },
    { "name": "Terminology", "weight": 15, "score": 0, "notes": "" },
    { "name": "Accuracy", "weight": 10, "score": 0, "notes": "" }
  ],
  "segments": [
    {
      "index": 0,
      "score": 0,
      "flags": ["missing_number","terminology_mismatch","hallucination","grammar","punctuation","formatting","entity_mismatch"],
      "error_spans": { "source": "", "target": "" },
      "suggested_fix": ""
    }
  ]
}`;
}
