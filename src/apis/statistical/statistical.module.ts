import { Module } from '@nestjs/common';
import { StatisticalController } from './statistical.controller';
import { StatisticalService } from './statistical.service';
import { PrismaModule } from '@/prisma/prisma.module';

@Module({
  controllers: [StatisticalController],
  providers: [StatisticalService],
  imports: [PrismaModule],
})
export class StatisticalModule {}
