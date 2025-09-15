// Golden set for calibration - small built-in test set with known expected ranges

export interface GoldenSegment {
  source: string;
  target: string;
  expectedScoreRange: {
    min: number;
    max: number;
  };
  expectedFlags: string[];
  description: string;
}

export const GOLDEN_SET: GoldenSegment[] = [
  {
    source: "Hello world",
    target: "Hola mundo",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Perfect simple translation"
  },
  {
    source: "The meeting is scheduled for 3:00 PM on Friday.",
    target: "La reunión está programada para las 3:00 PM el viernes.",
    expectedScoreRange: { min: 80, max: 90 },
    expectedFlags: [],
    description: "Good translation with time and day"
  },
  {
    source: "Please visit our website at https://example.com for more information.",
    target: "Por favor visite nuestro sitio web en https://example.com para más información.",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Translation with URL preservation"
  },
  {
    source: "The price is $29.99 including tax.",
    target: "El precio es $29.99 incluyendo impuestos.",
    expectedScoreRange: { min: 80, max: 90 },
    expectedFlags: [],
    description: "Translation with currency preservation"
  },
  {
    source: "Contact us at support@company.com",
    target: "Contáctanos en support@company.com",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Translation with email preservation"
  },
  {
    source: "The temperature is 25°C today.",
    target: "La temperatura es 77°F hoy.",
    expectedScoreRange: { min: 40, max: 60 },
    expectedFlags: ['numeric_mismatch'],
    description: "Incorrect unit conversion - should flag numeric mismatch"
  },
  {
    source: "We offer 24/7 customer support.",
    target: "Ofrecemos soporte al cliente las 24 horas del día.",
    expectedScoreRange: { min: 70, max: 85 },
    expectedFlags: [],
    description: "Good translation with time expression adaptation"
  },
  {
    source: "The document was created on January 15, 2024.",
    target: "El documento fue creado el 15 de enero de 2024.",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Perfect date translation"
  },
  {
    source: "This is a very long sentence that contains multiple clauses and should be translated accurately while maintaining the original meaning and structure of the content.",
    target: "Esta es una oración muy larga que contiene múltiples cláusulas y debe traducirse con precisión manteniendo el significado original.",
    expectedScoreRange: { min: 75, max: 85 },
    expectedFlags: [],
    description: "Long sentence translation - good but slightly truncated"
  },
  {
    source: "The user clicked the 'Submit' button.",
    target: "El usuario hizo clic en el botón 'Enviar'.",
    expectedScoreRange: { min: 80, max: 90 },
    expectedFlags: [],
    description: "UI element translation with proper localization"
  },
  {
    source: "Error: File not found",
    target: "Error: Archivo no encontrado",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Technical error message translation"
  },
  {
    source: "The quick brown fox jumps over the lazy dog.",
    target: "El rápido zorro marrón salta sobre el perro perezoso.",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Classic pangram translation"
  },
  {
    source: "Please enter your email address.",
    target: "Por favor, introduce tu dirección de correo electrónico.",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Form instruction translation"
  },
  {
    source: "The API returns a JSON response.",
    target: "La API devuelve una respuesta JSON.",
    expectedScoreRange: { min: 80, max: 90 },
    expectedFlags: [],
    description: "Technical translation with acronyms"
  },
  {
    source: "Download the PDF file here.",
    target: "Descarga el archivo PDF aquí.",
    expectedScoreRange: { min: 85, max: 95 },
    expectedFlags: [],
    description: "Simple instruction with file format"
  }
];

export interface CalibrationResult {
  totalSegments: number;
  averageScore: number;
  scoreDistribution: {
    excellent: number; // 90-100
    good: number;      // 70-89
    fair: number;      // 50-69
    poor: number;      // 0-49
  };
  flagAccuracy: {
    correctFlags: number;
    missedFlags: number;
    falsePositives: number;
  };
  segmentResults: Array<{
    index: number;
    source: string;
    target: string;
    actualScore: number;
    expectedRange: { min: number; max: number };
    withinRange: boolean;
    actualFlags: string[];
    expectedFlags: string[];
    flagsMatch: boolean;
  }>;
}

/**
 * Analyze calibration results against the golden set
 */
export function analyzeCalibrationResults(
  goldenSet: GoldenSegment[],
  evaluationResults: Array<{
    index: number;
    score: number;
    flags: string[];
  }>
): CalibrationResult {
  const segmentResults = goldenSet.map((golden, index) => {
    const result = evaluationResults[index];
    const withinRange = result.score >= golden.expectedScoreRange.min && 
                       result.score <= golden.expectedScoreRange.max;
    
    const actualFlags = result.flags || [];
    const expectedFlags = golden.expectedFlags;
    
    // Simple flag matching - could be more sophisticated
    const flagsMatch = actualFlags.length === expectedFlags.length &&
                      actualFlags.every(flag => expectedFlags.includes(flag));

    return {
      index,
      source: golden.source,
      target: golden.target,
      actualScore: result.score,
      expectedRange: golden.expectedScoreRange,
      withinRange,
      actualFlags,
      expectedFlags,
      flagsMatch,
    };
  });

  const averageScore = segmentResults.reduce((sum, r) => sum + r.actualScore, 0) / segmentResults.length;

  const scoreDistribution = {
    excellent: segmentResults.filter(r => r.actualScore >= 90).length,
    good: segmentResults.filter(r => r.actualScore >= 70 && r.actualScore < 90).length,
    fair: segmentResults.filter(r => r.actualScore >= 50 && r.actualScore < 70).length,
    poor: segmentResults.filter(r => r.actualScore < 50).length,
  };

  const flagAccuracy = {
    correctFlags: segmentResults.filter(r => r.flagsMatch).length,
    missedFlags: segmentResults.filter(r => 
      r.expectedFlags.length > 0 && r.actualFlags.length === 0
    ).length,
    falsePositives: segmentResults.filter(r => 
      r.expectedFlags.length === 0 && r.actualFlags.length > 0
    ).length,
  };

  return {
    totalSegments: segmentResults.length,
    averageScore,
    scoreDistribution,
    flagAccuracy,
    segmentResults,
  };
}
