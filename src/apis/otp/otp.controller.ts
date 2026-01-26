import { Body, Controller, Post } from '@nestjs/common';
import { OtpService } from './otp.service';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { UserService } from '../user/user.service';
import { Public } from '@/common/decorators/public.decorator';
import { RedisTtl, SERVICE_OTP } from '@/common/constants/redis.constant';

@Controller('otp')
export class OtpController {
  constructor(
    private readonly otpService: OtpService,
    private readonly userService: UserService,
  ) {}

  @Public()
  @Post('resend/register')
  reSendOTPRegister(@Body() { email }: ResendOtpDto) {
    const service = SERVICE_OTP.REGISTER;
    return this.otpService.sendOTP(email, service, undefined, true);
  }

  @Public()
  @Post('resend/login')
  reSendOTPLogin(@Body() { email }: ResendOtpDto) {
    const service = SERVICE_OTP.LOGIN;
    return this.otpService.sendOTP(email, service, undefined, true);
  }

  @Public()
  @Post('resend/forgot-password')
  async reSendOTPForgotPassword(@Body() { email }: ResendOtpDto) {
    const service = SERVICE_OTP.RESET_PASSWORD;
    const user = await this.userService.findUserByEmail(email);

    if (!user) {
      const ttl = RedisTtl.FIVE_MIN;
      const requestId = Math.random().toString(36).slice(2);
      return {
        message: 'OTP has been sent to your email.',
        expireAt: Date.now() + ttl,
        requestId,
      };
    }
    return this.otpService.sendOTP(email, service, undefined, true);
  }
}
