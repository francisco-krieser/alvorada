import type { ThreadInsight } from './validators';

export interface ThreadListItem {
  id: string;
  conversationId: string;
  subject: string;
  participantsSummary: string;
  lastUpdated: Date;
  messageCount: number;
  attachmentCount: number;
  urgency?: 'low' | 'medium' | 'high';
}

export interface ThreadDetail {
  id: string;
  conversationId: string;
  subject: string;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
  messages: Array<{
    id: string;
    graphMessageId: string;
    from: string;
    to: string[];
    cc: string[];
    subject: string;
    sentAt: Date;
    bodyText: string;
    attachments: Array<{
      id: string;
      filename: string;
      mimeType: string;
      size: number;
    }>;
  }>;
  insights: ThreadInsight | null;
  lastUpdated: Date;
}
