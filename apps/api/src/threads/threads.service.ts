import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { UserRepository } from '../users/repositories/user.repository';
import { ThreadRepository } from './repositories/thread.repository';
import { ThreadInsightRepository } from './repositories/thread-insight.repository';
import { InsightsService } from '../insights/insights.service';
import { ThreadListItem, ThreadDetail } from '@alvorada/shared';
import { Urgency } from '@prisma/client';

@Injectable()
export class ThreadsService {
  private readonly logger = new Logger(ThreadsService.name);

  constructor(
    private userRepository: UserRepository,
    private threadRepository: ThreadRepository,
    private threadInsightRepository: ThreadInsightRepository,
    private insightsService: InsightsService,
  ) {}

  async listThreads(userId: string): Promise<ThreadListItem[]> {
    const user = await this.userRepository.findByClerkId(userId);

    if (!user) {
      return [];
    }

    const threads = await this.threadRepository.findAllByUserId(user.id);

    return threads.map((thread) => {
      const participants = new Set<string>();
      thread.messages.forEach((msg) => {
        participants.add(msg.from);
        msg.to.forEach((t) => participants.add(t));
        msg.cc.forEach((c) => participants.add(c));
      });

      const attachmentCount = thread.messages.reduce(
        (sum, msg) => sum + msg.attachments.length,
        0,
      );

      const urgency = thread.insights?.urgency as Urgency | undefined;

      return {
        id: thread.id,
        conversationId: thread.conversationId,
        subject: thread.subject,
        participantsSummary: Array.from(participants)
          .slice(0, 3)
          .join(', ') + (participants.size > 3 ? '...' : ''),
        lastUpdated: thread.updatedAt,
        messageCount: thread.messages.length,
        attachmentCount,
        urgency,
      };
    });
  }

  async getThreadDetail(userId: string, threadId: string): Promise<ThreadDetail> {
    const user = await this.userRepository.findByClerkId(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const thread = await this.threadRepository.findByIdAndUserId(
      threadId,
      user.id,
    );

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    // ThreadInsight type now matches Prisma schema, so we can use it directly
    const insight = thread.insights
      ? {
          summary: thread.insights.summary,
          participants: thread.insights.participants,
          topics: thread.insights.topics,
          actionItems: thread.insights.actionItems.map((item) => ({
            task: item.task,
            owner: item.owner,
          })),
          urgency: thread.insights.urgency as 'low' | 'medium' | 'high', // Prisma Urgency enum
          requiresResponse: thread.insights.requiresResponse,
          attachmentCount: thread.insights.attachmentCount,
          attachmentTypes: thread.insights.attachmentTypes,
          attachmentMentions: thread.insights.attachmentMentions,
        }
      : null;

    return {
      id: thread.id,
      conversationId: thread.conversationId,
      subject: thread.subject,
      lastMessageAt: thread.lastMessageAt,
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
      messages: thread.messages.map((msg) => ({
        id: msg.id,
        graphMessageId: msg.graphMessageId,
        from: msg.from,
        to: msg.to,
        cc: msg.cc,
        subject: msg.subject,
        sentAt: msg.sentAt,
        bodyText: msg.bodyText,
        attachments: msg.attachments.map((att) => ({
          id: att.id,
          filename: att.filename,
          mimeType: att.mimeType,
          size: att.size,
        })),
      })),
      insights: insight,
      lastUpdated: thread.insights?.updatedAt || thread.updatedAt,
    };
  }

  /**
   * Updates thread metadata and regenerates insights after message deletions.
   * This ensures the thread's lastMessageAt and subject reflect the remaining messages,
   * and insights are regenerated based on the updated message set.
   */
  async updateThreadAfterDeletions(threadId: string): Promise<void> {
    // Get all remaining messages for the thread
    const threadMessages = await this.threadRepository.getThreadMessages(
      threadId,
    );

    if (threadMessages.length === 0) {
      // Thread has no messages left, should have been deleted
      this.logger.warn(
        `Thread ${threadId} has no messages but wasn't deleted`,
      );
      return;
    }

    // Find the latest message to update thread metadata
    const latestMessage = threadMessages[threadMessages.length - 1];
    const subject = latestMessage.subject || '(No Subject)';

    // Update thread metadata
    await this.threadRepository.update(threadId, {
      subject,
      lastMessageAt: latestMessage.sentAt,
    });

    // Regenerate insights with updated message set
    await this.generateThreadInsights(threadId);
  }

  /**
   * Generates or updates AI insights for a thread.
   * Fetches all messages in the thread, retrieves existing insights if any,
   * and generates new insights using the AI service.
   */
  async generateThreadInsights(threadId: string): Promise<void> {
    // Get all messages for the thread
    const threadMessages = await this.threadRepository.getThreadMessages(
      threadId,
    );

    // Get existing insight if it exists
    const existingInsight =
      await this.threadInsightRepository.findWithActionItems(threadId);

    // Convert existing insight from Prisma format to ThreadInsight format if it exists
    const existingInsightForPrompt = existingInsight
      ? {
          summary: existingInsight.summary,
          participants: existingInsight.participants,
          topics: existingInsight.topics,
          actionItems: existingInsight.actionItems.map((item) => ({
            task: item.task,
            owner: item.owner,
          })),
          urgency: existingInsight.urgency as 'low' | 'medium' | 'high',
          requiresResponse: existingInsight.requiresResponse,
          attachmentCount: existingInsight.attachmentCount,
          attachmentTypes: existingInsight.attachmentTypes,
          attachmentMentions: existingInsight.attachmentMentions,
        }
      : null;

    // Generate insights using AI service
    const insightData = await this.insightsService.generateInsights(
      threadMessages.map((m) => ({
        from: m.from,
        to: m.to,
        subject: m.subject,
        sentAt: m.sentAt,
        bodyText: m.bodyText,
        attachments: m.attachments.map((a) => ({
          filename: a.filename,
          mimeType: a.mimeType,
        })),
      })),
      existingInsightForPrompt,
    );

    // Save insights to database
    await this.threadInsightRepository.upsertWithActionItems(
      threadId,
      insightData,
    );
  }
}
