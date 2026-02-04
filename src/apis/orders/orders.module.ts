import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { EsimModule } from '../esim/esim.module';
import { CustomerModule } from '../customer/customer.module';
import { PaymentGatewayModule } from '@/core/payment-gateway/payment-gateway.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { MailModule } from '@/core/mailer/mail.module';

@Module({
  imports: [
    CustomerModule,
    PaymentGatewayModule,
    EsimModule,
    PrismaModule,
    MailModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
