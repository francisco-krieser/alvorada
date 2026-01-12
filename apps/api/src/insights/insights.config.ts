import { ThreadInsight } from '@alvorada/shared';

export const INSIGHTS_CONFIG = {
  model: 'gpt-4o-mini',
  temperature: 0.3,
  systemMessage:
    'You are an email analysis assistant. Generate structured insights about email threads.',
  schemaName: 'thread_insight',
} as const;

export interface MessageInput {
  from: string;
  to: string[];
  subject: string;
  sentAt: Date;
  bodyText: string;
  attachments: Array<{ filename: string; mimeType: string }>;
}

export function buildInsightsPrompt(
  messages: MessageInput[],
  existingInsight?: ThreadInsight | null,
): string {
  const messagesText = messages
    .map(
      (msg, idx) => `
Message ${idx + 1}:
From: ${msg.from}
To: ${msg.to.join(', ')}
Subject: ${msg.subject}
Sent: ${msg.sentAt.toISOString()}
Attachments: ${msg.attachments.map((a) => a.filename).join(', ') || 'None'}
Body: ${msg.bodyText.substring(0, 1000)}${msg.bodyText.length > 1000 ? '...' : ''}
`,
    )
    .join('\n---\n');

  const prompt = `Analyze the following email thread and generate structured insights.

Email Thread:
${messagesText}

${existingInsight ? `\nPrevious insight (for context, but generate fresh):\n${JSON.stringify(existingInsight, null, 2)}` : ''}

Generate comprehensive insights following the provided schema.`;

  return prompt;
}

export function buildRetryPrompt(
  messages: MessageInput[],
  existingInsight: ThreadInsight | null | undefined,
  errorMessage: string,
): string {
  return `The previous attempt failed with error: ${errorMessage}

Please try again with the following email thread:

${buildInsightsPrompt(messages, existingInsight)}`;
}
