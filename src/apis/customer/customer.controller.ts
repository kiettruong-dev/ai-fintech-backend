import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CustomerService } from './customer.service';
import { FilterCustomerDto, GetIdCustomerDto } from './dto/filter-customer';
import { OrdersService } from '../orders/orders.service';
import { GetCustomerOrdersDto } from '../orders/dto/get-customer-order.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { ROLE } from '@/common/enums/role.enum';

@ApiTags('Customers')
@Controller('customers')
export class CustomerController {
  constructor(
    private readonly customerService: CustomerService,
    private readonly ordersService: OrdersService,
  ) {}

  @ApiBearerAuth()
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customers fetched successfully',
    schema: {
      example: {
        data: [],
        message: 'Customers fetched successfully',
        statusCode: HttpStatus.OK,
      },
    },
  })
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN)
  @Get()
  getAllCustomers(@Query() query: FilterCustomerDto) {
    return this.customerService.getAllCustomers(query);
  }

  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Customer fetched successfully',
    schema: {
      example: {
        data: {
          id: '39210333-a36a-4fec-9e81-8783bd204778',
          email: 'test@gmail.com',
          firstName: 'John',
          lastName: 'Doe',
          country: 'Vietnam',
          phone: '0909090909',
          address: '123 Main St, Anytown, USA',
        },
        message: 'Customer fetched successfully',
        statusCode: HttpStatus.OK,
      },
    },
  })
  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN)
  @Get(':customerId')
  getCustomer(@Param() params: GetIdCustomerDto) {
    return this.customerService.getCustomerDetails(params);
  }

  @UseGuards(RolesGuard)
  @Roles(ROLE.ADMIN)
  @Get(':customerId/orders')
  getCustomerOrders(
    @Param() params: GetIdCustomerDto,
    @Query() query: GetCustomerOrdersDto,
  ) {
    return this.ordersService.getCustomerOrders(params.customerId, query);
  }
}
