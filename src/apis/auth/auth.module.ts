import { ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LocalStrategy } from './strategies/local.strategy';
import { SessionModule } from './session/session.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UserModule } from '../user/user.module';
import { SecurityModule } from '@/common/security/security.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { OtpModule } from '../otp/otp.module';
import { GoogleAuthService } from './google-auth.service';

@Module({
  imports: [
    UserModule,
    SessionModule,
    SecurityModule,
    OtpModule,
    HttpModule.registerAsync({
      useFactory: (configService: ConfigService) => ({
        baseURL: configService.get('GOOGLE_BASE_URL'),
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, JwtStrategy, GoogleAuthService],
  exports: [AuthService, GoogleAuthService],
})
export class AuthModule {}
