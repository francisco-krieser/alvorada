import { Module } from '@nestjs/common';
import { EmailController } from './email.controller';
import { EmailSyncModule } from './email-sync.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [EmailSyncModule, AuthModule],
  controllers: [EmailController],
})
export class EmailModule {}
