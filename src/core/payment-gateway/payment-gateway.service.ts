import { BadRequestException, Injectable } from '@nestjs/common';
import { PaypalGateway } from './impl/paypal.gateway';
import { PaymentMethod } from '@/common/enums/payment-config.enum';
import { APP_ERRORS } from '@/common/constants/error-code.constant';

@Injectable()
export class PaymentGatewayService {
  constructor(private readonly paypalGateway: PaypalGateway) {}

  async createPaymentStrategy(
    method: PaymentMethod,
    paymentData: any,
  ): Promise<any> {
    switch (method) {
      case PaymentMethod.PAYPAL_CHECKOUT:
        return this.paypalGateway.createPayment({
          ...paymentData,
          paymentMethod: method,
        });
      default:
        throw new BadRequestException({
          message: `Payment method ${String(method)} is not supported.`,
          code: APP_ERRORS.PAYMENT.PAY_METHOD_NOT_SUPPORTED.code,
        });
    }
  }
}
