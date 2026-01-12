import { z } from 'zod';

export const ThreadInsightSchema = z.object({
  summary: z.string(),
  participants: z.array(z.string()),
  topics: z.array(z.string()),
  actionItems: z.array(
    z.object({
      task: z.string(),
      owner: z.string(),
    })
  ),
  urgency: z.enum(['low', 'medium', 'high']),
  requiresResponse: z.boolean(),
  attachmentCount: z.number(),
  attachmentTypes: z.array(z.string()),
  attachmentMentions: z.array(z.string()),
});

export type ThreadInsight = z.infer<typeof ThreadInsightSchema>;
