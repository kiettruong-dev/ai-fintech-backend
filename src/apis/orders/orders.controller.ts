import { Body, Controller, Get, HttpStatus, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentSuccessDto } from './dto/payment-success.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import {
  OrderCreationResponse,
  PaymentSuccessResponse,
} from './dto/order.response';
import { GetCustomerOrdersDto } from './dto/get-customer-order.dto';
import { CustomerService } from '../customer/customer.service';
import { AppResponse } from '@/common/app-response';
import { User, UserDecoratorType } from '@/common/decorators/user.decorator';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly customerService: CustomerService,
  ) {}

  @ApiOperation({
    summary: 'Create an order eSIM',
    description: 'Create an order with the given payment method',
  })
  @ApiCreatedResponse({
    description: 'The order has been successfully created.',
    type: AppResponse<OrderCreationResponse>,
    example: {
      data: {
        bill_id: 'PW20250731000000002584',
        request_id: 'GSIMLO20250731000037',
        bill_url:
          'https://easypay.sandbox.g-pay.vn/payment?bill_id=PW20250731000000002584&signature=wqSRjkYOKi4%2B4aFmHj8ZQb9tahR8GrDdcv9ymi8e7c4myw8EqNRCjHYQg%2B1Ce%2BTiZHbTdb%2FkimP39BCTyG45R7uLuR9kdVDsGNXwez8GUS47534twpCjaujlJChK9jGDraL3kBz26gC%2B4CpdlJBUl94bkhVopjeXo5iMzhlTmIPfAVAX7Z%2Bn%2B3ebUxQM%2FUTEDFrLFryuSBTi4XjSomqJenCwIkN6LjFtAGaRNdEZS5CZtuKnlSg6o5vl4mpcWF9RzUObX7QhJx%2BRQ32MKmmflQIG14nPJZMRsrDfArTa%2BNRsG5s5eqWhyn9powuUUcotu7KooUvgTnapYTbxaiu6sw%3D%3D',
        expired_time: '2025-07-31T15:51:01Z',
      },
      message: 'Create order success',
      statusCode: HttpStatus.CREATED,
    },
  })
  @ApiBadRequestResponse({
    description: 'Bad Request',
    example: [
      {
        message: 'Payment method is not active',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      {
        message: 'Callback url is not valid',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      {
        message: 'Failed to fetch bundle esim_100GB_30D_VN_V2',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      {
        message: 'Bundle esim_100GB_30D_VN_V2 not found',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    ],
  })
  @ApiNotFoundResponse({
    description: 'Not Found',
    example: {
      message: 'Bundle esim_100GB_30D_VN_V2 not found',
      error: 'Not Found',
      statusCode: HttpStatus.NOT_FOUND,
    },
  })
  @Throttle({ default: { limit: 5, ttl: 10000 } })
  @Post()
  createOrder(
    @User() user: UserDecoratorType,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(createOrderDto, user);
  }

  @ApiOperation({
    summary: 'Payment success',
    description: 'Payment success with the given order id',
  })
  @ApiCreatedResponse({
    description: 'The order has been successfully created.',
    type: AppResponse<PaymentSuccessResponse[]>,
    example: {
      data: [
        {
          name: 'Vietnam eSIM',
          qrcode: 'This is activation information',
          desc: 'eSIM 100GB 30D VN',
          countryCode: 'VN',
          orderRequestId: 'GSIMLO2025073100000036',
        },
        {
          name: 'Vietnam eSIM 2',
          qrcode: 'This is activation information 2',
          desc: 'eSIM 100GB 30D VN 2',
          countryCode: 'VN',
          orderRequestId: 'GSIMLO2025073100000036',
        },
      ],
      message: 'Payment success',
      statusCode: HttpStatus.CREATED,
    },
  })
  @ApiBadRequestResponse({
    description: 'Bad Request',
    example: [
      {
        message: 'Order is paid yet or order is not found',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      {
        message: 'Payment creation request failed. Please try again later.',
        error: 'Bad Request',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    ],
  })
  @Throttle({ default: { limit: 5, ttl: 20000 } })
  @Post('payment-success')
  paymentSuccess(@Body() paymentSuccessDto: PaymentSuccessDto) {
    return this.ordersService.paymentSuccess(paymentSuccessDto);
  }

  @Get()
  getHistoryOrders(@Query() filterOrderDto: FilterOrderDto) {
    return this.ordersService.getHistoryOrders(filterOrderDto);
  }

  @Get('customers')
  async getCustomerOrders(
    @User() user: UserDecoratorType,
    @Query() query: GetCustomerOrdersDto,
  ) {
    const { id } = await this.customerService.getCustomerByUserId(user.id);
    return this.ordersService.getCustomerOrders(id, query);
  }

  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(Role.ADMIN)
  // @ApiBearerAuth()
  // @ApiOperation({
  //   summary: 'Get detail of order (Admin only)',
  //   description: 'Get detail of order (Admin only)',
  // })
  // @ApiResponseWithData(OrderResponseDetail, {
  //   status: HttpStatus.OK,
  //   message: 'Get detail of order successfully',
  //   description: 'Get detail of order successfully',
  // })
  // @ApiUnauthorizedResponse({
  //   description: 'Unauthorized',
  //   schema: {
  //     example: {
  //       statusCode: 401,
  //       message: 'Unauthorized',
  //       error: 'Unauthorized',
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: HttpStatus.INTERNAL_SERVER_ERROR,
  //   description: 'Unexpected error while retrieving tokens',
  //   content: {
  //     'application/json': {
  //       example: {
  //         statusCode: 500,
  //         message: 'Failed to retrieve tokens',
  //         error: 'Internal Server Error',
  //       },
  //     },
  //   },
  // })
  // @Get(':id')
  // getOrderById(@Param('id') id: number) {
  //   return this.ordersService.getOrder(id);
  // }
}
