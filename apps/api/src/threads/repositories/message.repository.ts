import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Message } from '@prisma/client';

@Injectable()
export class MessageRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Upserts a message by threadId and graphMessageId.
   * This handles both new messages and updates to existing ones.
   */
  async upsertByGraphMessageId(
    threadId: string,
    graphMessageId: string,
    data: {
      from: string;
      to: string[];
      cc: string[];
      subject: string;
      sentAt: Date;
      bodyText: string;
    },
  ): Promise<Message> {
    return this.prisma.message.upsert({
      where: {
        threadId_graphMessageId: {
          threadId,
          graphMessageId,
        },
      },
      update: {
        from: data.from,
        to: data.to,
        cc: data.cc,
        subject: data.subject,
        sentAt: data.sentAt,
        bodyText: data.bodyText,
      },
      create: {
        threadId,
        graphMessageId,
        ...data,
      },
    });
  }

  /**
   * Finds messages by their Graph API message IDs.
   * Used when handling deleted messages from delta queries.
   */
  async findByGraphMessageIds(
    graphMessageIds: string[],
    userId: string,
  ): Promise<Array<{ id: string; threadId: string }>> {
    return this.prisma.message.findMany({
      where: {
        graphMessageId: { in: graphMessageIds },
        thread: { userId },
      },
      select: {
        id: true,
        threadId: true,
      },
    });
  }

  /**
   * Counts messages in a thread (used to determine if thread should be deleted).
   */
  async countByThreadId(threadId: string): Promise<number> {
    return this.prisma.message.count({
      where: { threadId },
    });
  }

  /**
   * Deletes messages by their IDs.
   */
  async deleteMany(messageIds: string[]): Promise<void> {
    await this.prisma.message.deleteMany({
      where: { id: { in: messageIds } },
    });
  }
}
