import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreatePaypalRefundDto {
  @ApiProperty({ description: 'The order ID', example: 'GSIMLO20250807000001' })
  @IsString()
  orderCode: string;

  @ApiPropertyOptional({
    description: 'The reason (optional)',
    example: 'Refund reason (optional)',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
