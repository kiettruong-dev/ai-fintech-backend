import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrdersService } from '@/apis/orders/orders.service';

@Injectable()
export class TaskSchedulingService {
  private readonly logger = new Logger(TaskSchedulingService.name);
  constructor(private readonly orderService: OrdersService) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleExpireOrders() {
    try {
      await this.orderService.cancelOrder();
    } catch (error) {
      this.logger.error(error);
    }
  }
}
