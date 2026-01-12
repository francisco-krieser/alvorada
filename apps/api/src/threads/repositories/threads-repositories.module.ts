import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ThreadRepository } from './thread.repository';
import { MessageRepository } from './message.repository';
import { AttachmentRepository } from './attachment.repository';
import { ThreadInsightRepository } from './thread-insight.repository';

@Module({
  imports: [PrismaModule],
  providers: [
    ThreadRepository,
    MessageRepository,
    AttachmentRepository,
    ThreadInsightRepository,
  ],
  exports: [
    ThreadRepository,
    MessageRepository,
    AttachmentRepository,
    ThreadInsightRepository,
  ],
})
export class ThreadsRepositoriesModule {}
