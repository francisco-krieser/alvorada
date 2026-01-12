import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { ThreadInsightSchema, ThreadInsight } from '@alvorada/shared';
import {
  INSIGHTS_CONFIG,
  MessageInput,
  buildInsightsPrompt,
  buildRetryPrompt,
} from './insights.config';

@Injectable()
export class InsightsService {
  private readonly logger = new Logger(InsightsService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required');
    }
    this.openai = new OpenAI({ apiKey });
  }

  async generateInsights(
    messages: MessageInput[],
    existingInsight?: ThreadInsight | null,
  ): Promise<ThreadInsight> {
    const prompt = buildInsightsPrompt(messages, existingInsight);

    try {
      const response = await this.openai.beta.chat.completions.parse({
        model: INSIGHTS_CONFIG.model,
        messages: [
          {
            role: 'system',
            content: INSIGHTS_CONFIG.systemMessage,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: INSIGHTS_CONFIG.temperature,
        response_format: zodResponseFormat(
          ThreadInsightSchema,
          INSIGHTS_CONFIG.schemaName,
        ),
      });

      const parsed = response.choices[0]?.message?.parsed;
      if (!parsed) {
        throw new Error('Empty or invalid response from OpenAI');
      }

      // The response is already validated by OpenAI, but we validate again for type safety
      const validated = ThreadInsightSchema.parse(parsed);
      return validated;
    } catch (error) {
      this.logger.error('Error generating insights:', error);
      // If structured output fails, retry with fix prompt
      if (error instanceof Error) {
        this.logger.warn('Structured output failed, attempting retry');
        return this.retryWithFixPrompt(messages, existingInsight, error.message);
      }
      throw error;
    }
  }

  private async retryWithFixPrompt(
    messages: MessageInput[],
    existingInsight: ThreadInsight | null | undefined,
    errorMessage: string,
  ): Promise<ThreadInsight> {
    const fixPrompt = buildRetryPrompt(messages, existingInsight, errorMessage);

    const response = await this.openai.beta.chat.completions.parse({
      model: INSIGHTS_CONFIG.model,
      messages: [
        {
          role: 'system',
          content: INSIGHTS_CONFIG.systemMessage,
        },
        {
          role: 'user',
          content: fixPrompt,
        },
      ],
      temperature: INSIGHTS_CONFIG.temperature,
      response_format: zodResponseFormat(
        ThreadInsightSchema,
        INSIGHTS_CONFIG.schemaName,
      ),
    });

    const parsed = response.choices[0]?.message?.parsed;
    if (!parsed) {
      throw new Error('Empty or invalid response from OpenAI on retry');
    }

    return ThreadInsightSchema.parse(parsed);
  }
}
