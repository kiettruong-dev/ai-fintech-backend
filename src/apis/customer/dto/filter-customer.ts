import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginateDto } from '@/common/dto/paginate.dto';
import {
  AUTH_METHOD,
  CUSTOMER_STATUS,
  USER_STATUS,
} from '@/common/enums/user.enum';

export class FilterCustomerDto extends PaginateDto {
  @ApiPropertyOptional({
    example: 'example@gmail.com',
    description: 'Search by customer email (optional)',
  })
  @IsOptional()
  @IsString()
  search: string;

  @ApiPropertyOptional({
    example: 'active',
    description: 'Filter by purchase status (optional)',
  })
  @IsOptional()
  @IsEnum(CUSTOMER_STATUS)
  statusPurchase?: string | null;

  @ApiPropertyOptional({
    example: 'active',
    description: 'Filter by user status (optional)',
  })
  @IsOptional()
  @IsEnum(USER_STATUS)
  status?: string | null;

  @ApiPropertyOptional({
    example: 'google',
    description: 'Filter by authentication method (optional)',
  })
  @IsOptional()
  @IsEnum(AUTH_METHOD)
  method?: string | null;
}

export class GetIdCustomerDto {
  @ApiPropertyOptional({
    example: '39210333-a36a-4fec-9e81-8783bd204778',
    description: 'Customer ID',
  })
  @IsString()
  customerId: string;
}
