import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CustomerService } from './customer.service';
import { FilterCustomerDto } from './dto/filter-customer';

@ApiTags('Customers')
@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
  // @Get('self')
  // @ApiResponse({
  //   status: HttpStatus.OK,
  //   description: 'Customer fetched successfully',
  //   schema: {
  //     example: {
  //       data: {
  //         id: '39210333-a36a-4fec-9e81-8783bd204778',
  //         email: 'test@gmail.com',
  //         firstName: 'John',
  //         lastName: 'Doe',
  //         country: 'Vietnam',
  //         phone: '0909090909',
  //         address: '123 Main St, Anytown, USA',
  //       },
  //       message: 'Customer fetched successfully',
  //       statusCode: HttpStatus.OK,
  //     },
  //   },
  // })
  // getCustomer(@User() user: UserDecoratorType) {
  //   return this.customerService.getCustomer(user);
  // }

  @ApiBearerAuth()
  @Get()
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
  getAllCustomers(@Query() query: FilterCustomerDto) {
    return this.customerService.getAllCustomers(query);
  }
}
