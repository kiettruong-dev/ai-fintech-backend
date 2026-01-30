import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crc32 from 'buffer-crc32';
import { readFile, writeFile } from 'fs/promises';
import { createVerify } from 'crypto';
// import { GpayGateway } from '@/core/payment-gateway/impl/gpay.gateway';
import { OrderStatus } from '@/common/enums/order.enum';
import { PrismaService } from '@/prisma/prisma.service';
import { OrdersService } from '@/apis/orders/orders.service';
// import { GpayStatus } from '@/common/enums/payment-config.enum';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private readonly paypalWebhookId: string;
  constructor(
    // private readonly gpayGateway: GpayGateway,
    private readonly databaseService: PrismaService,
    private readonly configService: ConfigService,
    private readonly orderService: OrdersService,
  ) {
    this.paypalWebhookId =
      this.configService.getOrThrow<string>('PAYPAL_WEBHOOK_ID');
  }

  // async handleGpayWebhook(body: {
  //   merchant_order_id: string;
  //   gpay_trans_id: string;
  //   gpay_bill_id: string;
  //   status: string;
  //   embed_data: string;
  //   user_payment_method: string;
  //   signature: string;
  // }): Promise<any> {
  //   const {
  //     merchant_order_id,
  //     gpay_trans_id,
  //     gpay_bill_id,
  //     status: gpayStatus,
  //     embed_data,
  //     user_payment_method,
  //     signature,
  //   } = body;
  //   const signData = `merchant_order_id=${merchant_order_id}&gpay_trans_id=${gpay_trans_id}&gpay_bill_id=${gpay_bill_id}&status=${gpayStatus}&embed_data=${embed_data}&user_payment_method=${user_payment_method}`;
  //   const isVerified = this.gpayGateway.verifySignature(signData, signature);

  //   if (!isVerified) {
  //     throw new BadRequestException('Signature verification failed');
  //   }

  //   const filter: any = {
  //     requestId: merchant_order_id,
  //     paymentId: gpay_bill_id,
  //     OR: [
  //       {
  //         status: OrderStatus.ORDER_PENDING_PAYMENT,
  //       },
  //       {
  //         status: OrderStatus.ORDER_VERIFYING_PAYMENT,
  //       },
  //     ],
  //   };

  //   try {
  //     const order = await this.databaseService.order.findFirstOrThrow({
  //       where: filter,
  //     });
  //     if (gpayStatus === (GpayStatus.ORDER_SUCCESS as string)) {
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_PAYMENT_SUCCESS,
  //           gpayTransId: gpay_trans_id,
  //         },
  //       });
  //     } else if (gpayStatus === (GpayStatus.ORDER_FAILED as string)) {
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_FAILED_PAYMENT,
  //           gpayTransId: gpay_trans_id,
  //         },
  //       });
  //     } else if (gpayStatus === (GpayStatus.ORDER_CANCEL as string)) {
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_CANCEL_PAYMENT,
  //           gpayTransId: gpay_trans_id,
  //         },
  //       });
  //     } else if (gpayStatus === (GpayStatus.ORDER_VERIFYING as string)) {
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_VERIFYING_PAYMENT,
  //           gpayTransId: gpay_trans_id,
  //         },
  //       });
  //     } else {
  //       this.logger.error(JSON.stringify(body));
  //       throw new BadRequestException('Invalid status');
  //     }
  //     return { message: 'OK' };
  //   } catch (error: any) {
  //     this.logger.error(JSON.stringify(error));
  //     if (error.code === 'P2025') {
  //       throw new BadRequestException({
  //         message: `Not found ${merchant_order_id}`,
  //       });
  //     }
  //     throw error;
  //   }
  // }

  async downloadAndCachePaypalCert(url: string, cacheKey?: string) {
    const CACHE_DIR: string = '.';
    if (!cacheKey) {
      cacheKey = url.replace(/\W+/g, '-');
    }
    const filePath = `${CACHE_DIR}/${cacheKey}`;

    try {
      // Check if cached file exists
      const cachedData = await readFile(filePath, 'utf-8');
      if (cachedData) {
        return cachedData;
      }
    } catch (error: any) {
      this.logger.debug(error.message);
      // Download the file if not cached
      const response = await fetch(url);
      const data = await response.text();
      await writeFile(filePath, data);
      return data;
    }
  }

  async verifyPayPalSignature(event: any, headers: any): Promise<boolean> {
    const transmissionId = headers['paypal-transmission-id'];
    const timeStamp = headers['paypal-transmission-time'];
    const crc = parseInt('0x' + crc32(JSON.stringify(event)).toString('hex'));
    const message = `${transmissionId}|${timeStamp}|${this.paypalWebhookId}|${crc}`;
    this.logger.debug(`Original signed message ${message}`);
    const certPem = await this.downloadAndCachePaypalCert(
      headers['paypal-cert-url'],
    );
    const signatureBuffer = Buffer.from(
      headers['paypal-transmission-sig'],
      'base64',
    );
    const verifier = createVerify('SHA256');
    verifier.update(message);
    return verifier.verify(certPem, signatureBuffer);
  }

  async handlePaypalWebhook(body: any, headers: any): Promise<any> {
    const isVerified = await this.verifyPayPalSignature(body, headers);
    if (!isVerified) {
      throw new BadRequestException('Signature verification failed');
    }
    this.logger.debug(JSON.stringify(body));
    const capture = body.resource;
    const orderId = capture.invoice_id;
    const where: any = {
      requestId: orderId,
      status: {
        in: [
          OrderStatus.ORDER_PENDING_PAYMENT,
          OrderStatus.ORDER_VERIFYING_PAYMENT,
        ],
      },
    };
    const order = await this.databaseService.order.findFirst({
      where,
    });
    if (!order) {
      this.logger.debug(`Order not found or already processed: ${orderId}`);
      return { message: 'OK' };
    }
    console.log('body.event_type: ', body.event_type);
    if (body.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.databaseService.order.update({
        where: { ...where, id: order.id },
        data: {
          status: OrderStatus.ORDER_PAYMENT_SUCCESS,
        },
      });
      await this.orderService.confirmAndDeliverOrder(order.code);
      return { message: 'OK' };
    }
    if (
      body.event_type === 'PAYMENT.CAPTURE.DENIED' ||
      body.event_type === 'PAYMENT.CAPTURE.DECLINED'
    ) {
      await this.databaseService.order.update({
        where: { ...where, id: order.id },
        data: {
          status: OrderStatus.ORDER_FAILED_PAYMENT,
        },
      });
      return { message: 'OK' };
    }
    return { message: 'OK' };
  }
}
