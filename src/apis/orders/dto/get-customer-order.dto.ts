import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginateDto } from '@/common/dto/paginate.dto';
import { OrderStatus } from '@/common/enums/order.enum';

export class GetCustomerOrdersDto extends PaginateDto {
  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Status of the order',
    example: OrderStatus.ORDER_BUY_ESIM_SUCCESS,
  })
  @IsEnum(OrderStatus, {
    message: `Status must be one of ${Object.values(OrderStatus).join(', ')}`,
  })
  @IsOptional()
  status?: OrderStatus;

  @ApiPropertyOptional({
    description: 'Filter from date (inclusive) in YYYY-MM-DD format',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  from: string;

  @ApiPropertyOptional({
    description: 'Filter to date (inclusive) in YYYY-MM-DD format',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  to: string;

  @ApiPropertyOptional({
    description: 'Search keyword (e.g., by order code,)',
    example: 'ORDER123456',
  })
  @IsOptional()
  @IsString()
  search: string;
}

export class GetCustomerOrderResponseDto {
  constructor(data: any) {
    this.id = data.id;
    this.code = data.code;
    this.createdAt = data.createdAt;
    this.currency = data.currency;
    this.description = data.description;
    this.expiredTime = data.expiredTime;
    this.feeAmount = data.feeAmount;
    this.totalAmount = data.totalAmount;
    this.originalAmount = data.originalAmount;
    this.status = data.status;
    this.orderItems = data.orderItems;
    this.paymentMethod = data.paymentConfig;
    this.customer = data.customer;
  }
  code: string;
  createdAt: string;
  currency: string;
  customerId: string;
  description: string;
  email: string;
  expiredTime: string;
  feeAmount: number;
  id: number;
  metadata: null;
  orderItems: OrderItem[];
  originalAmount: number;
  paymentMethod: PaymentConfig;
  status: string;
  totalAmount: number;
  updatedAt: string;
  customer: Customer;
}
export class GetOrderDetailResponseDto {
  constructor(data: any) {
    this.id = data.id;
    this.code = data.code;
    this.createdAt = data.createdAt;
    this.currency = data.currency;
    this.description = data.description;
    this.expiredTime = data.expiredTime;
    this.feeAmount = data.feeAmount;
    this.totalAmount = data.totalAmount;
    this.originalAmount = data.originalAmount;
    this.status = data.status;
    this.orderItems = data.orderItems;
    this.paymentMethod = data.paymentConfig;
    this.customer = data.customer;
    this.paymentId = data.paymentId;
    this.providerTransactionId = data.providerTransactionId;
  }
  code: string;
  createdAt: string;
  currency: string;
  customerId: string;
  description: string;
  email: string;
  expiredTime: string;
  feeAmount: number;
  id: number;
  metadata: null;
  orderItems: OrderItem[];
  originalAmount: number;
  paymentMethod: PaymentConfig;
  status: string;
  totalAmount: number;
  updatedAt: string;
  customer: Customer;
  paymentId: string;
  providerTransactionId: string;
}
interface OrderItem {
  bundle: string;
  createdAt: string;
  description: string;
  id: number;
  metadata: null;
  orderId: number;
  orderReference: null | string;
  price: number;
  quantity: number;
  updatedAt: string;
}

interface PaymentConfig {
  currency: string;
  method: string;
  name: string;
}

interface Customer {
  id: string;
  code: string;
  fullName: string;
}
