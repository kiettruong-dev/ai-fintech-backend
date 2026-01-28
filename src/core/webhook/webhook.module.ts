import { Module } from '@nestjs/common';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';
import { PaymentGatewayModule } from '@/core/payment-gateway/payment-gateway.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { OrdersModule } from '@/apis/orders/orders.module';

@Module({
  controllers: [WebhookController],
  providers: [WebhookService],
  imports: [PaymentGatewayModule, PrismaModule, OrdersModule],
})
export class WebhookModule {}
