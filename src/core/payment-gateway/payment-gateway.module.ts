import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { PaymentGatewayService } from './payment-gateway.service';
import { PaypalGateway } from './impl/paypal.gateway';
import { PrismaModule } from '@/prisma/prisma.module';

@Module({
  imports: [PrismaModule, ConfigModule, HttpModule],
  providers: [PaymentGatewayService, PaypalGateway],
  exports: [PaymentGatewayService, PaypalGateway],
})
export class PaymentGatewayModule {}
