import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './apis/auth/auth.module';
import { UserModule } from './apis/user/user.module';
import { SessionModule } from './apis/auth/session/session.module';
import { JwtAuthGuard } from './apis/auth/guards/jwt-auth.guard';
import { DeviceModule } from './apis/device/device.module';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { ALSModule } from './common/ALS/als.module';
import { ALSInterceptor } from './common/interceptors/als.interceptor';
import { AppExceptionFilter } from './common/filter/app-exception.filter';
import { MailModule } from './core/mailer/mail.module';
import { EsimModule } from './apis/esim/esim.module';
import { OrdersModule } from './apis/orders/orders.module';
import { PaymentGatewayModule } from './core/payment-gateway/payment-gateway.module';
import { TaskSchedulingModule } from './core/task-scheduling/task-scheduling.module';
import { WebhookModule } from './core/webhook/webhook.module';
import { CustomerModule } from './apis/customer/customer.module';
import { StatisticalModule } from './apis/statistical/statistical.module';
import { PaymentConfigModule } from './apis/payment-config/payment-config.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: (configService: ConfigService) => {
        return {
          stores: [createKeyv(configService.get('REDIS_URL'))],
        };
      },
      inject: [ConfigService],
    }),

    // CORE
    PrismaModule,
    // LoggerModule,
    ALSModule,
    MailModule,
    PaymentGatewayModule,
    TaskSchedulingModule,
    WebhookModule,

    // APIs
    AuthModule,
    SessionModule,
    UserModule,
    DeviceModule,
    EsimModule,
    OrdersModule,
    CustomerModule,
    StatisticalModule,
    PaymentConfigModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: ALSInterceptor },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AppExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
