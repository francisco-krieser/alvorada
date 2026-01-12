import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClerkClient, verifyToken } from '@clerk/backend';

@Injectable()
export class AuthService {
  private clerk: ReturnType<typeof createClerkClient>;

  constructor(private configService: ConfigService) {
    const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
    if (!secretKey) {
      throw new Error('CLERK_SECRET_KEY is required');
    }
    this.clerk = createClerkClient({ secretKey });
  }

  async verifyToken(token: string): Promise<{ userId: string }> {
    try {
      // Verify the JWT token from Clerk
      const jwt = await verifyToken(token, {
        secretKey: this.configService.get<string>('CLERK_SECRET_KEY')!,
      });
      return { userId: jwt.sub };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  async getMicrosoftAccessToken(userId: string): Promise<string> {
    try {
      const oauthAccessTokenResponse = await this.clerk.users.getUserOauthAccessToken(
        userId,
        'microsoft',
      );
      
      if (!oauthAccessTokenResponse.data || oauthAccessTokenResponse.data.length === 0) {
        throw new Error('Microsoft OAuth token not found');
      }

      return oauthAccessTokenResponse.data[0].token;
    } catch (error) {
      throw new UnauthorizedException(
        'Microsoft account not connected. Please connect your Microsoft account in your profile settings.',
      );
    }
  }
}
