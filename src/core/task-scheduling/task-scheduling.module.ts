import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TaskSchedulingService } from './task-scheduling.service';
import { OrdersModule } from '@/apis/orders/orders.module';

@Module({
  imports: [ScheduleModule.forRoot(), OrdersModule],
  providers: [TaskSchedulingService],
})
export class TaskSchedulingModule {}
