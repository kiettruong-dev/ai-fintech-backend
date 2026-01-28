import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { LangEmailOrder } from '@/common/enums/order.enum';

export class PaymentSuccessDto {
  @ApiProperty({
    description: 'The merchant order id',
    example: '20250729-000003',
  })
  @IsNotEmpty()
  @IsString()
  merchantOrderId: string;
}
