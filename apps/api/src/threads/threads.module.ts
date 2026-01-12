import { Module } from '@nestjs/common';
import { ThreadsController } from './threads.controller';
import { ThreadsService } from './threads.service';
import { ThreadsRepositoriesModule } from './repositories/threads-repositories.module';
import { UsersRepositoriesModule } from '../users/repositories/users-repositories.module';
import { InsightsModule } from '../insights/insights.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    ThreadsRepositoriesModule,
    UsersRepositoriesModule,
    InsightsModule,
    AuthModule,
  ],
  controllers: [ThreadsController],
  providers: [ThreadsService],
  exports: [ThreadsService], // Export so EmailService can use it
})
export class ThreadsModule {}
