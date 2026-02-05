import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import {
  StatusGateway,
  StatusPaymentFee,
} from '@/common/enums/payment-config.enum';

export class UpdateConfigDto {
  @ApiProperty({
    description: 'Currency code, e.g., USD, VND, USDT, USDC, VNDC',
    example: 'VND',
  })
  @Transform(({ value }) => typeof value === 'string' && value.trim())
  @Transform(({ value }) => typeof value === 'string' && value.toUpperCase())
  @IsString({ message: 'Currency must be a string' })
  @IsOptional({ message: 'Currency is optional' })
  @MinLength(1, { message: 'Currency must not be empty' })
  currency: string;

  @ApiProperty({
    description: 'Minimum transaction fee',
    example: 1000.0,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Min fee must be a number' })
  @IsOptional({ message: 'Min fee is optional' })
  @Min(0, { message: 'Min fee must be a positive number' })
  minFee: number;

  @ApiProperty({
    description: 'Maximum transaction fee',
    example: 10000.0,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Max fee must be a number' })
  @IsOptional({ message: 'Max fee is optional' })
  @Min(0, { message: 'Max fee must be a positive number' })
  maxFee: number;

  @ApiProperty({
    description: 'Fee percentage applied to the transaction',
    example: 2.5,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Fee percent must be a number' })
  @IsOptional({ message: 'Fee percent is optional' })
  @Min(0, { message: 'Fee percent must be a positive number' })
  feePercent: number;

  @ApiProperty({
    enum: StatusGateway,
    description: 'Status',
    example: StatusGateway.ACTIVE,
  })
  @IsEnum(StatusGateway, {
    message: `Status must be one of ${Object.values(StatusGateway).join(', ')}`,
  })
  @IsOptional({ message: 'Status is optional' })
  status: StatusGateway;

  @ApiProperty({
    enum: StatusPaymentFee,
    description: 'Is fee active',
    example: StatusPaymentFee.ACTIVE,
  })
  @IsEnum(StatusPaymentFee, {
    message: `Is fee active must be one of ${Object.values(StatusPaymentFee).join(', ')}`,
  })
  @IsOptional({ message: 'Is fee active is optional' })
  isFeeActive: StatusPaymentFee;
}
