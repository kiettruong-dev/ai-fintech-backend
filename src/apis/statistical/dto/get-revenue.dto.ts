import { IsArray, IsDateString, IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { RevenueStatus } from '@/common/enums/order.enum';

export class GetRevenueDto {
  @ApiPropertyOptional({
    enum: RevenueStatus,
    description: 'Status of the order',
    example: RevenueStatus.ORDER_SUCCESS,
  })
  @IsEnum(RevenueStatus, {
    message: `Status must be one of ${Object.values(RevenueStatus).join(', ')}`,
  })
  @IsOptional()
  status?: RevenueStatus;

  @ApiPropertyOptional({
    description: 'Filter by list of currency codes',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @Type(() => String)
  currency?: string[];

  @ApiPropertyOptional({
    description: 'Filter from date (inclusive) in YYYY-MM-DD format',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  from: string;

  @ApiPropertyOptional({
    description: 'Filter to date (inclusive) in YYYY-MM-DD format',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  to: string;
}
