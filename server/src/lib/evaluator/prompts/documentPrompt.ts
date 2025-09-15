import { DocumentEvaluationRequest } from '../types';

export function buildDocumentPrompt(request: DocumentEvaluationRequest): string {
  const { sourceLanguage, targetLanguage, segmentResults, criteria } = request;
  
  const segmentResultsJSON = JSON.stringify(segmentResults, null, 2);
  const criteriaJSON = JSON.stringify(criteria, null, 2);

  return `You are an expert bilingual reviewer for enterprise documentation. Respond only with JSON.

Given the segment level findings, compute overall and per criterion scores using the weights. Penalise critical errors such as hallucinations or entity mismatches heavily. Return JSON matching the schema.

Source language: ${sourceLanguage}
Target language: ${targetLanguage}

Segment-level results:
${segmentResultsJSON}

Criteria weights:
${criteriaJSON}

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
  "segments": []
}`;
}
