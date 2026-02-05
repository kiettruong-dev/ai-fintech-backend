import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PaymentMethod,
  StatusGateway,
  StatusPaymentFee,
} from '@/common/enums/payment-config.enum';
import { PaginateDto } from '@/common/dto/paginate.dto';

export class FilterConfigDto extends PaginateDto {
  @ApiPropertyOptional({
    example: 'paypal',
    description: 'Search by config name (optional)',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'VND',
    description: 'Currency code (optional)',
  })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({
    enum: PaymentMethod,
    description: 'Filter by payment method (optional)',
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @ApiPropertyOptional({
    enum: StatusGateway,
    description: 'Filter by gateway status (optional)',
  })
  @IsOptional()
  @IsEnum(StatusGateway)
  status?: StatusGateway;

  @ApiPropertyOptional({
    enum: StatusPaymentFee,
    description: 'Filter by fee status (optional)',
  })
  @IsOptional()
  @IsEnum(StatusPaymentFee)
  statusFee?: StatusPaymentFee;
}
export class ResponseListConfigDto {
  @ApiProperty({
    description: 'Unique identifier for the token',
    example: 'abc123',
  })
  id: number;

  @ApiProperty({
    description: 'Currency code, e.g., USD, VND, USDT, USDC, VNDC',
    example: 'VND',
  })
  currency: string;

  @ApiProperty({
    description: 'Minimum transaction fee',
    example: 1000.0,
    minimum: 0,
  })
  minFee: number;

  @ApiProperty({
    description: 'Maximum transaction fee',
    example: 10000.0,
    minimum: 0,
  })
  maxFee: number;

  @ApiProperty({
    description: 'Fee percentage applied to the transaction',
    example: 2.5,
    minimum: 0,
  })
  feePercent: number;

  @ApiProperty({
    enum: StatusGateway,
    description: 'Gateway status',
    example: StatusGateway.ACTIVE,
  })
  status: StatusGateway;

  @ApiProperty({
    enum: StatusPaymentFee,
    description: 'Fee status',
    example: StatusPaymentFee.ACTIVE,
  })
  isFeeActive: StatusPaymentFee;

  @ApiProperty({
    description: 'Date and time when the config was created',
    example: '2022-01-01T00:00:00.000Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Date and time when the config was updated',
    example: '2022-01-01T00:00:00.000Z',
  })
  updatedAt: string;

  @ApiProperty({
    description: 'Last user to update the config',
    example: 'admin',
  })
  updateBy: string;
}

export class ResponseGatewayStatusDto {
  @ApiProperty({
    enum: StatusGateway,
    description: 'Gateway status',
    example: StatusGateway.ACTIVE,
  })
  status: StatusGateway;

  @ApiProperty({
    description: 'Currency code, e.g., USD, VND, USDT, USDC, VNDC',
    example: 'VND',
  })
  currency: string;
}
