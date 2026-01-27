import { HttpService } from '@nestjs/axios';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { APP_ERRORS } from 'src/common/constants/error-code.constant';

@Injectable()
export class GoogleAuthService {
  private readonly googleClient: OAuth2Client;
  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.googleClient = new OAuth2Client(
      this.configService.get<string>('GOOGLE_CLIENT_ID'),
    );
  }

  async verifyToken(token: string): Promise<{
    email: string;
    firstName: string;
    lastName: string;
    picture: string;
    email_verified: boolean;
  }> {
    try {
      const dataGoogle = await this.httpService.axiosRef.get(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const { data: payload } = dataGoogle;
      if (!payload) {
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_GOOGLE_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_GOOGLE_TOKEN.description,
        });
      }
      const data = {
        email: payload.email || '',
        firstName: payload.given_name || '',
        lastName: payload.family_name || '',
        picture: payload.picture || '',
        email_verified: payload.email_verified || false,
      };
      return data;
    } catch (error) {
      throw error;
    }
  }
}
