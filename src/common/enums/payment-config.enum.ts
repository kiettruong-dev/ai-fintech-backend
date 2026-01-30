export enum GateWay {
  PAYPAL = 'PAYPAL',
}

export enum PaymentMethod {
  PAYPAL_CHECKOUT = 'PAYPAL_CHECKOUT',

  // VISA = 'VISA',
  // ATM = 'ATM',
  // QR = 'QR',
}

export enum StatusGateway {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum StatusPaymentFee {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum GpayStatus {
  ORDER_PENDING = 'ORDER_PENDING', // Đơn đặt hàng được bắt đầu và đang chờ xử lý
  ORDER_PROCESSING = 'ORDER_PROCESSING', // Đơn hàng thanh toán đang trong quá trình xử lý
  ORDER_SUCCESS = 'ORDER_SUCCESS', // Đơn hàng thanh toán thành công
  ORDER_FAILED = 'ORDER_FAILED',
  ORDER_EXPIRED = 'ORDER_EXPIRED',
  ORDER_CANCEL = 'ORDER_CANCEL',
  ORDER_VERIFYING = 'ORDER_VERIFYING', // Đơn hàng đang được xác thực
}
export enum PaypalStatus {
  CREATED = 'CREATED',
  PAYER_ACTION_REQUIRED = 'PAYER_ACTION_REQUIRED',
  APPROVED = 'APPROVED',
  VOIDED = 'VOIDED',
  COMPLETED = 'COMPLETED',
  ORDER_NOT_APPROVED = 'ORDER_NOT_APPROVED',
}
