import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginateDto } from '@/common/dto/paginate.dto';
import { OrderStatus } from '@/common/enums/order.enum';

export enum Site {
  GOESIM_STORE = 'GOESIM_STORE',
  GOESIM_COM_VN = 'GOESIM_COM_VN',
}

export class GetCustomerOrdersDto extends PaginateDto {
  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Status of the order',
    example: OrderStatus.ORDER_SUCCESS,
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
    description:
      'Search keyword (e.g., by payment id, email customer, phone customer)',
    example: 'john.doe@gmail.com',
  })
  @IsOptional()
  @IsString()
  search: string;

  @ApiProperty({
    description: 'Site of the order',
    example: Site.GOESIM_STORE,
    enum: Site,
  })
  @IsEnum(Site)
  @IsNotEmpty()
  site: Site;
}
