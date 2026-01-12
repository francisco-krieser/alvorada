import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ThreadInsight, Urgency } from '@prisma/client';

export interface InsightData {
  summary: string;
  participants: string[];
  topics: string[];
  actionItems: Array<{ task: string; owner: string }>;
  urgency: 'low' | 'medium' | 'high';
  requiresResponse: boolean;
  attachmentCount: number;
  attachmentTypes: string[];
  attachmentMentions: string[];
}

@Injectable()
export class ThreadInsightRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Gets existing insight with action items for incremental updates.
   */
  async findWithActionItems(threadId: string) {
    return this.prisma.threadInsight.findUnique({
      where: { threadId },
      include: {
        actionItems: true,
      },
    });
  }

  /**
   * Upserts thread insights and replaces action items.
   * This is a complex operation that requires deleting old action items
   * and creating new ones, so it's extracted to the repository.
   */
  async upsertWithActionItems(
    threadId: string,
    insightData: InsightData,
  ): Promise<ThreadInsight> {
    // Upsert the insight
    const threadInsight = await this.prisma.threadInsight.upsert({
      where: { threadId },
      update: {
        summary: insightData.summary,
        participants: insightData.participants,
        topics: insightData.topics,
        urgency: insightData.urgency as Urgency,
        requiresResponse: insightData.requiresResponse,
        attachmentCount: insightData.attachmentCount,
        attachmentTypes: insightData.attachmentTypes,
        attachmentMentions: insightData.attachmentMentions,
      },
      create: {
        threadId,
        summary: insightData.summary,
        participants: insightData.participants,
        topics: insightData.topics,
        urgency: insightData.urgency as Urgency,
        requiresResponse: insightData.requiresResponse,
        attachmentCount: insightData.attachmentCount,
        attachmentTypes: insightData.attachmentTypes,
        attachmentMentions: insightData.attachmentMentions,
      },
    });

    // Delete existing action items and create new ones
    await this.prisma.actionItem.deleteMany({
      where: { threadInsightId: threadInsight.id },
    });

    if (insightData.actionItems && insightData.actionItems.length > 0) {
      await this.prisma.actionItem.createMany({
        data: insightData.actionItems.map((item) => ({
          threadInsightId: threadInsight.id,
          task: item.task,
          owner: item.owner,
        })),
      });
    }

    return threadInsight;
  }
}
