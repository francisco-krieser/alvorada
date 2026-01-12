import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';

export interface EmailSyncJobData {
  userId: string;
}

@Injectable()
export class EmailSyncQueue {
  private readonly logger = new Logger(EmailSyncQueue.name);

  constructor(
    @InjectQueue('email-sync') private readonly emailSyncQueue: Queue,
  ) {}

  /**
   * Enqueues an email sync job for a user.
   * @param userId The Clerk user ID
   * @returns The job ID
   */
  async enqueueSync(userId: string): Promise<string> {
    const job = await this.emailSyncQueue.add('sync', { userId });
    this.logger.log(`Enqueued email sync job ${job.id} for user ${userId}`);
    return job.id!;
  }

  /**
   * Gets the status of a sync job.
   * @param jobId The job ID
   * @returns Job status and result if completed
   */
  async getJobStatus(jobId: string) {
    const job = await this.emailSyncQueue.getJob(jobId);
    if (!job) {
      return null;
    }

    const state = await job.getState();
    const progress = job.progress;
    const result = state === 'completed' ? await job.returnvalue : null;
    const failedReason = state === 'failed' ? job.failedReason : null;

    return {
      id: job.id,
      state,
      progress,
      result,
      failedReason,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
    };
  }

  /**
   * Gets all jobs for a specific user.
   * @param userId The Clerk user ID
   * @returns Array of job statuses
   */
  async getUserJobs(userId: string) {
    const jobs = await this.emailSyncQueue.getJobs(['waiting', 'active', 'completed', 'failed']);
    const userJobs = jobs.filter(
      (job) => job.data?.userId === userId,
    );

    return Promise.all(
      userJobs.map(async (job) => {
        const state = await job.getState();
        return {
          id: job.id,
          state,
          progress: job.progress,
          attemptsMade: job.attemptsMade,
          timestamp: job.timestamp,
        };
      }),
    );
  }
}
