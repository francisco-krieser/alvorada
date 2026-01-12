import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { EmailSyncProcessor } from './email-sync.processor';
import { EmailSyncQueue } from './email-sync.queue';
import { EmailSyncScheduler } from './email-sync.scheduler';
import { EmailService } from './email.service';
import { GraphService } from '../graph/graph.service';
import { ThreadsRepositoriesModule } from '../threads/repositories/threads-repositories.module';
import { UsersRepositoriesModule } from '../users/repositories/users-repositories.module';
import { EmailRepositoriesModule } from './repositories/email-repositories.module';
import { ThreadsModule } from '../threads/threads.module';
import { AuthModule } from '../auth/auth.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule,
    BullModule.registerQueue({
      name: 'email-sync',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000, // Start with 2 seconds, then 4s, 8s, etc.
        },
        removeOnComplete: {
          age: 24 * 3600, // Keep completed jobs for 24 hours
          count: 100, // Keep last 100 completed jobs
        },
        removeOnFail: {
          age: 7 * 24 * 3600, // Keep failed jobs for 7 days
        },
      },
    }),
    ThreadsRepositoriesModule,
    UsersRepositoriesModule,
    EmailRepositoriesModule,
    ThreadsModule,
    AuthModule,
  ],
  providers: [EmailSyncProcessor, EmailSyncQueue, EmailSyncScheduler, EmailService, GraphService],
  exports: [EmailSyncQueue, EmailService],
})
export class EmailSyncModule {}
