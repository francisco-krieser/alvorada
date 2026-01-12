import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Attachment } from '@prisma/client';

@Injectable()
export class AttachmentRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Upserts an attachment by messageId and graphAttachmentId.
   * Only stores metadata (filename, type, size), not content.
   */
  async upsertByGraphAttachmentId(
    messageId: string,
    graphAttachmentId: string,
    data: {
      filename: string;
      mimeType: string;
      size: number;
    },
  ): Promise<Attachment> {
    return this.prisma.attachment.upsert({
      where: {
        messageId_graphAttachmentId: {
          messageId,
          graphAttachmentId,
        },
      },
      update: {
        filename: data.filename,
        mimeType: data.mimeType,
        size: data.size,
      },
      create: {
        messageId,
        graphAttachmentId,
        ...data,
      },
    });
  }
}
