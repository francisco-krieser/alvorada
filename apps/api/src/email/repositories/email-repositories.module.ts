import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { SyncStateRepository } from './sync-state.repository';

@Module({
  imports: [PrismaModule],
  providers: [SyncStateRepository],
  exports: [SyncStateRepository],
})
export class EmailRepositoriesModule {}
