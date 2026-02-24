/* eslint-disable @typescript-eslint/no-unsafe-enum-comparison */
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentSuccessDto } from './dto/payment-success.dto';
import { PaymentSuccessResponse } from './dto/order.response';
import { FilterOrderDto } from './dto/filter-order.dto';
import { CreatePaypalRefundDto } from './dto/create-paypal-refund.dto';
import { GetRefundDto, RefundsResponseDto } from './dto/get-refund.dto';
import {
  GetCustomerOrderResponseDto,
  GetCustomerOrdersDto,
  GetOrderDetailResponseDto,
} from './dto/get-customer-order.dto';
import { EsimService } from '../esim/esim.service';
import { PaymentGatewayService } from '@/core/payment-gateway/payment-gateway.service';
import { OrderStatus } from '@/common/enums/order.enum';

import {
  GateWay,
  PaymentMethod,
  PaypalStatus,
  StatusGateway,
} from '@/common/enums/payment-config.enum';
import { Currency } from '@/common/enums/currency.enum';
import { AssignmentResponse } from '@/common/types/esim.type';
import { generateQRCode, generateQRListImage } from '@/utils/qrcode';
import { calculatePagination, generateCode } from '@/utils/helpers';
import { PaypalGateway } from '@/core/payment-gateway/impl/paypal.gateway';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { APP_ERRORS } from '@/common/constants/error-code.constant';
import { PrismaService } from '@/prisma/prisma.service';
import { CUSTOMER_STATUS } from '@/common/enums/user.enum';
import { SESService } from '@/core/mailer/ses.service';
import {
  PayPalRefundStatus,
  RefundMethod,
  RefundStatus,
} from '@/common/enums/refund.enum';
import { CreatePayPalRefundRequest } from '@/common/types/payment.type';
import { Prisma } from '@/prisma/generated/prisma/client';

const getCurrency: Record<PaymentMethod, Currency> = {
  [PaymentMethod.PAYPAL_CHECKOUT]: Currency.USD,
};

const getCurrencyOrder: Record<PaymentMethod, Currency> = {
  [PaymentMethod.PAYPAL_CHECKOUT]: Currency.USD,
};

const getGateway: Record<PaymentMethod, GateWay> = {
  [PaymentMethod.PAYPAL_CHECKOUT]: GateWay.PAYPAL,
};

type Attachment = {
  filename: string;
  content: Buffer;
  contentType: string;
  cid?: string;
};

type QrCode = {
  content: string;
  caption: string;
  subtext: string;
  qrCodeName: string;
  description: string;
};

const padZero = (num: number | string, length: number = 2) =>
  num.toString().padStart(length, '0');

