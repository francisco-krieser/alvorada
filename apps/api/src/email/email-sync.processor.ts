import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EmailService } from './email.service';

export interface EmailSyncJobData {
  userId: string;
}

@Processor('email-sync')
export class EmailSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailSyncProcessor.name);

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<EmailSyncJobData>): Promise<any> {
    const { userId } = job.data;

    this.logger.log(`Processing email sync job ${job.id} for user ${userId}`);

    try {
      const result = await this.emailService.syncEmails(userId);
      this.logger.log(
        `Email sync job ${job.id} completed: ${result.threadsSynced} threads synced`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Email sync job ${job.id} failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error; // Re-throw to trigger retry mechanism
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.log(`Email sync job ${job.id} completed successfully`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(
      `Email sync job ${job.id} failed after ${job.attemptsMade} attempts: ${error.message}`,
    );
  }
}
