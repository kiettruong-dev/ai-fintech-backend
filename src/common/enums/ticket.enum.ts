export enum TicketStatus {
  TICKET_NEW = 'NEW',
  TICKET_PROCESSING = 'PROCESSING',
  TICKET_RESOLVED = 'RESOLVED',
  TICKET_CLOSED = 'CLOSED',
}

export enum TicketType {
  PAYMENT_ISSUE = 'PAYMENT_ISSUE', // lỗi thanh toán
  ORDER_NOT_RECEIVED = 'ORDER_NOT_RECEIVED', // không nhận được esim
  ACTIVATION_ISSUE = 'ACTIVATION_ISSUE', // lỗi kích hoạt
  OTHER = 'OTHER', // khác
}
