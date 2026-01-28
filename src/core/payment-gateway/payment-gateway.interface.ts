export interface PaymentGatewayInterface {
  createPayment(data: any): Promise<any>;
  getPayment(gpayBillId: string, merchantOrderId: string): Promise<any>;
}
