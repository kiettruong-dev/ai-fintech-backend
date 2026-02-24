import { compare } from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Cache } from 'cache-manager';
import { randomUUID } from 'crypto';
import { JwtPayload } from './strategies/jwt.strategy';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RequestForgotPasswordDto } from './dto/request-forgot-password.dto';
import { LoginGoogleDto } from './dto/login-google.dto';
import { SessionService } from './session/session.service';
import { GoogleAuthService } from './google-auth.service';
import { UserService } from '../user/user.service';
import { OtpService } from '../otp/otp.service';
import {
  AUTH_METHOD,
  CUSTOMER_STATUS,
  USER_STATUS,
} from '@/common/enums/user.enum';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { SecurityService } from '@/common/security/security.service';
import { APP_ERRORS } from '@/common/constants/error-code.constant';
import { ROLE } from '@/common/enums/role.enum';
import { PrismaService } from '@/prisma/prisma.service';
import { generateCode } from '@/utils/helpers';
import { RedisTtl, SERVICE_OTP } from '@/common/enums/redis-key.enum';
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly userService: UserService,
    private readonly configService: ConfigService,
    private readonly sessionService: SessionService,
    private readonly securityService: SecurityService,
    private readonly otpService: OtpService,
    private readonly googleAuthService: GoogleAuthService,
    private readonly prismaService: PrismaService,
  ) {}

  async validateAccount(
    email: string,
    password: string,
  ): Promise<UserDecoratorType | null> {
    const user = await this.userService.findUserByEmail(email);
    if (!user) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-enum-comparison
    if (user.status !== USER_STATUS.ACTIVE) {
      return null;
    }
    const isValidPassword = await compare(password, user.password);
    if (isValidPassword) {
      return {
        id: user.id,
        role: user.role.code,
        code: user.code,
        email: user.email,
        status: user.status,
      };
    }
    return null;
  }

  async login(user: UserDecoratorType) {
    const userSessions = await this.cacheManager.get<string>(
      this.sessionService.getKeyUserSessions(user.id.toString()),
    );
    if (userSessions) {
      const sessionIds: string[] = JSON.parse(userSessions);
      for (const sessionId of sessionIds) {
        const key = this.sessionService.getKeySession(
          user.id.toString(),
          sessionId,
        );
        const dataCache: any = await this.cacheManager.get(key);
        if (!dataCache) {
          continue;
        }
      }
    }
    const payload: JwtPayload = {
      sub: user.id,
      role: user?.role,
      code: user?.code,
      email: user?.email,
      status: user?.status,
    };
    const sessionId = 'SS' + randomUUID();
    const accessToken = this.sessionService.createAccessToken(payload);
    const refreshToken = this.sessionService.createRefreshToken(payload);

    await this.sessionService.storeSessionTokenInCache(
      sessionId,
      refreshToken,
      payload,
    );

    return {
      accessToken,
      refreshToken,
      role: user?.role,
      id: user?.id,
      sessionId,
    };
  }

  async refreshToken({ maskedRefreshToken, sessionId }: RefreshTokenDto) {
    try {
      if (!maskedRefreshToken || !sessionId) {
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.description,
        });
      }

      const refreshTokenFromClient =
        this.securityService.decryptToken(maskedRefreshToken);
      const decode: JwtPayload = await this.sessionService.verifyJwtToken(
        refreshTokenFromClient,
        this.configService.get<string>('JWT_REFRESH_SECRET'),
      );

      const key = this.sessionService.getKeySession(decode.sub, sessionId);
      const dataCache: any = await this.cacheManager.get(key);

      if (!dataCache) {
        await this.sessionService.deleteSession(decode.sub, sessionId);
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.description,
        });
      }

      if (refreshTokenFromClient !== dataCache.refreshToken) {
        await this.sessionService.deleteSession(decode.sub, sessionId);
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.description,
        });
      }
      const user = await this.userService.findUserByEmail(decode.email);
      if (!user || user.status !== USER_STATUS.ACTIVE.toString()) {
        await this.sessionService.deleteSession(decode.sub, sessionId);
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.description,
        });
      }

      const newPayload: JwtPayload = {
        sub: user.id,
        email: user.email,
        role: user.role.code,
        status: user.status,
        code: user.code,
      };
      const isAdmin = (user.role.code as ROLE) === ROLE.ADMIN;
      const newAccessToken = this.sessionService.createAccessToken(newPayload);
      const newRefreshToken = this.sessionService.createRefreshToken(
        newPayload,
        isAdmin,
      );
      await this.sessionService.storeSessionTokenInCache(
        sessionId,
        newRefreshToken,
        newPayload,
        isAdmin,
      );
      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        isAdmin: isAdmin,
      };
    } catch (error: any) {
      throw error;
    }
  }

  async logout(user: UserDecoratorType, sessionId: string): Promise<void> {
    try {
      const isAdminUser = (user.role as ROLE) === ROLE.ADMIN;

      await this.sessionService.deleteSession(user.id, sessionId);
      const userSessionsKey = this.sessionService.getKeyUserSessions(user.id);
      const sessionExisting =
        (await this.cacheManager.get<string>(userSessionsKey)) || '[]';
      const arrSession: string[] = JSON.parse(sessionExisting);
      const filtered = arrSession.filter((item) => item !== sessionId);
      if (filtered.length) {
        await this.cacheManager.set(
          userSessionsKey,
          JSON.stringify(filtered),
          parseInt(
            isAdminUser
              ? this.configService.get<string>(
                  'JWT_ADMIN_REFRESH_EXPIRE',
                  '604800000',
                )
              : this.configService.get<string>(
                  'JWT_REFRESH_EXPIRE',
                  '604800000',
                ),
          ) * 2,
        );
      } else {
        await this.cacheManager.del(userSessionsKey);
      }
    } catch (error) {
      throw error;
    }
  }

  async forgotPasswordRequest({ email }: RequestForgotPasswordDto) {
    try {
      const userData = await this.userService.findUserByEmail(email);
      if (!userData) {
        const ttl = RedisTtl.FIVE_MIN;
        const requestId = Math.random().toString(36).slice(2);
        return {
          message: 'OTP has been sent to your email.',
          expireAt: Date.now() + ttl,
          requestId,
        };
      }
      return await this.otpService.sendOTP(
        userData.email,
        SERVICE_OTP.RESET_PASSWORD,
        undefined,
        true,
      );
    } catch (error) {
      throw error;
    }
  }

  async resetPassword({
    email,
    requestId,
    otp,
    newPassword,
  }: ResetPasswordDto) {
    try {
      const user = await this.userService.findUserByEmail(email);
      if (!user)
        throw new BadRequestException({
          code: APP_ERRORS.AUTH.AUTH_OTP_INVALID.code,
          message: APP_ERRORS.AUTH.AUTH_OTP_INVALID.description,
        });
      const service = SERVICE_OTP.RESET_PASSWORD;
      await this.otpService.verifyOTP(email, service, requestId, otp);
      await this.userService.updatePassword(user.id.toString(), newPassword);
      await Promise.all([
        this.otpService.delOtp(service, email, requestId),
        this.otpService.delOtpLastRequest(service, email),
        this.otpService.delOtpReference(service, email),
        this.sessionService.revokeAllForUser(user.id.toString()),
      ]);
      return {
        message: 'Password has been reset successfully. Please log in again.',
      };
    } catch (error) {
      throw error;
    }
  }

  async loginGoogle({ token }: LoginGoogleDto) {
    try {
      const customerInfo = await this.googleAuthService.verifyToken(token);
      if (!customerInfo.email_verified) {
        throw new UnauthorizedException({
          code: APP_ERRORS.AUTH.AUTH_INVALID_GOOGLE_TOKEN.code,
          message: APP_ERRORS.AUTH.AUTH_INVALID_GOOGLE_TOKEN.description,
        });
      }

      let user = await this.userService.findUserByEmail(customerInfo.email);
      await this.prismaService.$transaction(async (prisma) => {
        if (!user) {
          const role = await prisma.role.findFirst({
            where: { code: ROLE.CUSTOMER },
          });
          const newUser = await prisma.user.create({
            data: {
              email: customerInfo.email,
              password: null,
              code: generateCode('USER'),
              status: USER_STATUS.ACTIVE,
              role: { connect: { id: role.id } },
              method: AUTH_METHOD.GOOGLE,
            },
          });
          await prisma.customer.create({
            data: {
              code: generateCode('CTM'),
              fullName: customerInfo.firstName + ' ' + customerInfo.lastName,
              userId: newUser.id,
              statusPurchase: CUSTOMER_STATUS.VERIFIED,
            },
          });
          user = { ...newUser, role: { code: ROLE.CUSTOMER } };
        }
      });
      return this.login({
        id: user.id,
        email: user.email,
        role: user.role.code,
        status: user.status,
        code: user.code,
      });
    } catch (error) {
      throw error;
    }
  }
  // async loginGoogle(
  //   loginGoogleDto: LoginGoogleDto,
  //   // req: Request,
  // ): Promise<AppResponse<LoginGoogleResponseDto>> {
  //   // const domain: string = getDomainFromHeaders(req.headers as any);

  //   try {
  //     const customerInfo = await this.httpService.axiosRef.get(
  //       'https://www.googleapis.com/oauth2/v3/userinfo',
  //       {
  //         headers: {
  //           Authorization: `Bearer ${loginGoogleDto.accessToken}`,
  //         },
  //       },
  //     );

  //     if (customerInfo.status !== 200) {
  //       throw new BadRequestException('Invalid access token');
  //     }

  //     this.logger.debug(customerInfo.data);

  //     // const customer = await this.databaseService.customer.upsert({
  //     //   where: {
  //     //     email: customerInfo.data.email,
  //     //   },
  //     //   update: {},
  //     //   create: {
  //     //     email: customerInfo.data.email,
  //     //     fullName:
  //     //       customerInfo.data.firstName + ' ' + customerInfo.data.lastName,
  //     //     country: '',
  //     //     sites: { set: domain ? [domain] : [] },
  //     //   },
  //     // });

  //     // const payload = {
  //     //   sub: customer.id,
  //     //   role: 'customer',
  //     //   fullName: customer.fullName,
  //     //   sites: domain ? [domain] : [],
  //     // };

  //     // try {
  //     //   await this.cacheManager.set(
  //     //     `${RedisKey.AUTH_LOGIN}:${customer.id}`,
  //     //     `${customer.id}`,
  //     //     Number(this.configService.get('JWT_REFRESH_EXPIRATION')),
  //     //   );
  //     // } catch (error) {
  //     //   throw error;
  //     // }

  //     return new AppResponse({
  //       data: {
  //         access_token: '',
  //         role: 'customer',
  //       },
  //       message: 'Login with Google successful',
  //       statusCode: HttpStatus.OK,
  //     });
  //   } catch (error: any) {
  //     this.logger.error(error);
  //     if (error.code === 'P2025') {
  //       throw new UnauthorizedException('Customer not found');
  //     }
  //     throw error;
  //   }
  // }

  maskRefreshToken(refreshTokenRaw: string) {
    try {
      const maskedRefreshToken =
        this.securityService.encryptToken(refreshTokenRaw);
      return {
        maskedRefreshToken,
      };
    } catch (error) {
      throw error;
    }
  }
}
