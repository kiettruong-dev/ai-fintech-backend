import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { EsimModule } from '../esim/esim.module';
import { PaymentGatewayModule } from '@/core/payment-gateway/payment-gateway.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { MailModule } from '@/core/mailer/mail.module';

@Module({
  controllers: [OrdersController],
  providers: [OrdersService],
  imports: [PaymentGatewayModule, EsimModule, PrismaModule, MailModule],
  exports: [OrdersService],
})
export class OrdersModule {}
