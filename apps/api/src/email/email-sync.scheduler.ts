import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EmailSyncQueue } from './email-sync.queue';
import { UserRepository } from '../users/repositories/user.repository';

/**
 * Scheduler service that automatically enqueues email sync jobs for all users
 * on a recurring schedule. The schedule is configurable via EMAIL_SYNC_CRON
 * environment variable (defaults to every 5 minutes).
 */
@Injectable()
export class EmailSyncScheduler {
  private readonly logger = new Logger(EmailSyncScheduler.name);

  constructor(
    private readonly emailSyncQueue: EmailSyncQueue,
    private readonly userRepository: UserRepository,
  ) {}

  /**
   * Scheduled job that runs periodically to sync emails for all users.
   * The cron expression can be configured via EMAIL_SYNC_CRON environment variable.
   * Default: every 5 minutes
   */
  @Cron(process.env.EMAIL_SYNC_CRON || CronExpression.EVERY_5_MINUTES)
  async handleScheduledSync() {
    this.logger.log('Starting scheduled email sync for all users');

    try {
      const users = await this.userRepository.findAll();
      this.logger.log(`Found ${users.length} users to sync`);

      const syncPromises = users.map(async (user) => {
        try {
          const jobId = await this.emailSyncQueue.enqueueSync(user.clerkUserId);
          this.logger.debug(`Enqueued sync job ${jobId} for user ${user.clerkUserId}`);
          return { userId: user.clerkUserId, jobId, success: true };
        } catch (error) {
          this.logger.error(
            `Failed to enqueue sync job for user ${user.clerkUserId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
          return { userId: user.clerkUserId, success: false, error };
        }
      });

      const results = await Promise.allSettled(syncPromises);
      const successful = results.filter((r) => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.length - successful;

      this.logger.log(
        `Scheduled sync completed: ${successful} successful, ${failed} failed out of ${users.length} users`,
      );
    } catch (error) {
      this.logger.error(
        `Error during scheduled email sync: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
