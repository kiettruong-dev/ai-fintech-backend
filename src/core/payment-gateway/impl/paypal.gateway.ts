import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import * as qs from 'node:querystring';
import { randomUUID } from 'node:crypto';
import { PaymentGatewayInterface } from '../payment-gateway.interface';
import { GpayStatus, PaymentMethod } from '@/common/enums/payment-config.enum';
import {
  CreatePayPalRefundRequest,
  ResponseCapturePayPalPayment,
} from '@/common/types/payment.type';

@Injectable()
export class PaypalGateway implements PaymentGatewayInterface {
  private readonly logger = new Logger(PaypalGateway.name);
  private readonly paymentMethod: Record<string, string> = {
    ATM: 'BANK_ATM',
    VISA: 'BANK_INTERNATIONAL',
    QR: 'VA',
  };
  private readonly paymentType: Record<string, string> = {
    IMMEDIATE: 'IMMEDIATE',
    DELAY: 'DELAY',
  };
  private readonly baseUrl: URL;
  private readonly endpoint: Record<string, Record<string, string>> = {
    v2: {
      // https://developer.paypal.com/api/rest/authentication/
      getAccessToken: '/v1/oauth2/token',
      // https://developer.paypal.com/docs/api/orders/v2/#orders_create
      createPayment: '/v2/checkout/orders',
      // https://developer.paypal.com/docs/api/orders/v2/#orders_capture
      capturePayment: '/v2/checkout/orders/{id}/capture',
      // https://developer.paypal.com/docs/api/payments/v2/#captures_refund
      createRefund: '/v2/payments/captures/{capture_id}/refund',
      // https://developer.paypal.com/docs/api/payments/v2/#captures_get
      getPayment: '/v2/checkout/orders/{id}',
    },
  };
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly accessTokenExpiration: number = 21600000; // 8 hours

