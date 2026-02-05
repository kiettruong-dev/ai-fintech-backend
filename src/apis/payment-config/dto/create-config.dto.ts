import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { GateWay, PaymentMethod } from '@/common/enums/payment-config.enum';

export class CreateConfigDto {
  @ApiProperty({
    description: 'Currency code, e.g., USD, VND, USDT, USDC, VNDC',
    example: 'VND',
  })
  @IsString()
  @IsNotEmpty({ message: 'Currency is required' })
  @Transform(({ value }) => value.toUpperCase())
  @Transform(({ value }) => typeof value === 'string' && value.trim())
  currency: string;

  @ApiProperty({
    description: 'Minimum transaction fee',
    example: 1000.0,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Min fee must be a number' })
  @IsNotEmpty({ message: 'Min fee is required' })
  @Min(0, { message: 'Min fee must be a positive number' })
  minFee: number;

  @ApiProperty({
    description: 'Maximum transaction fee',
    example: 10000.0,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Max fee must be a number' })
  @IsNotEmpty({ message: 'Max fee is required' })
  @Min(0, { message: 'Max fee must be a positive number' })
  maxFee: number;

  @ApiProperty({
    description: 'Fee percentage applied to the transaction',
    example: 2.5,
    minimum: 0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Fee percent must be a number' })
  @IsNotEmpty({ message: 'Fee percent is required' })
  @Min(0, { message: 'Fee percent must be a positive number' })
  feePercent: number;
}
export class ResponseConfigDto {
  @ApiProperty({
    description: 'Unique identifier for the token',
    example: 'abc123',
  })
  id: number;

  @ApiProperty({
    description: 'Currency code, e.g., USD, VND, USDT, USDC, VNDC',
    example: 'VND',
  })
  @IsString()
  @IsNotEmpty({ message: 'Currency is required' })
  @Transform(({ value }) => value.toUpperCase())
  @Transform(({ value }) => typeof value === 'string' && value.trim())
  currency: string;
}
