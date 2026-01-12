import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SyncState } from '@prisma/client';

@Injectable()
export class SyncStateRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Gets or creates sync state for a user.
   * Used for managing delta token and last sync timestamp.
   */
  async getOrCreate(userId: string): Promise<SyncState> {
    let syncState = await this.prisma.syncState.findUnique({
      where: { userId },
    });

    if (!syncState) {
      syncState = await this.prisma.syncState.create({
        data: { userId },
      });
    }

    return syncState;
  }

  /**
   * Updates the delta token and last sync timestamp.
   */
  async updateDeltaToken(
    userId: string,
    deltaToken: string | null,
    lastSyncAt: Date,
  ): Promise<SyncState> {
    return this.prisma.syncState.update({
      where: { userId },
      data: {
        deltaToken,
        lastSyncAt,
      },
    });
  }

  /**
   * Resets the delta token (used when token expires).
   */
  async resetDeltaToken(userId: string): Promise<SyncState> {
    return this.prisma.syncState.update({
      where: { userId },
      data: { deltaToken: null },
    });
  }
}
