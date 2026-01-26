import { Currency } from '../../src/common/enums/currency.enum';
import {
  GateWay,
  PaymentMethod,
  StatusGateway,
  StatusPaymentFee,
} from '../../src/common/enums/payment-config.enum';

export const paymentConfigs: any[] = [
  {
    name: GateWay.PAYPAL,
    code: 'PMC000000001',
    method: PaymentMethod.PAYPAL_CHECKOUT,
    currency: Currency.USD,
    minFee: 0,
    maxFee: 0,
    feePercent: 0,
    status: StatusGateway.ACTIVE,
    isFeeActive: StatusPaymentFee.ACTIVE,
  },
];
