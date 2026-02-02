import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@/common/enums/order.enum';
import { PaymentMethod } from '@/common/enums/payment-config.enum';

export class OrderCreationResponse {
  @ApiProperty({
    description: 'Bill URL',
    example: 'https://easypay.sandbox.g-pay.vn/payment',
  })
  bill_url: string;

  @ApiProperty({ description: 'Bill ID', example: 'PW20250731000000002583' })
  bill_id: string;

  @ApiProperty({ description: 'Expired time', example: '2025-07-31T10:39:22Z' })
  expired_time: string;

  @ApiProperty({ description: 'Request ID', example: 'GSIMLO2025073100000036' })
  request_id: string;
}

export class PaymentSuccessResponse {
  @ApiProperty({ description: 'Name', example: 'Vietnam eSIM' })
  name: string;

  @ApiProperty({ description: 'QR code', example: 'https://qrcode.com' })
  qrcode: string;

  @ApiProperty({ description: 'Description', example: 'eSIM 100GB 30D VN' })
  desc: string;

  @ApiProperty({ description: 'Country code', example: 'VN' })
  countryCode: string;

  @ApiProperty({
    description: 'Order request ID',
    example: 'GSIMLO2025073100000036',
  })
  orderRequestId: string;
}

export class OrdersResponse {
  @ApiProperty({ example: 49 })
  id: number;

  @ApiProperty({
    example: '2a75dd9b-3b42-47e3-9a22-a8866c0b03c9',
    description: 'UUID of the customer who placed the order',
  })
  customerId: string;

  @ApiProperty({
    example: '2025-07-31T03:10:04.715Z',
    description: 'Order creation timestamp',
  })
  createdAt: string;

  @ApiProperty({
    example: '2025-07-31T04:12:00.196Z',
    description: 'Order last update timestamp',
  })
  updatedAt: string;

  @ApiProperty({ example: 9.23, description: 'Total paid amount' })
  totalAmount: number;

  @ApiProperty({ example: 'Buy 2 bundles', description: 'Order description' })
  description: string;

  @ApiProperty({
    enum: OrderStatus,
    example: OrderStatus.ORDER_FAILED_PAYMENT,
    description: 'Current status of the order',
  })
  status: OrderStatus;

  @ApiProperty({ example: 'VND', description: 'Currency used in the order' })
  currency: string;

  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.PAYPAL_CHECKOUT,
    description: 'Payment method used',
  })
  paymentMethod: PaymentMethod;

  @ApiProperty({
    example:
      'https://easypay.sandbox.g-pay.vn/payment?bill_id=...&signature=...',
    description: 'URL to proceed with the payment (if applicable)',
  })
  paymentUrl: string;

  @ApiProperty({
    example: 'PW20250731000000002565',
    description: 'Payment ID from gateway',
  })
  paymentId: string;

  @ApiProperty({
    example: '2025-07-31T04:10:04.000Z',
    description: 'Expiration time of the payment session',
  })
  expiredTime: string;

  @ApiProperty({
    example: 'GSIMLO2025073100000049',
    description: 'Internal request ID of the order',
  })
  requestId: string;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Transaction ID from GPay (if available)',
  })
  gpayTransId: string | null;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Original amount before any discounts or changes',
  })
  originalAmount: number | null;

  @ApiProperty({ example: 0, description: 'Fee amount charged (if any)' })
  feeAmount: number;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Optional metadata attached to the order',
  })
  metadata: Record<string, any> | null;
}

export class CustomerResponse {
  @ApiProperty({
    example: '2a75dd9b-3b42-47e3-9a22-a8866c0b03c9',
    description: 'Unique ID of the customer',
  })
  id: string;

  @ApiProperty({
    example: 'vienph24@gmail.com',
    description: 'Email address of the customer',
  })
  email: string;

  @ApiProperty({
    example: 'John',
    description: 'First name of the customer',
  })
  firstName: string;

  @ApiProperty({
    example: 'Doe',
    description: 'Last name of the customer',
  })
  lastName: string;

  @ApiProperty({
    example: 'Vietnam',
    description: 'Country of the customer',
  })
  country: string;

  @ApiProperty({
    example: '0909090909',
    description: 'Phone number of the customer',
  })
  phone: string;

  @ApiProperty({
    example: '123 Main St, Anytown, USA',
    description: 'Contact address of the customer',
  })
  address: string;

  @ApiProperty({
    example: 'active',
    description: 'Account status (e.g. active, inactive)',
  })
  status: string;

  @ApiProperty({
    example: '2025-07-29T09:13:09.153Z',
    description: 'Date and time when the customer was created',
  })
  createdAt: string;

  @ApiProperty({
    example: '2025-07-29T09:13:09.153Z',
    description: 'Date and time when the customer was last updated',
  })
  updatedAt: string;
}

export class OrderItemResponse {
  @ApiProperty({
    example: 4,
    description: 'Auto-increment ID of the order item',
  })
  id: number;

  @ApiProperty({
    example: 10,
    description: 'ID of the order this item belongs to',
  })
  orderId: number;

  @ApiProperty({
    example: 'esim_1GB_7D_VN_V2',
    description: 'Bundle code or product identifier',
  })
  bundle: string;

  @ApiProperty({
    example: 1,
    description: 'Quantity of this item in the order',
  })
  quantity: number;

  @ApiProperty({
    example: 2.65,
    description: 'Unit price of the item (excluding fees)',
  })
  price: number;

  @ApiProperty({
    example: 'VietNam eSIM - 1GB, valid for 7 Days',
    description: 'Brief description of the product',
  })
  description: string;

  @ApiProperty({
    example: '2025-07-30T04:31:02.528Z',
    description: 'Created timestamp of the order item',
  })
  createdAt: string;

  @ApiProperty({
    example: '2025-07-30T04:31:02.528Z',
    description: 'Last updated timestamp of the order item',
  })
  updatedAt: string;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Reference to another order if applicable',
  })
  orderReference: string | null;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Optional metadata or custom info for the order item',
  })
  metadata: Record<string, any> | null;
}
export class OrderResponseDetail extends OrdersResponse {
  @ApiProperty({
    type: () => [OrderItemResponse],
    description: 'List of items in this order',
  })
  orderItems: OrderItemResponse[];

  @ApiProperty({
    type: () => CustomerResponse,
    description: 'Customer who placed this order',
  })
  customer: CustomerResponse;
}
