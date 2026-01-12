import { Injectable, Logger } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { GraphService } from '../graph/graph.service';
import { ThreadsService } from '../threads/threads.service';
import { UserRepository } from '../users/repositories/user.repository';
import { SyncStateRepository } from './repositories/sync-state.repository';
import { ThreadRepository } from '../threads/repositories/thread.repository';
import { MessageRepository } from '../threads/repositories/message.repository';
import { AttachmentRepository } from '../threads/repositories/attachment.repository';
import { Message } from '@microsoft/microsoft-graph-types';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private userRepository: UserRepository,
    private syncStateRepository: SyncStateRepository,
    private threadRepository: ThreadRepository,
    private messageRepository: MessageRepository,
    private attachmentRepository: AttachmentRepository,
    private threadsService: ThreadsService,
    private authService: AuthService,
    private graphService: GraphService,
  ) {}

  async syncEmails(userId: string) {
    try {
      // Get or create user
      const user = await this.userRepository.findByClerkIdOrCreate(userId);

      // Get or create sync state
      const syncState = await this.syncStateRepository.getOrCreate(user.id);

      // Get Microsoft access token
      const accessToken = await this.authService.getMicrosoftAccessToken(userId);

      // Fetch messages using delta query
      let deltaResponse;
      try {
        deltaResponse = await this.graphService.fetchMessagesDelta(
          accessToken,
          syncState.deltaToken,
        );
      } catch (error: any) {
        // If delta token expired (410), reset and do full sync
        if (error?.status === 410 || error?.statusCode === 410) {
          this.logger.warn('Delta token expired, performing full sync');
          // Reset delta token and try again
          await this.syncStateRepository.resetDeltaToken(user.id);
          deltaResponse = await this.graphService.fetchMessagesDelta(
            accessToken,
            null,
          );
        } else {
          throw error;
        }
      }

      const { messages, deletedMessageIds, deltaLink } = deltaResponse;

      this.logger.log(
        `Fetched ${messages.length} messages (${deletedMessageIds.length} deleted) from Graph API using ${syncState.deltaToken ? 'incremental' : 'initial'} sync`,
      );

      // Handle deleted messages and get affected thread IDs that still exist
      const affectedThreadIds = new Set<string>();
      if (deletedMessageIds.length > 0) {
        const remainingThreadIds =
          await this.handleDeletedMessages(user.id, deletedMessageIds);
        remainingThreadIds.forEach((id) => affectedThreadIds.add(id));
      }

      // Group new/updated messages by conversationId
      const conversationMap = new Map<string, Message[]>();
      for (const msg of messages) {
        const convId = msg.conversationId;
        if (!conversationMap.has(convId)) {
          conversationMap.set(convId, []);
        }
        conversationMap.get(convId)!.push(msg);
      }

      const syncedThreadIds = new Set<string>();

      // Process each conversation with new/updated messages
      for (const [conversationId, convMessages] of conversationMap.entries()) {
        try {
          const thread = await this.syncThread(
            user.id,
            conversationId,
            convMessages,
            accessToken,
          );
          syncedThreadIds.add(thread.id);
          // Remove from affected threads since we already synced it
          affectedThreadIds.delete(thread.id);
        } catch (error) {
          this.logger.error(
            `Error syncing thread ${conversationId}:`,
            error,
          );
        }
      }

      // Update thread metadata and regenerate insights for threads that had deletions but weren't already synced
      for (const threadId of affectedThreadIds) {
        try {
          await this.threadsService.updateThreadAfterDeletions(threadId);
          syncedThreadIds.add(threadId);
          this.logger.log(
            `Updated thread ${threadId} and regenerated insights after message deletions`,
          );
        } catch (error) {
          this.logger.error(
            `Error updating thread ${threadId} after deletions:`,
            error,
          );
        }
      }

      // Update sync state with delta token and last sync time
      await this.syncStateRepository.updateDeltaToken(
        user.id,
        deltaLink || syncState.deltaToken,
        new Date(),
      );
      this.logger.log('Updated sync state with delta token and last sync time');

      return {
        success: true,
        threadsSynced: syncedThreadIds.size,
        threadIds: Array.from(syncedThreadIds),
        messagesProcessed: messages.length,
        messagesDeleted: deletedMessageIds.length,
        isIncremental: !!syncState.deltaToken,
      };
    } catch (error) {
      this.logger.error('Error syncing emails:', error);
      throw error;
    }
  }

  /**
   * Handles deleted messages from delta query.
   * Deletes messages and their related data (attachments, insights) from the database.
   * @returns Array of thread IDs that still exist after deletions (threads that need insights regeneration)
   */
  private async handleDeletedMessages(
    userId: string,
    deletedMessageIds: string[],
  ): Promise<string[]> {
    try {
      // Find messages by graphMessageId
      const messages = await this.messageRepository.findByGraphMessageIds(
        deletedMessageIds,
        userId,
      );

      if (messages.length === 0) {
        return [];
      }

      const messageIds = messages.map((m) => m.id);
      const threadIds = [...new Set(messages.map((m) => m.threadId))];

      // Delete messages (cascades to attachments)
      await this.messageRepository.deleteMany(messageIds);

      const remainingThreadIds: string[] = [];

      // Check if threads have any remaining messages
      for (const threadId of threadIds) {
        const remainingMessages =
          await this.messageRepository.countByThreadId(threadId);

        // If no messages left, delete the thread (cascades to insights)
        if (remainingMessages === 0) {
          await this.threadRepository.delete(threadId);
          this.logger.log(`Deleted thread ${threadId} (no messages remaining)`);
        } else {
          // Thread still exists and needs insights regeneration
          remainingThreadIds.push(threadId);
        }
      }

      this.logger.log(
        `Handled ${deletedMessageIds.length} deleted messages (${messages.length} found in DB). ${remainingThreadIds.length} threads still exist and need insights regeneration.`,
      );

      return remainingThreadIds;
    } catch (error) {
      this.logger.error('Error handling deleted messages:', error);
      // Don't throw - deletion handling failure shouldn't break the sync
      return [];
    }
  }

  private async syncThread(
    userId: string,
    conversationId: string,
    messages: any[],
    accessToken: string,
  ) {
    // Sort messages by received date
    messages.sort(
      (a, b) =>
        new Date(a.receivedDateTime).getTime() -
        new Date(b.receivedDateTime).getTime(),
    );

    const latestMessage = messages[messages.length - 1];
    const subject = latestMessage.subject || '(No Subject)';

    // Upsert thread
    const thread = await this.threadRepository.upsertByConversationId(
      userId,
      conversationId,
      subject,
      new Date(latestMessage.receivedDateTime),
    );

    // Sync messages
    for (const msg of messages) {
      await this.syncMessage(thread.id, msg, accessToken);
    }

    // Generate/update insights
    await this.threadsService.generateThreadInsights(thread.id);

    return thread;
  }

  private async syncMessage(
    threadId: string,
    graphMessage: any,
    accessToken: string,
  ) {
    const from = graphMessage.from.emailAddress.address;
    const to = graphMessage.toRecipients.map(
      (r: any) => r.emailAddress.address,
    );
    const cc = (graphMessage.ccRecipients || []).map(
      (r: any) => r.emailAddress.address,
    );
    const bodyText = this.graphService.extractPlainText(graphMessage.body);

    // Upsert message
    const message = await this.messageRepository.upsertByGraphMessageId(
      threadId,
      graphMessage.id,
      {
        from,
        to,
        cc,
        subject: graphMessage.subject || '(No Subject)',
        sentAt: new Date(graphMessage.receivedDateTime),
        bodyText,
      },
    );

    // Sync attachments if present
    if (graphMessage.hasAttachments) {
      const attachments = await this.graphService.fetchMessageAttachments(
        accessToken,
        graphMessage.id,
      );

      for (const att of attachments) {
        await this.attachmentRepository.upsertByGraphAttachmentId(
          message.id,
          att.id,
          {
            filename: att.name,
            mimeType: att.contentType,
            size: att.size,
          },
        );
      }
    }

    return message;
  }
}
