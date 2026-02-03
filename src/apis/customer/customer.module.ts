import { Module } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';
import { OrdersModule } from '../orders/orders.module';
import { PrismaModule } from '@/prisma/prisma.module';

@Module({
  imports: [PrismaModule, OrdersModule],
  controllers: [CustomerController],
  providers: [CustomerService],
})
export class CustomerModule {}
