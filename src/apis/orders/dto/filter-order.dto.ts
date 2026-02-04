import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginateDto } from '@/common/dto/paginate.dto';
import { OrderStatus } from '@/common/enums/order.enum';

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
    description: 'Search keyword (e.g., by email customer, phone customer)',
    example: 'john.doe@gmail.com',
  })
  @IsOptional()
  @IsString()
  search: string;
}
