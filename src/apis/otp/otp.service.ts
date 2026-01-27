import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Cache } from 'cache-manager';
import { randomBytes } from 'crypto';
import { APP_ERRORS } from 'src/common/constants/error-code.constant';
import { RedisTtl } from '@/common/constants/redis.constant';
import { RedisKey } from '@/common/enums/redis-key.enum';
import { MAILER_SERVICE } from '@/common/constants/service-token.constant';
import { SESService } from '@/core/mailer/ses.service';

@Injectable()
export class OtpService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly sesService: SESService,
  ) {}
  generateOTP(length: number = 6) {
    const digits = '0123456789';
    let otp = '';
    while (otp.length < length) {
      const randomNumber = randomBytes(1).readUInt8();
      const digit = digits[randomNumber % digits.length];
      if (otp.length === 0 || otp[otp.length - 1] !== digit) {
        otp += digit;
      }
    }

    return otp;
  }

  async sendOTP(
    email: string,
    service: string,
    data?: any,
    isResend: boolean = false,
  ) {
    try {
      const ttl = RedisTtl.FIVE_MIN;
      const ttlLastRequest = RedisTtl.ONE_MIN;
      const currentTime = Math.floor(Date.now() / 1000);
      const referenceKey = `${RedisKey.OTP_REFERENCE}:${service}:${email}`;

      const oldRequestId = await this.cacheManager.get<string>(referenceKey);

      if (isResend) {
        const lastRequest = await this.cacheManager.get<number>(
          `${RedisKey.OTP_LAST_REQUEST}:${service}:${email}`,
        );
        if (lastRequest) {
          throw new HttpException(
            {
              message: 'Too many requests. Please try again later.',
              code: APP_ERRORS.SYSTEM.SYS_RATE_LIMIT.code,
              details: `You can request an OTP in ${
                ttlLastRequest / 1000 - (currentTime - lastRequest)
              } seconds`,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
      }
      if (oldRequestId) {
        await this.cacheManager.del(
          `${RedisKey.OTP_CODE}:${service}:${email}-${oldRequestId}`,
        );
      }
      const otp = this.generateOTP();
      const requestId = Math.random().toString(36).slice(2);

      const dataCache = {
        otp,
        data,
      };
      await Promise.all([
        this.cacheManager.set(
          `${RedisKey.OTP_CODE}:${service}:${email}-${requestId}`,
          dataCache,
          ttl,
        ),
        this.cacheManager.set(
          `${RedisKey.OTP_LAST_REQUEST}:${service}:${email}`,
          currentTime,
          RedisTtl.ONE_MIN,
        ),
        this.cacheManager.set(referenceKey, requestId, ttl),
      ]);

      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      this.sesService.sendLoginConfirmEmail(email, otp);
      return {
        message: 'OTP has been sent to your email.',
        expireAt: Date.now() + ttl,
        requestId,
      };
    } catch (error) {
      throw error;
    }
  }

  async verifyOTP(
    email: string,
    service: string,
    requestId: string,
    otp: string,
  ) {
    try {
      const dataCache = await this.cacheManager.get<{
        otp: string;
        data: any;
      }>(`${RedisKey.OTP_CODE}:${service}:${email}-${requestId}`);
      if (dataCache?.otp === otp) {
        return { requestId, data: dataCache.data };
      }
      throw new BadRequestException({
        code: APP_ERRORS.AUTH.AUTH_OTP_INVALID.code,
        message: 'Invalid or expired OTP',
      });
    } catch (error) {
      throw error;
    }
  }

  async delOtp(service: string, email: string, requestId: string) {
    try {
      return await this.cacheManager.del(
        `${RedisKey.OTP_CODE}:${service}:${email}-${requestId}`,
      );
    } catch (error) {
      throw error;
    }
  }
  async delOtpLastRequest(service: string, email: string) {
    try {
      return await this.cacheManager.del(
        `${RedisKey.OTP_LAST_REQUEST}:${service}:${email}`,
      );
    } catch (error) {
      throw error;
    }
  }

  async delOtpReference(service: string, email: string) {
    try {
      return await this.cacheManager.del(
        `${RedisKey.OTP_REFERENCE}:${service}:${email}`,
      );
    } catch (error) {
      throw error;
    }
  }
}
