import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class PaymentSuccessDto {
  @ApiProperty({
    description: 'The merchant order id',
    example: '20250729-000003',
  })
  @IsNotEmpty()
  @IsString()
  orderId: string;
}
