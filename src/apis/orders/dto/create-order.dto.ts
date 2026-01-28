import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@/common/enums/payment-config.enum';

class Customer {
  @ApiProperty({
    description: 'The country of the customer',
    example: 'Vietnam',
  })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiPropertyOptional({
    description: 'The phone number of the customer',
    example: '0909090909',
  })
  @IsString()
  @IsOptional()
  phone: string;

  @ApiPropertyOptional({
    description: 'The address of the customer',
    example: '123 Main St, Anytown, USA',
  })
  @IsOptional()
  @IsString()
  address: string;
}

class OrderItem {
  @ApiProperty({
    description: 'The name of the bundle',
    example: 'esim_1GB_7D_VN_V2',
  })
  @IsString()
  bundle: string;

  @ApiProperty({
    description: 'The quantity of the bundle',
    example: 1,
  })
  @IsNumber()
  @Min(1)
  quantity: number;
}
export class CreateOrderDto {
  @ApiProperty({
    description: 'The payment method to use for the order',
    enum: PaymentMethod,
    example: PaymentMethod.PAYPAL_CHECKOUT,
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiProperty({
    description: 'The items of the order',
    type: [OrderItem],
    example: [
      {
        bundle: 'esim_1GB_7D_VN_V2',
        quantity: 1,
      },
      {
        bundle: 'esim_UL_1D_VN_V2',
        quantity: 2,
      },
    ],
  })
  @ValidateNested()
  @Type(() => OrderItem)
  @IsArray()
  orderItems: OrderItem[];

  @ApiProperty({
    description: 'The callback url',
    example: 'http://localhost:3000/callback',
  })
  @IsString()
  callbackUrl: string;

  @ApiProperty({
    description: 'The customer of the order',
    type: Customer,
  })
  @ValidateNested()
  @Type(() => Customer)
  customer: Customer;
}
