import OpenAI from 'openai';
import { LLMEvaluationResponse } from './types';

export interface LLMUsageData {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: number;
  model: string;
}

export class LLMClient {
  private client: OpenAI | null = null;
  private model: string;
  private apiKey: string | null = null;
  private totalUsage: LLMUsageData = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    estimatedCost: 0,
    model: '',
  };

  constructor(model: string = 'gpt-4') {
    this.model = model;
    this.initializeClient();
  }

  private initializeClient(): void {
    try {
      // Get API key from environment
      this.apiKey = process.env.OPENAI_API_KEY || null;
      
      if (!this.apiKey) {
        console.warn('⚠️  OpenAI API key not found. LLM evaluation will use mock responses.');
        this.client = null;
        return;
      }

      this.client = new OpenAI({
        apiKey: this.apiKey,
        timeout: 60000, // 60 second timeout
      });
      console.log(`🤖 LLM Client initialized with model: ${this.model}`);
    } catch (error) {
      console.error('❌ Failed to initialize OpenAI client:', error);
      this.client = null;
    }
  }

  /**
   * Update API key dynamically
   */
  updateApiKey(apiKey: string | null): void {
    this.apiKey = apiKey;
    
    if (!apiKey) {
      this.client = null;
      console.warn('⚠️  OpenAI API key removed. LLM evaluation will use mock responses.');
      return;
    }

    try {
      this.client = new OpenAI({
        apiKey,
      });
      console.log(`🤖 LLM Client updated with new API key`);
    } catch (error) {
      console.error('❌ Failed to update OpenAI client:', error);
      this.client = null;
    }
  }

  /**
   * Update model dynamically
   */
  updateModel(model: string): void {
    this.model = model;
    console.log(`🤖 LLM Client model updated to: ${model}`);
  }

  /**
   * Call the LLM with a prompt and return structured JSON response
   */
  async evaluateSegments(prompt: string, expectedSegmentCount?: number): Promise<LLMEvaluationResponse> {
    console.log(`🔍 evaluateSegments called with client: ${this.client ? 'available' : 'null'}`);
    if (!this.client) {
      console.log('🔄 Using mock response for evaluateSegments');
      return this.getMockResponse(expectedSegmentCount);
    }

    try {
      const requestConfig: any = {
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert translation quality evaluator. Always respond with valid JSON matching the exact schema provided.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0,
        max_tokens: 4000,
      };

      console.log(`🔍 Using model: ${this.model} for segment evaluation`);
      console.log(`🔍 Model type check: ${typeof this.model}, value: "${this.model}"`);

      // Temporarily disable response_format for all models to debug the issue
      console.log(`⚠️  Skipping response_format for model: ${this.model} (disabled for debugging)`);

      const response = await this.client.chat.completions.create(requestConfig);

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response content from LLM');
      }

      // Handle JSON wrapped in markdown code blocks (for models that don't support response_format)
      let jsonContent = content;
      if (content.includes('```json')) {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          jsonContent = jsonMatch[1];
        }
      } else if (content.includes('```')) {
        // Handle generic code blocks
        const codeMatch = content.match(/```\s*([\s\S]*?)\s*```/);
        if (codeMatch) {
          jsonContent = codeMatch[1];
        }
      }

      const parsed = JSON.parse(jsonContent) as LLMEvaluationResponse;
      this.validateResponse(parsed);
      
      // Process usage data
      const usage = this.processUsage(response.usage);
      console.log(`✅ LLM evaluation completed for ${parsed.segments.length} segments`);
      console.log(`📊 Token usage: ${usage.totalTokens} tokens, estimated cost: $${usage.estimatedCost.toFixed(4)}`);
      
      return parsed;
    } catch (error) {
      console.error('❌ LLM evaluation failed:', error);
      throw new Error(`LLM evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Call the LLM for document-level evaluation
   */
  async evaluateDocument(prompt: string): Promise<LLMEvaluationResponse> {
    if (!this.client) {
      return this.getMockDocumentResponse();
    }

    try {
      const requestConfig: any = {
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert translation quality evaluator. Always respond with valid JSON matching the exact schema provided.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0,
        max_tokens: 2000,
      };

      console.log(`🔍 Using model: ${this.model} for document evaluation`);

      // Temporarily disable response_format for all models to debug the issue
      console.log(`⚠️  Skipping response_format for model: ${this.model} (disabled for debugging)`);

      const response = await this.client.chat.completions.create(requestConfig);

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response content from LLM');
      }

      // Handle JSON wrapped in markdown code blocks (for models that don't support response_format)
      let jsonContent = content;
      if (content.includes('```json')) {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          jsonContent = jsonMatch[1];
        }
      } else if (content.includes('```')) {
        // Handle generic code blocks
        const codeMatch = content.match(/```\s*([\s\S]*?)\s*```/);
        if (codeMatch) {
          jsonContent = codeMatch[1];
        }
      }

      const parsed = JSON.parse(jsonContent) as LLMEvaluationResponse;
      this.validateResponse(parsed);
      
      // Process usage data
      const usage = this.processUsage(response.usage);
      console.log(`✅ LLM document evaluation completed`);
      console.log(`📊 Token usage: ${usage.totalTokens} tokens, estimated cost: $${usage.estimatedCost.toFixed(4)}`);
      
      return parsed;
    } catch (error) {
      console.error('❌ LLM document evaluation failed:', error);
      throw new Error(`LLM document evaluation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validate the LLM response structure
   */
  private validateResponse(response: any): void {
    if (!response.overall || typeof response.overall.score !== 'number') {
      throw new Error('Invalid response: missing or invalid overall score');
    }
    
    if (!Array.isArray(response.criteria)) {
      throw new Error('Invalid response: criteria must be an array');
    }
    
    if (!Array.isArray(response.segments)) {
      throw new Error('Invalid response: segments must be an array');
    }
    
    // Validate criteria structure
    for (const criterion of response.criteria) {
      if (!criterion.name || typeof criterion.score !== 'number') {
        throw new Error('Invalid response: criteria must have name and score');
      }
    }
    
    // Validate segments structure
    for (const segment of response.segments) {
      if (typeof segment.index !== 'number' || typeof segment.score !== 'number') {
        throw new Error('Invalid response: segments must have index and score');
      }
    }
  }

  /**
   * Get mock response when LLM is not available
   */
  private getMockResponse(expectedSegmentCount: number = 2): LLMEvaluationResponse {
    console.log('🔄 Using mock LLM response');
    
    return {
      overall: {
        score: 85,
        explanation: 'Mock evaluation - overall quality is good with minor issues',
      },
      criteria: [
        { name: 'Adequacy', weight: 35, score: 88, notes: 'Mock: Most meaning conveyed correctly' },
        { name: 'Fluency', weight: 20, score: 82, notes: 'Mock: Generally natural with minor issues' },
        { name: 'Faithfulness', weight: 20, score: 90, notes: 'Mock: No major distortions detected' },
        { name: 'Terminology', weight: 15, score: 80, notes: 'Mock: Some terminology inconsistencies' },
        { name: 'Accuracy', weight: 10, score: 85, notes: 'Mock: Numbers and entities mostly correct' },
      ],
      segments: Array.from({ length: expectedSegmentCount }, (_, i) => ({
        index: i,
        score: 85 + (i * 5),
        flags: i === 0 ? ['terminology_mismatch'] : [],
        error_spans: { source: '', target: '' },
        suggested_fix: i === 0 ? 'Consider using preferred terminology from glossary' : '',
      })),
    };
  }

  /**
   * Get mock document response when LLM is not available
   */
  private getMockDocumentResponse(): LLMEvaluationResponse {
    console.log('🔄 Using mock LLM document response');
    
    return {
      overall: {
        score: 87,
        explanation: 'Mock document evaluation - good overall quality with room for improvement',
      },
      criteria: [
        { name: 'Adequacy', weight: 35, score: 89, notes: 'Mock: Comprehensive meaning transfer' },
        { name: 'Fluency', weight: 20, score: 84, notes: 'Mock: Natural flow with minor issues' },
        { name: 'Faithfulness', weight: 20, score: 91, notes: 'Mock: High fidelity to source' },
        { name: 'Terminology', weight: 15, score: 82, notes: 'Mock: Good terminology consistency' },
        { name: 'Accuracy', weight: 10, score: 88, notes: 'Mock: Accurate technical details' },
      ],
      segments: [],
    };
  }

  /**
   * Check if LLM client is available
   */
  isAvailable(): boolean {
    return this.client !== null;
  }

  /**
   * Get the current model name
   */
  getModel(): string {
    return this.model;
  }

  /**
   * Calculate estimated cost based on token usage
   */
  private calculateCost(promptTokens: number, completionTokens: number): number {
    // GPT-4 pricing (as of 2024): $0.03 per 1K input tokens, $0.06 per 1K output tokens
    // GPT-3.5-turbo: $0.001 per 1K input tokens, $0.002 per 1K output tokens
    let inputRate = 0.03;
    let outputRate = 0.06;
    
    if (this.model.includes('gpt-3.5')) {
      inputRate = 0.001;
      outputRate = 0.002;
    }
    
    const inputCost = (promptTokens / 1000) * inputRate;
    const outputCost = (completionTokens / 1000) * outputRate;
    
    return inputCost + outputCost;
  }

  /**
   * Process usage data from OpenAI response
   */
  private processUsage(usage: any): LLMUsageData {
    const promptTokens = usage?.prompt_tokens || 0;
    const completionTokens = usage?.completion_tokens || 0;
    const totalTokens = usage?.total_tokens || promptTokens + completionTokens;
    const estimatedCost = this.calculateCost(promptTokens, completionTokens);

    // Update total usage
    this.totalUsage.promptTokens += promptTokens;
    this.totalUsage.completionTokens += completionTokens;
    this.totalUsage.totalTokens += totalTokens;
    this.totalUsage.estimatedCost += estimatedCost;
    this.totalUsage.model = this.model;

    return {
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCost,
      model: this.model,
    };
  }

  /**
   * Get total usage statistics for this session
   */
  getTotalUsage(): LLMUsageData {
    return { ...this.totalUsage };
  }

  /**
   * Reset usage statistics
   */
  resetUsage(): void {
    this.totalUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      estimatedCost: 0,
      model: this.model,
    };
  }
}
