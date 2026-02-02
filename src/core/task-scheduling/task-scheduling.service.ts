import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrdersService } from '@/apis/orders/orders.service';

@Injectable()
export class TaskSchedulingService {
  private readonly logger = new Logger(TaskSchedulingService.name);
  constructor(private readonly orderService: OrdersService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleReconcilingOrders() {
    try {
      this.logger.log('Running task: handleReconcilingOrders');
      await this.orderService.reconcilingOrders();
    } catch (error) {
      this.logger.error(error);
    }
  }
}
