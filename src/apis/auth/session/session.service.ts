import { Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { JwtPayload } from '../strategies/jwt.strategy';
import { RedisKey } from '@/common/enums/redis-key.enum';

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);
  private readonly expiresInRefresh: string;
  private readonly adminExpiresInRefresh: string;
  private readonly refreshSecret: string;
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,

    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {
    this.expiresInRefresh = this.configService.get<string>(
      'JWT_REFRESH_EXPIRE',
      '604800000',
    );
    this.adminExpiresInRefresh = this.configService.get<string>(
      'JWT_ADMIN_REFRESH_EXPIRE',
      '604800000',
    );
    this.refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
      'defaultRefreshSecret',
    );
  }

  getKeySession(sub: string, sessionId: string) {
    return `${RedisKey.AUTH_SESSION}:${sub}:${sessionId}`;
  }

  // getKeyRefresh(sub: string, sessionId: string) {
  //    return `${RedisKey.AUTH_REFRESH}:${sub}:${sessionId}`;
  // }

  getKeyUserSessions(sub: string) {
    return `${RedisKey.AUTH_SESSIONS_USER}:${sub}`;
  }

  createAccessToken(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }

  async verifyJwtToken(token: string, secret: string) {
    return this.jwtService.verifyAsync(token, { secret });
  }

  createRefreshToken(payload: JwtPayload, isAdmin = false) {
    const refreshTokenRaw = this.jwtService.sign(payload, {
      expiresIn: isAdmin
        ? Number(this.adminExpiresInRefresh)
        : Number(this.expiresInRefresh),

      secret: this.refreshSecret,
    });
    return refreshTokenRaw;
  }

  async storeSessionTokenInCache(
    sessionId: string,
    refreshToken: string,
    payload: JwtPayload,
    isAdmin = false,
  ) {
    const keySession = this.getKeySession(payload.sub, sessionId);
    const keyUserSessions = this.getKeyUserSessions(payload.sub);
    const dataCache = {
      refreshToken,
      payload,
    };
    await this.cacheManager.set(
      keySession,
      dataCache,
      isAdmin
        ? Number(this.adminExpiresInRefresh)
        : Number(this.expiresInRefresh),
    );
    const existing =
      (await this.cacheManager.get<string>(keyUserSessions)) || '[]';
    const arr: string[] = JSON.parse(existing);
    if (!arr.includes(sessionId)) {
      arr.push(sessionId);
      await this.cacheManager.set(
        keyUserSessions,
        JSON.stringify(arr),
        parseInt(isAdmin ? this.adminExpiresInRefresh : this.expiresInRefresh) *
          2,
      );
    }
  }
  async deleteSession(sub: string, sid: string) {
    const key = this.getKeySession(sub, sid);
    await this.cacheManager.del(key);
  }

  async revokeAllForUser(userId: string) {
    const userSessionsKey = this.getKeyUserSessions(userId);
    const existing =
      (await this.cacheManager.get<string>(userSessionsKey)) || '[]';
    const arr: string[] = JSON.parse(existing);
    for (const sid of arr) {
      const key = this.getKeySession(userId, sid);
      await this.cacheManager.del(key);
    }
    await this.cacheManager.del(userSessionsKey);
    this.logger.warn(`Revoked all sessions for user ${userId}`);
  }

  //   async invalidateUserCache(userId: string): Promise<void> {
  //     const cacheKey = this.getKeyUserAccess(userId);
  //     const result = await this.cacheManager.del(cacheKey);
  //     this.logger.log(`Invalidated cache for user ${userId}. Result: ${result}`);
  //   }
}
