import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { StatisticalService } from './statistical.service';
import { GetIdCustomerDto } from '../customer/dto/filter-customer';

@ApiTags('Statistical')
@Controller('statistical')
export class StatisticalController {
  constructor(private readonly statisticalService: StatisticalService) {}

  @Get('customers/:customerId/orders')
  getCustomerOrders(@Param() params: GetIdCustomerDto) {
    return this.statisticalService.getStatisticalOrderCustomer(params);
  }
}
