import { forwardRef, Module } from '@nestjs/common';
import { OtpService } from './otp.service';
import { OtpController } from './otp.controller';
import { UserModule } from '../user/user.module';
import { MailModule } from '@/core/mailer/mail.module';

@Module({
  imports: [MailModule, forwardRef(() => UserModule)],
  controllers: [OtpController],
  providers: [OtpService],
  exports: [OtpService],
})
export class OtpModule {}
