import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { PaginateDto } from '@/common/dto/paginate.dto';
import { RefundStatus } from '@/common/enums/refund.enum';

export enum OrderBy {
  ASC = 'asc',
  DESC = 'desc',
}

export enum SortBy {
  CREATED_AT = 'createdAt',
  STATUS = 'status',
}

export class GetRefundDto extends PaginateDto {
  @ApiPropertyOptional({
    description: 'The refund status',
    example: [RefundStatus.ORDER_SUCCESS, RefundStatus.ORDER_FAILED],
    type: [String],
    enum: RefundStatus,
  })
  @IsOptional()
  @IsEnum(RefundStatus, { each: true })
  @IsArray()
  @Transform(({ value }: { value: string | string[] }) =>
    Array.isArray(value) ? value : value.split(','),
  )
  status?: RefundStatus[];

  @ApiPropertyOptional({
    description: 'Search by orderId or accountNumber or account bank name',
    example: '0687041020972',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter from date (inclusive) in YYYY-MM-DD format',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  from: string;

  @ApiPropertyOptional({
    description: 'Filter to date (inclusive) in YYYY-MM-DD format',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Date is invalid, it must be in the format YYYY-MM-DD' },
  )
  to: string;
}

export class RefundsResponseDto {
  constructor(data: any) {
    this.accountNumber = data.accountNumber;
    this.amount = data.amount;
    this.bankCode = data.bankCode;
    this.code = data.code;
    this.createdAt = data.createdAt;
    this.currency = data.currency;
    this.fullName = data.fullName;
    this.id = data.id;
    this.message = data.message;
    this.metadata = data.metadata;

    this.orderId = data.orderId;
    this.paymentMethod = data.paymentMethod;
    this.providerTransactionId = data.providerTransactionId;
    this.reason = data.reason;
    this.refundMethod = data.refundMethod;
    this.transferCreatedTime = data.transferCreatedTime;
    this.transferId = data.transferId;
    this.transferStatus = data.transferStatus;
    this.transferStatusUpdatedBy = data.transferStatusUpdatedBy;
    this.transferStatusUpdatedTime = data.transferStatusUpdatedTime;
    this.type = data.type;
    this.updatedAt = data.updatedAt;
    this.order = {
      code: data.order.code,
      paymentId: data.order.paymentId,
      requestId: data.order.requestId,
    };
    this.customer = {
      code: data.order.customer.code,
      fullName: data.order.customer.fullName,
      id: data.order.customer.id,
    };
    this.refunder = {
      code: data.user.code,
      email: data.user.email,
      id: data.user.id,
    };
  }

  accountNumber?: null;
  amount?: number;
  bankCode?: null;
  code?: string;
  createdAt?: string;
  currency?: string;
  fullName?: null;
  id?: string;
  message?: string;
  metadata?: null;
  order?: {
    code: string;

    paymentId: string;
    requestId: string;
  };
  customer: {
    code: string;
    fullName: string;
    id: string;
  };
  orderId?: number;
  paymentMethod?: string;
  providerTransactionId?: string;
  reason?: string;
  refundMethod?: string;
  transferCreatedTime?: null;
  transferId?: null;
  transferStatus?: string;
  transferStatusUpdatedBy?: string;
  transferStatusUpdatedTime?: null;
  type?: null;
  updatedAt?: string;
  refunder?: {
    code: string;
    email: string;
    id: string;
  };
}
