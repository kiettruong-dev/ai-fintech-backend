import { ApiProperty } from '@nestjs/swagger';
import { GateWay, PaymentMethod } from '@/common/enums/payment-config.enum';

export class RevenueSummaryItemDto {
  @ApiProperty({
    enum: GateWay,
    description: 'Payment gateway name',
    example: GateWay.PAYPAL,
  })
  paymentGateway: GateWay;

  @ApiProperty({
    description: 'Currency code (nullable when grouping by gateway only)',
    example: null,
    nullable: true,
  })
  currency: string | null;

  @ApiProperty({
    enum: PaymentMethod,
    description: 'Payment method (nullable when grouping by gateway only)',
    example: null,
    nullable: true,
  })
  method: PaymentMethod | null;

  @ApiProperty({
    description: 'Total revenue amount',
    example: 1000000,
  })
  totalAmount: number;

  @ApiProperty({
    description: 'Number of successful orders',
    example: 50,
  })
  orderCount: number;
}

export class RevenueSummaryPeriodDto {
  @ApiProperty({
    description: 'Start date of the period (YYYY-MM-DD)',
    example: '2024-01-01',
    nullable: true,
  })
  from: string | null;

  @ApiProperty({
    description: 'End date of the period (YYYY-MM-DD)',
    example: '2024-12-31',
    nullable: true,
  })
  to: string | null;
}

export class RevenueSummaryResponseDto {
  @ApiProperty({
    type: [RevenueSummaryItemDto],
    description: 'Revenue summary grouped by payment gateway and currency',
  })
  summary: RevenueSummaryItemDto[];

  @ApiProperty({
    description: 'Total revenue across all payment gateways',
    example: 5000000,
  })
  totalRevenue: number;

  @ApiProperty({
    description: 'Total number of successful orders',
    example: 250,
  })
  totalOrders: number;

  @ApiProperty({
    type: RevenueSummaryPeriodDto,
    description: 'Period information for the summary',
  })
  period: RevenueSummaryPeriodDto;
}
