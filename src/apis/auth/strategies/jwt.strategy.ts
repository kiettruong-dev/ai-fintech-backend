import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Request } from 'express';
import { Cache } from 'cache-manager';
import { RedisKey } from '@/common/enums/redis-key.enum';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { UserService } from '@/apis/user/user.service';
import { USER_STATUS } from '@/common/enums/user.enum';

export interface JwtPayload {
  sub: string;
  role: string;
  code: string;
  email: string;
  status: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    payload: JwtPayload,
  ): Promise<UserDecoratorType> {
    try {
      const sessionId = req.cookies?.ataift;
      const isExpire = await this.cacheManager.get(
        `${RedisKey.AUTH_SESSION}:${payload.sub}:${sessionId}`,
      );
      if (!isExpire) {
        throw new UnauthorizedException('Invalid token or Session expired');
      }
      const user = await this.userService.findUserByEmail(payload.email);
      if (!user || user.status !== USER_STATUS.ACTIVE.toString()) {
        throw new UnauthorizedException('Invalid token or Session expired');
      }
      return {
        id: payload.sub,
        code: payload.code,
        email: payload.email,
        role: payload.role,
        status: payload.status,
      };
    } catch (error) {
      throw error;
    }
  }
}