const paypalRefundStatusMap = {
  [PayPalRefundStatus.COMPLETED as string]: RefundStatus.ORDER_SUCCESS,
  [PayPalRefundStatus.FAILED as string]: RefundStatus.ORDER_FAILED,
  [PayPalRefundStatus.PENDING as string]: RefundStatus.ORDER_PENDING,
  [PayPalRefundStatus.CANCELLED as string]: RefundStatus.ORDER_CANCEL,
};
const refundOrderMap = {
  [RefundStatus.ORDER_SUCCESS as string]: OrderStatus.ORDER_REFUND_SUCCESS,
  [RefundStatus.ORDER_FAILED as string]: OrderStatus.ORDER_REFUND_FAILED,
  [RefundStatus.ORDER_PROCESSING as string]:
    OrderStatus.ORDER_REFUND_PROCESSING,
  [RefundStatus.ORDER_PENDING as string]: OrderStatus.ORDER_REFUND_PENDING,
  [RefundStatus.ORDER_VERIFYING as string]: OrderStatus.ORDER_REFUND_VERIFYING,
  [RefundStatus.ORDER_CANCEL as string]: OrderStatus.ORDER_REFUND_CANCEL,
};
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private readonly callbackUrlWhitelist: string[];
  private readonly appEnvironment: string;
  constructor(
    private readonly paymentGatewayService: PaymentGatewayService,
    private readonly esimService: EsimService,
    private readonly databaseService: PrismaService,
    private readonly configService: ConfigService,
    private readonly mailerService: SESService,
    private readonly paypalGateway: PaypalGateway,
  ) {
    this.callbackUrlWhitelist = JSON.parse(
      this.configService.get('CALLBACK_URL_WHITELIST') || '[]',
    );
    this.appEnvironment = this.configService.getOrThrow('NODE_ENV');
  }

  private calculateExpiredTime(minutes: number = 30) {
    return new Date(Date.now() + minutes * 60000);
  }

  async create(createOrderDto: CreateOrderDto, user: UserDecoratorType) {
    const {
      orderItems,
      paymentMethod,
      customer: customerDto,
      callbackUrl,
    } = createOrderDto;

    try {
      const isCustomerAllowed = await this.databaseService.customer.findFirst({
        where: {
          userId: user?.id ?? null,
        },
      });
      if (
        !isCustomerAllowed ||
        (isCustomerAllowed &&
          isCustomerAllowed.statusPurchase !== CUSTOMER_STATUS.VERIFIED)
      ) {
        throw new BadRequestException({
          code: APP_ERRORS.PAYMENT.CUSTOMER_NOT_ALLOWED.code,
          message: `Your account is not allowed to make purchases. Please contact support.`,
        });
      }
      // Checking payment method is valid
      const paymentConfig =
        await this.databaseService.paymentConfig.findFirstOrThrow({
          where: {
            name: getGateway[paymentMethod],
            method: paymentMethod,
            currency: getCurrency[paymentMethod],
          },
        });

      if (paymentConfig.status !== (StatusGateway.ACTIVE as string)) {
        throw new BadRequestException({
          code: APP_ERRORS.PAYMENT.PAY_CONFIG_INACTIVE.code,
          message: `Payment method ${paymentMethod} is not active. Please choose another payment method.`,
        });
      }

      // Checking callback url is valid
      if (
        this.callbackUrlWhitelist.length &&
        !this.callbackUrlWhitelist.includes(callbackUrl)
      ) {
        throw new BadRequestException({
          code: APP_ERRORS.PAYMENT.PAY_CALLBACK_URL_INVALID.code,
          message: `Callback url ${callbackUrl} is not valid. Please contact support.`,
        });
      }

      let amount: number = 0;
      const orderItemsWithPrice: {
        bundle: string;
        quantity: number;
        price: number;
        description: string;
      }[] = [];

      // Get unique bundles to avoid duplicate API calls
      const uniqueBundles = [...new Set(orderItems.map((item) => item.bundle))];

      // Fetch all bundles in parallel
      const bundlePromises = uniqueBundles.map((bundle) =>
        this.esimService.getBundle(bundle).catch((error) => {
          this.logger.error(`Failed to fetch bundle ${bundle}:`, error);
          throw new BadRequestException(`Failed to fetch bundle ${bundle}`);
        }),
      );

      const bundles = await Promise.all(bundlePromises);

      // Create a map for quick lookup
      const bundleMap = new Map(
        uniqueBundles.map((bundle, index) => [bundle, bundles[index]]),
      );

      // Process order items with cached bundle data
      for (const item of orderItems) {
        const bundle = item.bundle;
        const quantity = item.quantity;
        const getBundle = bundleMap.get(bundle);

        if (!getBundle) {
          throw new NotFoundException(`Bundle ${bundle} not found`);
        }

        const bundleDesc = getBundle.description.split(',');
        amount += getBundle.price * quantity;
        orderItemsWithPrice.push({
          ...item,
          price: getBundle.price,
          description:
            `${bundleDesc[3]} eSIM -${bundleDesc[1]}, valid for${bundleDesc[2]} - ${getBundle.countries[0].country.iso}`.trim(),
        });
      }

      const minFee = paymentConfig.minFee.toNumber();
      const maxFee = paymentConfig.maxFee.toNumber();
      const feePercent = paymentConfig.feePercent.toNumber();
      const feeAmount: number = Math.max(
        minFee,
        Math.min(maxFee, amount * (feePercent / 100)),
      );

      const result = await this.databaseService.$transaction(
        async (session) => {
          const customer = await session.customer.update({
            where: {
              userId: user?.id ?? null,
            },
            data: { ...customerDto },
          });

          const totalAmount: number = amount + feeAmount;
          const expiredTime = this.calculateExpiredTime(); // 30 minutes from now

          const paymentData: any = {
            amount:
              paymentMethod === PaymentMethod.PAYPAL_CHECKOUT
                ? totalAmount
                : Math.round(totalAmount),
            description: `Buy ${orderItems.length} bundles`,
            customerId: customer.id,
            callbackUrl,
          };

          const prefix: string = this.appEnvironment.toUpperCase().slice(0, 2);
          const orderCode = generateCode(`AIF${prefix}`);
          // Create new order
          const order = await session.order.create({
            data: {
              code: orderCode,
              totalAmount: totalAmount,
              originalAmount: amount,
              feeAmount: feeAmount,
              description: paymentData.description,
              expiredTime: expiredTime,
              customer: {
                connect: { id: customer.id },
              },
              status: OrderStatus.ORDER_PENDING_PAYMENT,
              paymentConfig: {
                connect: { id: paymentConfig.id },
              },
              currency: getCurrencyOrder[paymentMethod],
              email: user?.email ?? null,
            },
          });

          paymentData.requestId = orderCode;
          const paymentResult: any =
            await this.paymentGatewayService.createPaymentStrategy(
              paymentMethod,
              paymentData,
            );

          // Update order with payment result
          await session.order.update({
            where: { id: order.id },
            data: {
              paymentUrl: paymentResult?.bill_url,
              paymentId: paymentResult?.bill_id,
              requestId: paymentData.requestId,
            },
          });

          // Create order items
          await session.orderItem.createMany({
            data: orderItemsWithPrice.map((item) => ({
              orderId: order.id,
              bundle: item.bundle,
              quantity: item.quantity,
              price: item.price,
              description: item.description,
            })),
          });
          if (paymentMethod === PaymentMethod.PAYPAL_CHECKOUT) {
            paymentResult.request_id = paymentData.requestId;
            paymentResult.total_amount = totalAmount;
          }

          this.logger.debug(JSON.stringify(paymentResult));
          return {
            ...paymentResult,
            expired_time: expiredTime,
            orderId: order.id,
          };
        },
      );
      delete result.signature;
      result.payment_method = paymentMethod;
      const data = {
        billId: result.bill_id,
        requestId: result.request_id,
        billUrl: result.bill_url,
        expiredTime: result.expired_time,
        paymentMethod: paymentMethod,
      };

      await this.transitionOrderStatus({
        orderId: result.orderId,
        toStatus: OrderStatus.ORDER_PENDING_PAYMENT,
        fromStatus: null,
        source: 'CREATE_ORDER',
        note: 'Order created and pending payment',
      });
      return {
        ...data,
        message: 'Create order success',
      };
    } catch (error: any) {
      this.logger.error(error);
      if (
        typeof error?.message !== 'string' &&
        JSON.parse(error?.message).meta.code === 31004
      ) {
        throw new BadRequestException(
          'Payment creation request failed. Please try again later.',
        );
      }
      throw error;
    }
  }

  private async sendMailDeliver(order: any, esim: any) {
    const orderItems = order.orderItems;
    const customerName: string = order.customer.fullName;
    const customerEmail: string = order.email;
    const customerAddress: string = order.customer.address;
    const customerPhone: string = order.customer.phone;
    const orderId: number = order.id;
    const orderRequestId: string = `#${order.requestId}`;
    const responseData: PaymentSuccessResponse[] = [];
    let orderReference: string = '';
    let esimName: string = '';
    const attachments: Attachment[] = [];
    const qrCodes: QrCode[] = [];
    if ('orderReference' in esim && this.appEnvironment === 'production') {
      orderReference = esim.orderReference;
      const assignments: AssignmentResponse[] =
        await this.esimService.getAssignments(orderReference);

      for (const assignment of assignments) {
        qrCodes.push({
          content: new URL(assignment.appleInstallUrl).searchParams.get(
            'carddata',
          ),
          caption: orderItems.find(
            (item: any) => item.bundle === assignment.bundle,
          )?.description,
          subtext: orderRequestId,
          qrCodeName: assignment.bundle,
          description: orderItems.find(
            (item: any) => item.bundle === assignment.bundle,
          )?.description,
        });
      }
    } else {
      this.logger.debug(`Preparing eSIM testing`);
      orderReference = `[TEST] ${randomUUID()}`;
      for (let i = 0; i < orderItems.length; i++) {
        for (let j = 0; j < orderItems[i].quantity; j++) {
          qrCodes.push({
            content: `[TEST] ${randomUUID()}`,
            caption: `[TEST] ${orderItems[i].description}`,
            subtext: orderRequestId,
            description: orderItems[i].description,
            qrCodeName: orderItems[i].bundle,
          });
        }
      }
    }

    const orderItemsUpdated = await this.databaseService.orderItem.updateMany({
      where: { orderId: orderId, orderReference: null },
      data: {
        orderReference,
      },
    });

    if (orderItemsUpdated.count !== orderItems.length) {
      throw new BadRequestException('Order items is not updated');
    }

    for (let i = 0; i < qrCodes.length; i++) {
      const { description, qrCodeName, ...rest } = qrCodes[i];
      const qrCodeBuffer =
        qrCodes.length > 1
          ? await generateQRListImage([rest])
          : await generateQRCode(rest.content);

      // Prepare attachments to send email
      attachments.push({
        filename: `${qrCodeName}.png`,
        content: qrCodeBuffer,
        contentType: 'image/png',
        cid: qrCodeName,
      });

      // Prepare response data to send to customer
      const [name, desc, iso] = description.split(' - ');
      esimName = name;
      responseData.push({
        name: name,
        qrcode: rest.content,
        desc: desc,
        countryCode: iso,
        orderRequestId: orderRequestId,
      });
    }
    // Send email to customer
    const emailContent = {
      customerName: customerName,
      qrCodeUrl: attachments.length > 1 ? '' : `cid:${attachments[0]?.cid}`,
      simName: esimName,
    };
    const now = new Date();
    const deliveryDate: string = `${padZero(now.getDate())}-${padZero(now.getMonth() + 1)}-${now.getFullYear()}`;

    this.logger.debug(`Sent email order ${orderRequestId} to ${customerEmail}`);
    try {
      await Promise.all([
        this.mailerService.sendEmailActivation(
          customerEmail,
          emailContent,
          attachments,
        ),
        this.mailerService.sendEmailOrderSuccess(customerEmail, {
          customerName: customerName,
          fullName: customerName,
          address: customerAddress,
          phoneNumber: customerPhone,
          deliveryDate: deliveryDate,
          orderId: order.requestId,
        }),
      ]);

      await this.transitionOrderStatus({
        orderId: order.id,
        toStatus: OrderStatus.ORDER_DELIVERED,
        fromStatus: OrderStatus.ORDER_BUY_ESIM_SUCCESS,
        source: 'SEND_MAIL_DELIVER',
        note: 'Order delivered and email sent to customer',
      });

      return responseData;
    } catch (error) {
      await this.transitionOrderStatus({
        orderId: order.id,
        toStatus: OrderStatus.ORDER_DELIVERED_FAILED,
        fromStatus: OrderStatus.ORDER_BUY_ESIM_SUCCESS,
        source: 'SEND_MAIL_DELIVER_FAILED',
        note: 'Failed to send delivery email to customer',
      });

      this.logger.error(
        `Failed to send email order ${orderRequestId} to ${customerEmail}`,
        error,
      );
      throw new BadRequestException({
        code: APP_ERRORS.ORDER.ORDER_MAIL_SEND_FAIL.code,
        message: APP_ERRORS.ORDER.ORDER_MAIL_SEND_FAIL.description,
      });
    }
  }

  async confirmAndDeliverOrder(orderId: number) {
    const fromStatus = OrderStatus.ORDER_PAYMENT_SUCCESS;
    const toStatus = OrderStatus.ORDER_BUY_ESIM_SUCCESS;
    const claimed = await this.databaseService.order.updateMany({
      where: {
        id: orderId,
        status: fromStatus,
      },
      data: {
        status: toStatus,
      },
    });

    if (claimed.count === 0) {
      this.logger.warn(`[FULFILLMENT] Order already processed: ${orderId}`);
      return null;
    }

    await this.transitionOrderStatus({
      orderId: orderId,
      toStatus: toStatus,
      fromStatus: fromStatus,
      source: 'CONFIRM_AND_DELIVER_ORDER',
      note: 'Order payment confirmed, proceeding to buy eSIM',
    });
    const order = await this.databaseService.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: true,
        customer: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    let esim;
    try {
      esim = await this.esimService.buy(
        order.orderItems.map((item) => ({
          bundle: item.bundle,
          quantity: item.quantity,
        })),
      );
    } catch (error) {
      this.logger.error(`[FULFILLMENT] Buy eSIM failed`, error);

      await this.transitionOrderStatus({
        orderId: order.id,
        toStatus: OrderStatus.ORDER_BUY_ESIM_FAILED,
        fromStatus: fromStatus,
        source: 'CONFIRM_AND_DELIVER_ORDER_BUY_ESIM_FAILED',
        note: 'Failed to buy eSIM for the order',
      });

      throw new BadRequestException({
        code: APP_ERRORS.ORDER.ORDER_BUY_ESIM_FAIL.code,
        message: APP_ERRORS.ORDER.ORDER_BUY_ESIM_FAIL.description,
      });
    }

    const result = await this.sendMailDeliver(order, esim);

    this.logger.log(`[FULFILLMENT] Order ${orderId} delivered`);
    return result;
  }

  async paymentSuccess({ orderId }: PaymentSuccessDto) {
    try {
      const order = await this.databaseService.order.findFirstOrThrow({
        where: { code: orderId },
        include: {
          customer: true,
          orderItems: true,
          paymentConfig: true,
        },
      });

      if (order.status !== OrderStatus.ORDER_PENDING_PAYMENT) {
        switch (order.status) {
          case OrderStatus.ORDER_PAYMENT_SUCCESS:
          case OrderStatus.ORDER_BUY_ESIM_SUCCESS:
          case OrderStatus.ORDER_DELIVERED:
            throw new BadRequestException({
              code: APP_ERRORS.ORDER.ORDER_ALREADY_PAID.code,
              message: APP_ERRORS.ORDER.ORDER_ALREADY_PAID.description,
            });

          case OrderStatus.ORDER_VERIFYING_PAYMENT:
            return { message: 'Payment is verifying, please wait' };

          case OrderStatus.ORDER_EXPIRED_PAYMENT:
            throw new BadRequestException({
              code: APP_ERRORS.ORDER.ORDER_PAYMENT_EXPIRED.code,
              message: APP_ERRORS.ORDER.ORDER_PAYMENT_EXPIRED.description,
            });

          default:
            throw new BadRequestException({
              code: APP_ERRORS.ORDER.ORDER_STATUS_INVALID.code,
              message: APP_ERRORS.ORDER.ORDER_STATUS_INVALID.description,
            });
        }
      }
      const paypalOrder = await this.paypalGateway.getPayment(order.paymentId);
      if (
        paypalOrder.status === PaypalStatus.PAYER_ACTION_REQUIRED ||
        paypalOrder.status === PaypalStatus.CREATED
      ) {
        return {
          message: 'Please complete the payment action required by PayPal',
          billUrl: order.paymentUrl,
        };
      }

      // await this.databaseService.order.update({
      //   where: { id: order.id },
      //   data: {
      //     status: OrderStatus.ORDER_VERIFYING_PAYMENT,
      //   },
      // });
      await this.transitionOrderStatus({
        orderId: order.id,
        toStatus: OrderStatus.ORDER_VERIFYING_PAYMENT,
        fromStatus: OrderStatus.ORDER_PENDING_PAYMENT,
        source: 'PAYMENT_SUCCESS_METHOD',
        note: 'Order payment is being verified',
      });
      try {
        const paymentResult = await this.paypalGateway.capturePayment({
          token: order.paymentId,
        });
        console.log('paymentResult: ', paymentResult);
        console.log(
          'paymentResult purchase_units: ',
          paymentResult.purchase_units[0],
        );

        const capture =
          paymentResult?.purchase_units?.[0]?.payments?.captures?.[0];

        if (
          paymentResult.status === PaypalStatus.COMPLETED &&
          capture?.status === PaypalStatus.COMPLETED
        ) {
          await Promise.all([
            this.databaseService.order.update({
              where: { id: order.id },
              data: {
                providerTransactionId: capture.id,
              },
            }),
            this.transitionOrderStatus({
              orderId: order.id,
              toStatus: OrderStatus.ORDER_PAYMENT_SUCCESS,
              fromStatus: OrderStatus.ORDER_VERIFYING_PAYMENT,
              source: 'PAYMENT_SUCCESS_METHOD_CAPTURE_COMPLETED',
              note: 'Order payment captured successfully',
            }),
          ]);

          const result = await this.confirmAndDeliverOrder(order.id);
          return {
            items: result,
          };
        }

        return {
          message: 'Payment is processing, please wait',
        };
      } catch (error) {
        this.logger.warn(
          `[PAYMENT_SUCCESS] Capture failed, waiting for webhook`,
          error,
        );

        return {
          message: 'Payment is verifying, please check email shortly',
        };
      }
    } catch (error) {
      throw error;
    }
  }

  async reconcilingOrders() {
    const orders = await this.databaseService.order.findMany({
      where: {
        status: {
          in: [
            OrderStatus.ORDER_PENDING_PAYMENT,
            OrderStatus.ORDER_VERIFYING_PAYMENT,
          ],
        },
        paymentId: { not: null },
        expiredTime: { lt: new Date().toISOString() },
      },
    });

    for (const order of orders) {
      try {
        const paypalOrder = await this.paypalGateway.getPayment(
          order.paymentId,
        );

        this.logger.debug(
          `Reconciling order ${order.code} with PayPal status: ${paypalOrder.status}`,
        );
        if (paypalOrder.status === PaypalStatus.COMPLETED) {
          this.logger.debug(
            `Order ${order.code} is completed but not updated, updating status`,
          );
          await this.transitionOrderStatus({
            orderId: order.id,
            toStatus: OrderStatus.ORDER_PAYMENT_SUCCESS,
            fromStatus: order.status as OrderStatus,
            source: 'RECONCILE_ORDER_COMPLETED',
            note: 'Order payment completed during reconciliation',
          });

          await this.confirmAndDeliverOrder(order.id);
          continue;
        }

        if (paypalOrder.status === PaypalStatus.APPROVED) {
          this.logger.debug(
            `Order ${order.code} is approved but not captured, trying to capture`,
          );

          await this.transitionOrderStatus({
            orderId: order.id,
            toStatus: OrderStatus.ORDER_VERIFYING_PAYMENT,
            fromStatus: order.status as OrderStatus,
            source: 'RECONCILE_ORDER_APPROVED',
            note: 'Order payment approved during reconciliation, trying to capture',
          });

          try {
            const capture = await this.paypalGateway.capturePayment({
              token: order.paymentId,
            });

            if (capture.status === PaypalStatus.COMPLETED) {
              await Promise.all([
                this.transitionOrderStatus({
                  orderId: order.id,
                  toStatus: OrderStatus.ORDER_PAYMENT_SUCCESS,
                  fromStatus: OrderStatus.ORDER_VERIFYING_PAYMENT,
                  source: 'RECONCILE_ORDER_CAPTURE_COMPLETED',
                  note: 'Order payment captured successfully during reconciliation',
                }),
                this.databaseService.order.update({
                  where: { id: order.id },
                  data: {
                    providerTransactionId: capture.id,
                  },
                }),
              ]);
              await this.confirmAndDeliverOrder(order.id);
            }
          } catch {
            this.logger.warn(
              `Capture failed for order ${order.code}, will retry`,
            );
          }
          continue;
        }

        if (
          paypalOrder.status === PaypalStatus.CREATED ||
          paypalOrder.status === PaypalStatus.PAYER_ACTION_REQUIRED
        ) {
          this.logger.debug(
            `Order ${order.code} is not paid and expired, canceling order`,
          );
          // await this.databaseService.order.update({
          //   where: { id: order.id },
          //   data: { status: OrderStatus.ORDER_EXPIRED_PAYMENT },
          // });
          await this.transitionOrderStatus({
            orderId: order.id,
            toStatus: OrderStatus.ORDER_EXPIRED_PAYMENT,
            fromStatus: order.status as OrderStatus,
            source: 'RECONCILE_ORDER_EXPIRED',
            note: 'Order payment expired during reconciliation',
          });

          this.logger.log(`Order ${order.code} expired and canceled`);
        }
      } catch (error) {
        if (error.response.data.name === 'RESOURCE_NOT_FOUND') {
          this.logger.debug(
            `Order ${order.code} payment not found in PayPal, marking as expired`,
          );
          await this.transitionOrderStatus({
            orderId: order.id,
            toStatus: OrderStatus.ORDER_EXPIRED_PAYMENT,
            fromStatus: order.status as OrderStatus,
            source: 'RECONCILE_ORDER_EXPIRED',
            note: 'Order payment expired during reconciliation',
          });
        } else {
          this.logger.error(`Reconcile failed for order ${order.code}`, error);
          throw error;
        }
      }
    }
  }

  async getCustomerOrders(customerId: string, query: GetCustomerOrdersDto) {
    const { page, pageSize, status, from, to, search } = query;
    const { skip, limit } = calculatePagination(page, pageSize);
    const whereConditions: any = {
      customerId,
    };

    try {
      if (status) {
        whereConditions.status = status;
      }
      if (from) {
        whereConditions.createdAt = {
          ...whereConditions.createdAt,
          gte: new Date(from),
        };
      }
      if (to) {
        whereConditions.createdAt = {
          ...whereConditions.createdAt,
          lte: new Date(to),
        };
      }
      if (search) {
        whereConditions.OR = [
          {
            code: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            paymentId: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ];
      }

      const [orders, total] = await this.databaseService.$transaction([
        this.databaseService.order.findMany({
          where: whereConditions,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: {
                id: true,
                fullName: true,
                code: true,
              },
            },
            orderItems: true,
            paymentConfig: {
              select: {
                name: true,
                method: true,
                currency: true,
              },
            },
          },
        }),
        this.databaseService.order.count({
          where: whereConditions,
        }),
      ]);

      const data = orders.map(
        (order) => new GetCustomerOrderResponseDto(order),
      );
      return {
        items: data,
        total,
        page,
        pageSize,
      };
    } catch (error) {
      throw error;
    }
  }

  async getHistoryOrders({
    from,
    to,
    status,
    search,
    page,
    pageSize,
  }: FilterOrderDto) {
    try {
      const { skip, limit } = calculatePagination(page, pageSize);
      const whereConditions: any = {};
      if (from || to) {
        whereConditions.createdAt = {};
        if (from) {
          const fromDate = new Date(from);
          fromDate.setHours(0, 0, 0, 0);
          whereConditions.createdAt.gte = fromDate;
        }
        if (to) {
          const toDate = new Date(to);
          toDate.setHours(23, 59, 59, 999);
          whereConditions.createdAt.lte = toDate;
        }
      }
      if (status) {
        whereConditions.status = status;
      }
      if (search) {
        whereConditions.OR = [
          {
            customer: {
              fullName: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
          {
            customer: {
              code: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
          {
            customer: {
              phone: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
          {
            email: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            code: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            paymentId: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ];
      }
      const [orders, total] = await this.databaseService.$transaction([
        this.databaseService.order.findMany({
          where: whereConditions,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: {
                id: true,
                fullName: true,
                code: true,
              },
            },
            orderItems: true,
            paymentConfig: {
              select: {
                name: true,
                method: true,
                currency: true,
              },
            },
          },
        }),
        this.databaseService.order.count({
          where: whereConditions,
        }),
      ]);

      const data = orders.map(
        (order) => new GetCustomerOrderResponseDto(order),
      );
      return {
        items: data,
        total,
        page,
        pageSize,
      };
    } catch (error) {
      throw error;
    }
  }

  async getOrder(id: number) {
    try {
      const order = await this.databaseService.order.findUniqueOrThrow({
        where: { id },
        include: {
          customer: {
            select: {
              id: true,
              fullName: true,
              code: true,
              phone: true,
              address: true,
              country: true,
              user: {
                select: {
                  email: true,
                },
              },
            },
          },
          orderItems: true,
          paymentConfig: {
            select: {
              name: true,
              method: true,
              currency: true,
            },
          },
        },
      });
      return new GetOrderDetailResponseDto(order);
    } catch (error) {
      throw error;
    }
  }

  async transitionOrderStatus(params: {
    orderId: number;
    toStatus: OrderStatus;
    fromStatus?: OrderStatus;
    source: string;
    note?: string;
  }) {
    const { orderId, toStatus, fromStatus, source, note } = params;
    try {
      await this.databaseService.$transaction(async (session) => {
        const order = await session.order.findUnique({
          where: { id: orderId },
        });
        if (!order) {
          return;
        }
        const fromStatusValue =
          typeof fromStatus !== 'undefined'
            ? fromStatus
            : (order.status ?? null);
        if (fromStatusValue === toStatus) {
          return;
        }

        await session.order.update({
          where: { id: orderId },
          data: {
            status: toStatus,
          },
        });

        await session.orderStatusHistory.create({
          data: {
            order: {
              connect: { id: orderId },
            },
            fromStatus: fromStatusValue,
            toStatus: toStatus,
            source,
            note,
          },
        });
      });
    } catch (error) {
      this.logger.error(
        `Failed to add history status for order ${orderId}`,
        error,
      );
    }
  }

  async getOrderStatusHistory(orderId: number) {
    try {
      const history = await this.databaseService.orderStatusHistory.findMany({
        where: { orderId },
        orderBy: { createdAt: 'asc' },
      });
      return history;
    } catch (error) {
      throw error;
    }
  }

  async createRefundPaypal(
    createRefundDto: CreatePaypalRefundDto,
    userInfo: UserDecoratorType,
  ) {
    try {
      const { orderCode, reason } = createRefundDto;
      const { id: userId } = userInfo;
      if (!userId) {
        throw new BadRequestException('You are not allowed to create refund');
      }

      // Tìm order theo orderId và không tồn tại trong refund hoặc tồn tại trong refund nhưng transferStatus khác ORDER_SUCCESS
      const order = await this.databaseService.order.findFirstOrThrow({
        where: {
          code: orderCode,
          status: OrderStatus.ORDER_BUY_ESIM_FAILED,
          NOT: {
            refund: {
              some: {
                transferStatus: RefundStatus.ORDER_SUCCESS,
              },
            },
          },
        },
        include: {
          paymentConfig: true,
        },
      });
      const paypalRefundData: CreatePayPalRefundRequest = {
        amount: {
          currency_code: order.currency,
          value: order.totalAmount.toString(),
        },
        note_to_payer: reason || `Refund for order ${order.requestId}`,
        invoice_id: order.requestId,
        capture_id: order.providerTransactionId,
      };
      const refund = await this.databaseService.refund.create({
        data: {
          code: generateCode('RFND'),
          order: {
            connect: { id: order.id },
          },
          amount: order.totalAmount,
          currency: order.currency,
          user: {
            connect: { id: userId },
          },
          paymentConfig: {
            connect: { id: order.paymentConfig.id },
          },
          message: paypalRefundData.note_to_payer,
          refundMethod: RefundMethod.PAYPAL_REFUND,
          reason: reason,
          transferStatus: RefundStatus.ORDER_PENDING,
        },
      });

      const { data: paypalData } =
        await this.paypalGateway.createRefund(paypalRefundData);
      const updatedData: any = {
        providerTransactionId: paypalData.id,
        transferStatus:
          paypalRefundStatusMap[paypalData.status as PayPalRefundStatus],
        transferCreatedTime: paypalData.create_time,
        transferStatusUpdatedTime: paypalData.update_time,
        transferStatusUpdatedBy: userId,
      };
      if (paypalData?.acquirer_reference_number) {
        updatedData.transferId = paypalData.acquirer_reference_number;
      }
      await this.databaseService.$transaction(async (session) => {
        await Promise.all([
          session.refund.update({
            where: { id: refund.id },
            data: updatedData,
          }),
          session.order.update({
            where: { id: order.id },
            data: {
              status:
                refundOrderMap[updatedData.transferStatus as RefundStatus],
            },
          }),
        ]);
        this.logger.debug(JSON.stringify(paypalData));
      });
      await this.transitionOrderStatus({
        orderId: order.id,
        toStatus: refundOrderMap[updatedData.transferStatus as RefundStatus],
        fromStatus: order.status as OrderStatus,
        source: 'CREATE_REFUND_PAYPAL',
        note: `Order refunded with status ${updatedData.transferStatus}`,
      });
      return {
        orderCode: order.code,
        message: `Refund created successfully`,
      };
    } catch (e: any) {
      this.logger.error(e);
      if (e.code === 'P2025') {
        throw new NotFoundException('Order not found or already refunded');
      }
      await Promise.all([
        this.databaseService.refund.updateMany({
          where: {
            order: {
              code: createRefundDto.orderCode,
            },
            transferStatus: RefundStatus.ORDER_PENDING,
          },
          data: {
            transferStatus: RefundStatus.ORDER_FAILED,
            transferStatusUpdatedTime: new Date().toISOString(),
            message: `Refund failed: ${e.message || 'Unknown error'}`,
          },
        }),
        this.databaseService.order.updateMany({
          where: {
            code: createRefundDto.orderCode,
          },
          data: {
            status: OrderStatus.ORDER_REFUND_FAILED,
          },
        }),
      ]);
      throw new BadRequestException('Failed to create refund');
    }
  }

  async getRefunds(query: GetRefundDto) {
    const { page, pageSize, status, search, from, to } = query;
    const where: Prisma.RefundWhereInput = {
      transferStatus: {
        in: status,
        mode: 'insensitive',
      },
      OR: [
        {
          order: {
            code: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          order: {
            customer: {
              fullName: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          order: {
            customer: {
              user: {
                email: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
        },
      ],
    };
    if (from || to) {
      where.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        fromDate.setHours(0, 0, 0, 0);
        where.createdAt.gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = toDate;
      }
    }
    const { skip, limit } = calculatePagination(page, pageSize);
    const [refunds, total] = await Promise.all([
      this.databaseService.refund.findMany({
        where,
        take: limit,
        skip: skip,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              code: true,
            },
          },
          order: {
            select: {
              code: true,
              paymentId: true,
              requestId: true,
              customer: {
                select: {
                  id: true,
                  fullName: true,
                  code: true,
                  user: {
                    select: {
                      id: true,
                      email: true,
                      code: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.databaseService.refund.count({ where }),
    ]);

    return {
      message: 'Refunds fetched successfully',
      items: refunds.map((refund) => new RefundsResponseDto(refund)),
      total,
      page,
      pageSize,
    };
  }
}
