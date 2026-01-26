import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { APP_ERRORS } from '@/common/constants/error-code.constant';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string): Promise<any> {
    const checkEmailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!checkEmailFormat.test(email)) {
      throw new UnauthorizedException({
        code: APP_ERRORS.AUTH.AUTH_WRONG_CREDENTIALS.code,
        message: APP_ERRORS.AUTH.AUTH_WRONG_CREDENTIALS.description,
      });
    }

    const user = await this.authService.validateAccount(email, password);
    if (!user) {
      throw new UnauthorizedException({
        code: APP_ERRORS.AUTH.AUTH_WRONG_CREDENTIALS.code,
        message: APP_ERRORS.AUTH.AUTH_WRONG_CREDENTIALS.description,
      });
    }
    return user;
  }
}
