import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { ThreadsService } from './threads.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('threads')
@UseGuards(AuthGuard)
export class ThreadsController {
  constructor(private readonly threadsService: ThreadsService) {}

  @Get()
  async list(@Request() req) {
    const userId = req.user.userId;
    return this.threadsService.listThreads(userId);
  }

  @Get(':id')
  async getById(@Param('id') id: string, @Request() req) {
    const userId = req.user.userId;
    return this.threadsService.getThreadDetail(userId, id);
  }
}
