import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { PaginateDto } from '@/common/dto/paginate.dto';
import { OrderStatus } from '@/common/enums/order.enum';
import { GateWay, PaymentMethod } from '@/common/enums/payment-config.enum';

export class FilterOrderDto extends PaginateDto {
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
    enum: GateWay,
    description: 'Payment gateway used in the order',
    example: [GateWay.PAYPAL],
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }: { value: string | string[] }) =>
    Array.isArray(value) ? value : value.split(','),
  )
  paymentGateway?: GateWay[];

  @ApiPropertyOptional({
    enum: PaymentMethod,
    description: 'Payment method used in the order',
    example: [PaymentMethod.PAYPAL_CHECKOUT],
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }: { value: string | string[] }) =>
    Array.isArray(value) ? value : value.split(','),
  )
  method?: PaymentMethod[];

  @ApiPropertyOptional({
    description: 'Filter by list of currency codes',
    type: [String],
    example: ['VND', 'USD', 'EUR'],
  })
  @IsOptional()
  @IsArray()
  @Type(() => String)
  currency?: string[];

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
    description:
      'Search keyword (e.g., by payment id, email customer, phone customer)',
    example: 'john.doe@gmail.com',
  })
  @IsOptional()
  @IsString()
  search: string;
}
