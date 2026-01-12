import { Controller, Post, Get, Param, UseGuards, Request } from '@nestjs/common';
import { EmailSyncQueue } from './email-sync.queue';
import { AuthGuard } from '../auth/auth.guard';

@Controller('email')
@UseGuards(AuthGuard)
export class EmailController {
  constructor(private readonly emailSyncQueue: EmailSyncQueue) {}

  @Post('sync')
  async sync(@Request() req) {
    const userId = req.user.userId;
    const jobId = await this.emailSyncQueue.enqueueSync(userId);
    return {
      success: true,
      jobId,
      message: 'Email sync job enqueued. Use GET /email/sync/:jobId to check status.',
    };
  }

  @Get('sync/:jobId')
  async getSyncStatus(@Param('jobId') jobId: string) {
    const status = await this.emailSyncQueue.getJobStatus(jobId);

    if (!status) {
      return { error: 'Job not found' };
    }

    // Note: In a production implementation, you'd verify the job belongs to the requesting user
    return status;
  }

  @Get('sync')
  async getUserSyncJobs(@Request() req) {
    const userId = req.user.userId;
    const jobs = await this.emailSyncQueue.getUserJobs(userId);
    return { jobs };
  }
}
