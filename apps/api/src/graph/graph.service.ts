import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { Client } from '@microsoft/microsoft-graph-client';
import type { Message, Attachment } from '@microsoft/microsoft-graph-types';
import striptags from 'striptags';
import { decode } from 'he';

interface DeltaResponse {
  messages: Message[];
  deletedMessageIds: string[];
  deltaLink: string | null;
}

@Injectable()
export class GraphService {
  async fetchMessages(
    accessToken: string,
    limit: number,
  ): Promise<Message[]> {
    const client = this.createClient(accessToken);

    try {
      const response = await client
        .api('/me/messages')
        .top(limit)
        .orderby('receivedDateTime desc')
        .select(['id', 'conversationId', 'subject', 'from', 'toRecipients', 'ccRecipients', 'receivedDateTime', 'body', 'hasAttachments'])
        .get();

      return response.value || [];
    } catch (error) {
      console.error('Error fetching messages from Graph API:', error);
      throw new HttpException(
        `Failed to fetch messages: ${error instanceof Error ? error.message : 'Unknown error'}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Fetches messages using delta queries for incremental sync.
   * Note: Delta queries must be done on mail folders, not directly on messages.
   * @param accessToken Microsoft Graph API access token
   * @param deltaLink Optional delta link from previous sync. If not provided, performs initial sync.
   * @returns Object containing messages, deleted message IDs, and the new delta link
   */
  async fetchMessagesDelta(
    accessToken: string,
    deltaLink: string | null,
  ): Promise<DeltaResponse> {
    const client = this.createClient(accessToken);

    try {
      let apiCall;
      
      if (deltaLink) {
        // Use the stored delta link for incremental sync
        // The delta link is a full URL, so we use it directly
        apiCall = client.api(deltaLink);
      } else {
        // Initial sync - start delta query on inbox folder
        // Delta queries must be done on mail folders, not /me/messages
        apiCall = client
          .api('/me/mailFolders/inbox/messages/delta')
          .select(['id', 'conversationId', 'subject', 'from', 'toRecipients', 'ccRecipients', 'receivedDateTime', 'body', 'hasAttachments']);
      }

      const allMessages: Message[] = [];
      const deletedMessageIds: string[] = [];
      let nextLink: string | null = null;
      let finalDeltaLink: string | null = null;

      // Handle pagination - follow all nextLinks until we get a deltaLink
      do {
        const response = await apiCall.get();
        
        // Process the response
        const items = response.value || [];
        for (const item of items) {
          // Check if item is deleted
          if (item['@removed']) {
            deletedMessageIds.push(item.id);
          } else {
            // It's a regular message (new or updated)
            allMessages.push(item as Message);
          }
        }

        // Check for nextLink (pagination within same sync) or deltaLink (token for next sync)
        nextLink = response['@odata.nextLink'] || null;
        finalDeltaLink = response['@odata.deltaLink'] || finalDeltaLink;

        // If there's a nextLink, continue pagination
        if (nextLink) {
          apiCall = client.api(nextLink);
        }
      } while (nextLink);

      return {
        messages: allMessages,
        deletedMessageIds,
        deltaLink: finalDeltaLink,
      };
    } catch (error: any) {
      // Handle token expiration (410 Gone)
      if (error?.statusCode === 410 || error?.code === 'InvalidAuthenticationToken') {
        throw new HttpException(
          'Delta token expired. Full sync required.',
          HttpStatus.GONE,
        );
      }

      console.error('Error fetching messages delta from Graph API:', error);
      throw new HttpException(
        `Failed to fetch messages delta: ${error instanceof Error ? error.message : 'Unknown error'}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async fetchMessageAttachments(
    accessToken: string,
    messageId: string,
  ): Promise<Attachment[]> {
    const client = this.createClient(accessToken);

    try {
      const response = await client
        .api(`/me/messages/${messageId}/attachments`)
        .select(['id', 'name', 'contentType', 'size'])
        .get();
      return response.value || [];
    } catch (error) {
      console.error(`Error fetching attachments for message ${messageId}:`, error);
      return [];
    }
  }

  extractPlainText(body: Message['body'] | null | undefined): string {
    if (!body) {
      return '';
    }
    if (body.contentType === 'text') {
      return body.content || '';
    }
    // HTML content - strip tags and decode HTML entities
    const stripped = striptags(body.content || '');
    // Decode HTML entities like &nbsp;, &amp;, &lt;, etc. using he library
    return decode(stripped);
  }

  private createClient(accessToken: string): Client {
    // Initialize the Microsoft Graph client with the access token
    // Using the callback pattern as shown in the example
    return Client.init({
      authProvider: (done) => {
        done(null, accessToken);
      },
    });
  }
}
