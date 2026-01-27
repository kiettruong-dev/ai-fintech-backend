import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { PrismaModule } from '@/prisma/prisma.module';
import { OtpModule } from '../otp/otp.module';
import { SessionModule } from '../auth/session/session.module';

@Module({
  imports: [PrismaModule, OtpModule, SessionModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
