import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Thread, Prisma } from '@prisma/client';

type ThreadWithMessagesAndInsights = Prisma.ThreadGetPayload<{
  include: {
    messages: {
      include: {
        attachments: true;
      };
    };
    insights: {
      include: {
        actionItems: true;
      };
    };
  };
}>;

type ThreadWithMessages = Prisma.ThreadGetPayload<{
  include: {
    messages: {
      include: {
        attachments: true;
      };
    };
    insights: true;
  };
}>;

@Injectable()
export class ThreadRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Upserts a thread by userId and conversationId.
   * Updates subject and lastMessageAt if thread exists.
   */
  async upsertByConversationId(
    userId: string,
    conversationId: string,
    subject: string,
    lastMessageAt: Date,
  ): Promise<Thread> {
    return this.prisma.thread.upsert({
      where: {
        userId_conversationId: {
          userId,
          conversationId,
        },
      },
      update: {
        subject,
        lastMessageAt,
      },
      create: {
        userId,
        conversationId,
        subject,
        lastMessageAt,
      },
    });
  }

  /**
   * Finds a thread by ID with all related data for detail view.
   */
  async findByIdWithDetails(threadId: string): Promise<ThreadWithMessagesAndInsights | null> {
    return this.prisma.thread.findUnique({
      where: { id: threadId },
      include: {
        messages: {
          include: {
            attachments: true,
          },
          orderBy: { sentAt: 'asc' },
        },
        insights: {
          include: {
            actionItems: true,
          },
        },
      },
    });
  }

  /**
   * Finds a thread by ID and userId (for authorization check).
   */
  async findByIdAndUserId(
    threadId: string,
    userId: string,
  ): Promise<ThreadWithMessagesAndInsights | null> {
    return this.prisma.thread.findFirst({
      where: {
        id: threadId,
        userId,
      },
      include: {
        messages: {
          include: {
            attachments: true,
          },
          orderBy: { sentAt: 'asc' },
        },
        insights: {
          include: {
            actionItems: true,
          },
        },
      },
    });
  }

  /**
   * Finds all threads for a user with messages and insights.
   */
  async findAllByUserId(userId: string): Promise<ThreadWithMessages[]> {
    return this.prisma.thread.findMany({
      where: { userId },
      include: {
        messages: {
          include: {
            attachments: true,
          },
        },
        insights: true,
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  /**
   * Gets all messages for a thread (used for insights generation).
   */
  async getThreadMessages(threadId: string) {
    return this.prisma.message.findMany({
      where: { threadId },
      include: { attachments: true },
      orderBy: { sentAt: 'asc' },
    });
  }

  /**
   * Updates thread fields.
   */
  async update(
    threadId: string,
    data: { subject?: string; lastMessageAt?: Date },
  ): Promise<Thread> {
    return this.prisma.thread.update({
      where: { id: threadId },
      data,
    });
  }

  /**
   * Deletes a thread (cascades to messages, attachments, insights).
   */
  async delete(threadId: string): Promise<void> {
    await this.prisma.thread.delete({
      where: { id: threadId },
    });
  }
}
