import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { User } from '@prisma/client';

@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Finds a user by Clerk user ID, or creates one if it doesn't exist.
   * This is a common pattern for OAuth-based user creation.
   */
  async findByClerkIdOrCreate(clerkUserId: string): Promise<User> {
    let user = await this.prisma.user.findUnique({
      where: { clerkUserId },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: { clerkUserId },
      });
    }

    return user;
  }

  /**
   * Finds a user by Clerk user ID.
   */
  async findByClerkId(clerkUserId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { clerkUserId },
    });
  }

  /**
   * Finds all users in the database.
   * Used for scheduled sync jobs that need to sync all users.
   */
  async findAll(): Promise<User[]> {
    return this.prisma.user.findMany();
  }
}