  // @docs https://tinyurl.com/22xnsq4k
  private readonly intent: Record<string, string> = {
    CAPTURE: 'CAPTURE',
    AUTHORIZE: 'AUTHORIZE',
  };
  private readonly currency: Record<string, string> = {
    USD: 'USD',
  };
  private readonly landingPage: Record<string, string> = {
    GUEST_CHECKOUT: 'GUEST_CHECKOUT',
    LOGIN: 'LOGIN',
    NO_PREFERENCE: 'NO_PREFERENCE',
  };
  private readonly userAction: Record<string, string> = {
    PAY_NOW: 'PAY_NOW',
    CONTINUE: 'CONTINUE',
  };
  private readonly paymentMethodPreference: Record<string, string> = {
    IMMEDIATE_PAYMENT_REQUIRED: 'IMMEDIATE_PAYMENT_REQUIRED',
    DELAYED_PAYMENT: 'UNRESTRICTED',
  };
  private readonly paymentV2Events: string[] = [
    'PAYMENT.CAPTURE.DECLINED',
    'PAYMENT.CAPTURE.PENDING',
    'PAYMENT.CAPTURE.COMPLETED',
    'PAYMENT.CAPTURE.REFUNDED',
  ];
  private readonly shippingPreference: Record<string, string> = {
    NO_SHIPPING: 'NO_SHIPPING',
    GET_FROM_FILE: 'GET_FROM_FILE',
    SET_PROVIDED_ADDRESS: 'SET_PROVIDED_ADDRESS',
  };

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.clientId = this.configService.getOrThrow('PAYPAL_CLIENT_ID');
    this.clientSecret = this.configService.getOrThrow('PAYPAL_CLIENT_SECRET');
    this.baseUrl = new URL(
      '',
      this.configService.getOrThrow('PAYPAL_BASE_URL'),
    );
  }

  private async getAccessToken(): Promise<string> {
    const accessToken: string =
      await this.cacheManager.get(`PAYPAL_ACCESS_TOKEN`);
    if (accessToken) {
      this.logger.debug(`PAYPAL_ACCESS_TOKEN_CACHE: ${accessToken}`);
      return accessToken;
    }

    const encodedString: string = Buffer.from(
      `${this.clientId}:${this.clientSecret}`,
    ).toString('base64');

    const data: string = qs.stringify({
      grant_type: 'client_credentials',
    });

    const options: AxiosRequestConfig = {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${encodedString}`,
      },
    };

    this.baseUrl.pathname = this.endpoint.v2.getAccessToken;
    const response: AxiosResponse = await this.httpService.axiosRef.post(
      this.baseUrl.href,
      data,
      options,
    );

    this.logger.debug(response.data);

    await this.cacheManager.set(
      `PAYPAL_ACCESS_TOKEN`,
      response.data.access_token,
      this.accessTokenExpiration,
    );

    return response.data.access_token;
  }

  async createPayment(data: {
    amount: number;
    requestId: string;
    customerId: string;
    paymentMethod: PaymentMethod;
    description?: string;
    paymentType?: string;
    callbackUrl?: string;
  }): Promise<any> {
    const accessToken = await this.getAccessToken();
    this.baseUrl.pathname = this.endpoint.v2.createPayment;
    this.logger.debug(JSON.stringify(data));
    const orderRequest = {
      intent: this.intent.CAPTURE,
      payment_source: {
        paypal: {
          experience_context: {
            shipping_preference: this.shippingPreference.NO_SHIPPING,
            user_action: this.userAction.PAY_NOW,
            return_url: `${data.callbackUrl}?merchant_order_id=${data.requestId}&status=${GpayStatus.ORDER_SUCCESS}`,
            cancel_url: `${data.callbackUrl}?merchant_order_id=${data.requestId}&status=${GpayStatus.ORDER_CANCEL}`,
            landing_page: this.landingPage.GUEST_CHECKOUT,
            payment_method_preference:
              this.paymentMethodPreference.IMMEDIATE_PAYMENT_REQUIRED,
          },
        },
      },
      purchase_units: [
        {
          reference_id: data.requestId,
          invoice_id: data.requestId,
          description: data.description,
          amount: {
            currency_code: this.currency.USD,
            value: data.amount.toString(),
          },
        },
      ],
    };
    this.logger.debug(JSON.stringify(orderRequest));
    try {
      const response: AxiosResponse = await this.httpService.axiosRef.post(
        this.baseUrl.href,
        orderRequest,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
            'PayPal-Request-Id': randomUUID(),
          },
        },
      );
      this.logger.debug(response.data);
      return {
        bill_id: response.data.id,
        bill_url: response.data.links.find(
          (link: { href: string; rel: string; method: string }) =>
            link.rel === 'payer-action',
        )?.href,
      };
    } catch (error) {
      this.logger.error(error);
      throw error;
    }
  }

  async capturePayment(data: {
    token: string;
  }): Promise<ResponseCapturePayPalPayment> {
    const accessToken = await this.getAccessToken();
    this.baseUrl.pathname = this.endpoint.v2.capturePayment.replace(
      '{id}',
      data.token,
    );
    this.logger.debug(this.baseUrl.href);
    try {
      const response: AxiosResponse = await this.httpService.axiosRef.post(
        this.baseUrl.href,
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
            'PayPal-Request-Id': randomUUID(),
          },
        },
      );
      return response.data;
    } catch (error: any) {
      return error?.response?.data;
    }
  }

  async getPayment(orderId: string): Promise<any> {
    const accessToken = await this.getAccessToken();
    this.logger.debug(`PAYPAL_GET_PAYMENT: ${orderId} ${accessToken}`);
    this.baseUrl.pathname = this.endpoint.v2.getPayment.replace(
      '{id}',
      orderId,
    );
    try {
      const response: AxiosResponse = await this.httpService.axiosRef.get(
        this.baseUrl.href,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(JSON.stringify(error.response.data));
      throw error;
    }
  }

  async createRefund(data: CreatePayPalRefundRequest): Promise<AxiosResponse> {
    const accessToken: string = await this.getAccessToken();
    const { capture_id, ...bodyRequest } = data;
    this.baseUrl.pathname = this.endpoint.v2.createRefund.replace(
      '{capture_id}',
      capture_id,
    );
    try {
      const response: AxiosResponse = await this.httpService.axiosRef.post(
        this.baseUrl.href,
        bodyRequest,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
            'PayPal-Request-Id': randomUUID(),
          },
        },
      );
      return response;
    } catch (error: any) {
      this.logger.error(JSON.stringify(error.response.data));
      throw error;
    }
  }
}
