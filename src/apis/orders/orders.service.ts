/* eslint-disable @typescript-eslint/no-unsafe-enum-comparison */
import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentSuccessDto } from './dto/payment-success.dto';
import {
  OrderCreationResponse,
  PaymentSuccessResponse,
} from './dto/order.response';
import { FilterOrderDto } from './dto/filter-order.dto';
import { GetCustomerOrdersDto, Site } from './dto/get-customer-order.dto';
import { EsimService } from '../esim/esim.service';
import { PaymentGatewayService } from '@/core/payment-gateway/payment-gateway.service';
import { OrderStatus } from '@/common/enums/order.enum';
// import { MailerService } from '@/core/mailer/mailer.interface';
// import { MAILER_SERVICE } from '@/core/mailer/mailer.provider';
import { AppResponse, AppResponseWithPagination } from '@/common/app-response';

import {
  GateWay,
  PaymentMethod,
  PaypalStatus,
  StatusGateway,
} from '@/common/enums/payment-config.enum';
import { Currency } from '@/common/enums/currency.enum';
import {
  AssignmentResponse,
  OrderBodyResponseWithTransaction,
  OrderBodyResponseWithValidate,
} from '@/common/types/esim.type';
import { generateQRCode, generateQRListImage } from '@/utils/qrcode';
import {
  calculatePagination,
  generateCode,
  getDomainFromHeaders,
} from '@/utils/helpers';
import { PaypalGateway } from '@/core/payment-gateway/impl/paypal.gateway';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { APP_ERRORS } from '@/common/constants/error-code.constant';
import { PrismaService } from '@/prisma/prisma.service';
import { CUSTOMER_STATUS } from '@/common/enums/user.enum';
import { SESService } from '@/core/mailer/ses.service';

const getCurrency: Record<PaymentMethod, Currency> = {
  [PaymentMethod.PAYPAL_CHECKOUT]: Currency.USD,
};

const getCurrencyOrder: Record<PaymentMethod, Currency> = {
  [PaymentMethod.PAYPAL_CHECKOUT]: Currency.USD,
};

const getBaseCurrency: Record<PaymentMethod, Currency> = {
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
    // @Inject(MAILER_SERVICE)
    private readonly mailerService: SESService,
    private readonly paypalGateway: PaypalGateway,
  ) {
    this.callbackUrlWhitelist = JSON.parse(
      this.configService.get('CALLBACK_URL_WHITELIST') || '[]',
    );
    this.appEnvironment = this.configService.getOrThrow('NODE_ENV');
  }

  private generateRequestId(orderId: string): string {
    const prefix: string = this.appEnvironment.toUpperCase().slice(0, 2);
    const now = new Date();
    const formattedDate = `${now.getFullYear()}${padZero(now.getMonth() + 1)}${padZero(now.getDate())}`;
    return `AIF${prefix}`;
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
          return paymentResult;
        },
      );
      delete result.signature;
      result.payment_method = paymentMethod;
      return {
        ...result,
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

  // async paymentSuccess(
  //   dto: PaymentSuccessDto,
  // ): Promise<AppResponse<PaymentSuccessResponse[]>> {
  //   try {
  //     this.logger.debug(JSON.stringify(dto));
  //     const order = await this.databaseService.order.findFirstOrThrow({
  //       where: {
  //         requestId: dto.merchantOrderId,
  //       },
  //       include: {
  //         customer: true,
  //         orderItems: true,
  //         paymentConfig: true,
  //       },
  //     });
  //     if (
  //       order.status === (OrderStatus.ORDER_PENDING_PAYMENT as string) &&
  //       order.paymentConfig.name === (GateWay.PAYPAL as string) &&
  //       order.paymentConfig.method === (PaymentMethod.PAYPAL_CHECKOUT as string)
  //     ) {
  //       this.logger.debug('Capture paypal payment');
  //       const paymentResult = await this.paypalGateway.capturePayment({
  //         token: order.paymentId,
  //       });
  //       this.logger.debug(JSON.stringify(paymentResult));
  //       if (paymentResult?.status === PaypalStatus.COMPLETED) {
  //         const capture = paymentResult.purchase_units[0].payments.captures[0];
  //         if (capture.status === PaypalStatus.COMPLETED) {
  //           await this.databaseService.order.update({
  //             where: { id: order.id },
  //             data: {
  //               status: OrderStatus.ORDER_PAYMENT_SUCCESS,
  //             },
  //           });
  //           order.status = OrderStatus.ORDER_PAYMENT_SUCCESS;
  //         }
  //       } else if (
  //         paymentResult?.details[0]?.issue ===
  //         (PaypalStatus.ORDER_NOT_APPROVED as string)
  //       ) {
  //         await this.databaseService.order.update({
  //           where: { id: order.id },
  //           data: {
  //             status: OrderStatus.ORDER_FAILED_PAYMENT,
  //           },
  //         });
  //         throw new BadRequestException(
  //           'Paypal payment is cancelled. Please try again.',
  //         );
  //       }
  //     }

  //     if (
  //       order.status !== (OrderStatus.ORDER_PAYMENT_SUCCESS as string) ||
  //       order.status === (OrderStatus.ORDER_DELIVERED as string) ||
  //       order.status === (OrderStatus.ORDER_SUCCESS as string)
  //     ) {
  //       throw new BadRequestException(
  //         'Order is paid yet or order is delivered yet',
  //       );
  //     }

  //     if (order.status === (OrderStatus.ORDER_BUY_ESIM_SUCCESS as string)) {
  //       throw new BadRequestException(
  //         'Order is buy eSIM success. Please contact support.',
  //       );
  //     }

  //     const customerName: string = order.customer.fullName;
  //     const customerEmail: string = order.email;
  //     const customerAddress: string = order.customer.address;
  //     const customerPhone: string = order.customer.phone;
  //     const orderItems = order.orderItems;
  //     const orderId: number = order.id;
  //     const orderRequestId: string = `#${order.requestId}`;
  //     const responseData: PaymentSuccessResponse[] = [];
  //     let orderReference: string = '';
  //     let esimName: string = '';
  //     const attachments: Attachment[] = [];
  //     const qrCodes: QrCode[] = [];

  //     // Buy eSIM
  //     let esim:
  //       | OrderBodyResponseWithTransaction
  //       | OrderBodyResponseWithValidate;
  //     try {
  //       esim = await this.esimService.buy(
  //         orderItems.map((item) => ({
  //           bundle: item.bundle,
  //           quantity: item.quantity,
  //         })),
  //       );
  //       // TODO Update status to success
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_BUY_ESIM_SUCCESS,
  //         },
  //       });
  //     } catch (error) {
  //       this.logger.error(`Failed to buy eSIM:`, error);
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_BUY_ESIM_FAILED,
  //         },
  //       });
  //       throw new BadRequestException('Failed to buy eSIM');
  //     }

  //     if ('orderReference' in esim && this.appEnvironment === 'production') {
  //       orderReference = esim.orderReference;
  //       const assignments: AssignmentResponse[] =
  //         await this.esimService.getAssignments(orderReference);

  //       for (const assignment of assignments) {
  //         qrCodes.push({
  //           content: new URL(assignment.appleInstallUrl).searchParams.get(
  //             'carddata',
  //           ),
  //           caption: orderItems.find(
  //             (item) => item.bundle === assignment.bundle,
  //           )?.description,
  //           subtext: orderRequestId,
  //           qrCodeName: assignment.bundle,
  //           description: orderItems.find(
  //             (item) => item.bundle === assignment.bundle,
  //           )?.description,
  //         });
  //       }
  //     } else {
  //       this.logger.debug(`Preparing eSIM testing`);
  //       orderReference = `[TEST] ${randomUUID()}`;
  //       for (let i = 0; i < orderItems.length; i++) {
  //         for (let j = 0; j < orderItems[i].quantity; j++) {
  //           qrCodes.push({
  //             content: `[TEST] ${randomUUID()}`,
  //             caption: `[TEST] ${orderItems[i].description}`,
  //             subtext: orderRequestId,
  //             description: orderItems[i].description,
  //             qrCodeName: orderItems[i].bundle,
  //           });
  //         }
  //       }
  //     }

  //     const orderItemsUpdated = await this.databaseService.orderItem.updateMany(
  //       {
  //         where: { orderId: orderId, orderReference: null },
  //         data: {
  //           orderReference,
  //         },
  //       },
  //     );

  //     if (orderItemsUpdated.count !== orderItems.length) {
  //       throw new BadRequestException('Order items is not updated');
  //     }

  //     for (let i = 0; i < qrCodes.length; i++) {
  //       const { description, qrCodeName, ...rest } = qrCodes[i];
  //       const qrCodeBuffer =
  //         qrCodes.length > 1
  //           ? await generateQRListImage([rest])
  //           : await generateQRCode(rest.content);

  //       // Prepare attachments to send email
  //       attachments.push({
  //         filename: `${qrCodeName}.png`,
  //         content: qrCodeBuffer,
  //         contentType: 'image/png',
  //         cid: qrCodeName,
  //       });

  //       // Prepare response data to send to customer
  //       const [name, desc, iso] = description.split(' - ');
  //       esimName = name;
  //       responseData.push({
  //         name: name,
  //         qrcode: rest.content,
  //         desc: desc,
  //         countryCode: iso,
  //         orderRequestId: orderRequestId,
  //       });
  //     }

  //     const emailContent = {
  //       customerName: customerName,
  //       qrCodeUrl: attachments.length > 1 ? '' : `cid:${attachments[0]?.cid}`,
  //       simName: esimName,
  //     };
  //     const now = new Date();
  //     const deliveryDate: string = `${padZero(now.getDate())}-${padZero(now.getMonth() + 1)}-${now.getFullYear()}`;

  //     this.logger.debug(
  //       `Sent email order ${orderRequestId} to ${customerEmail}`,
  //     );
  //     try {
  //       await Promise.all([
  //         this.mailerService.sendEmailActivation(
  //           customerEmail,
  //           emailContent,
  //           attachments,
  //         ),
  //         this.mailerService.sendEmailOrderSuccess(customerEmail, {
  //           customerName: customerName,
  //           fullName: customerName,
  //           address: customerAddress,
  //           phoneNumber: customerPhone,
  //           deliveryDate: deliveryDate,
  //           orderId: order.requestId,
  //         }),
  //       ]);
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_DELIVERED,
  //         },
  //       });
  //     } catch (error) {
  //       await this.databaseService.order.update({
  //         where: { id: order.id },
  //         data: {
  //           status: OrderStatus.ORDER_DELIVERED_FAILED,
  //         },
  //       });
  //       this.logger.error(
  //         `Failed to send email order ${orderRequestId} to ${customerEmail}`,
  //         error,
  //       );
  //     }

  //     return new AppResponse({
  //       data: responseData,
  //       message: 'Payment success',
  //       statusCode: 200,
  //     });
  //   } catch (error: any) {
  //     this.logger.error(JSON.stringify(error));
  //     if (error.code === 'P2025') {
  //       throw new BadRequestException('Order is not found');
  //     }
  //     throw error;
  //   }
  // }

  // async getHistoryOrders({
  //   from,
  //   to,
  //   search,
  //   page,
  //   pageSize,
  //   method,
  //   status,
  //   currency,
  //   paymentGateway,
  // }: FilterOrderDto) {
  //   try {
  //     const whereConditions: any = {};

  //     if (from || to) {
  //       whereConditions.createdAt = {};
  //       if (from) {
  //         const fromDate = new Date(from);
  //         fromDate.setHours(0, 0, 0, 0);
  //         whereConditions.createdAt.gte = fromDate;
  //       }
  //       if (to) {
  //         const toDate = new Date(to);
  //         toDate.setHours(23, 59, 59, 999);
  //         whereConditions.createdAt.lte = toDate;
  //       }
  //     }

  //     if (method?.length && !paymentGateway?.length) {
  //       whereConditions.paymentConfig = {
  //         method: {
  //           in: method,
  //         },
  //       };
  //     }

  //     if (paymentGateway?.length && !method?.length) {
  //       whereConditions.paymentConfig = {
  //         name: {
  //           in: paymentGateway,
  //         },
  //       };
  //     }

  //     if (method?.length && paymentGateway?.length) {
  //       whereConditions.paymentConfig = {
  //         AND: [
  //           {
  //             name: {
  //               in: paymentGateway,
  //             },
  //           },
  //           {
  //             method: {
  //               in: method,
  //             },
  //           },
  //         ],
  //       };
  //     }

  //     if (status) {
  //       whereConditions.status = status;
  //     }

  //     if (currency?.length) {
  //       whereConditions.paymentConfig = {
  //         ...whereConditions.paymentConfig,
  //         currency: {
  //           in: currency,
  //         },
  //       };
  //     }

  //     if (search) {
  //       whereConditions.OR = [
  //         {
  //           requestId: {
  //             contains: search,
  //             mode: 'insensitive',
  //           },
  //         },
  //         {
  //           customer: {
  //             email: {
  //               contains: search,
  //               mode: 'insensitive',
  //             },
  //           },
  //         },
  //         {
  //           customer: {
  //             phone: {
  //               contains: search,
  //               mode: 'insensitive',
  //             },
  //           },
  //         },
  //       ];
  //     }

  //     const { skip, limit } = calculatePagination(page, pageSize);
  //     const [orders, count] = await Promise.all([
  //       this.databaseService.order.findMany({
  //         where: whereConditions,
  //         skip,
  //         take: limit,
  //         orderBy: {
  //           createdAt: 'desc',
  //         },
  //         include: {
  //           paymentConfig: {
  //             select: {
  //               id: true,
  //               currency: true,
  //               method: true,
  //               name: true,
  //             },
  //           },
  //         },
  //       }),
  //       this.databaseService.order.count({
  //         where: whereConditions,
  //       }),
  //     ]);
  //     return new AppResponseWithPagination({
  //       data: orders,
  //       message: 'Orders retrieved successfully',
  //       statusCode: HttpStatus.OK,
  //       total: count,
  //       page: 1,
  //       pageSize: 10,
  //     });
  //   } catch (error) {
  //     throw error;
  //   }
  // }

  // async getCustomerOrders(
  //   user: UserDecoratorType,
  //   { from, to, search, page, pageSize, status, site }: GetCustomerOrdersDto,
  // ) {
  //   const sitePaymentConfigMapping = {
  //     [Site.GOESIM_STORE]: [
  //       PaymentMethod.BNB,
  //       PaymentMethod.USDT,
  //       PaymentMethod.USDC,
  //       PaymentMethod.PAYPAL_CHECKOUT,
  //     ],
  //     [Site.GOESIM_COM_VN]: [
  //       PaymentMethod.VISA,
  //       PaymentMethod.ATM,
  //       PaymentMethod.QR,
  //     ],
  //   };
  //   const s = search?.trim();
  //   try {
  //     const whereConditions: any = {};
  //     const createdAt: Prisma.DateTimeFilter | undefined =
  //       from || to
  //         ? {
  //             ...(from && {
  //               gte: new Date(new Date(from).setUTCHours(0, 0, 0, 0)),
  //             }),
  //             ...(to && {
  //               lte: new Date(new Date(to).setUTCHours(23, 59, 59, 999)),
  //             }),
  //           }
  //         : undefined;
  //     whereConditions.createdAt = createdAt;

  //     const or: Prisma.OrderWhereInput[] | undefined = s
  //       ? [
  //           { requestId: { contains: s, mode: 'insensitive' } },
  //           { customer: { email: { contains: s, mode: 'insensitive' } } },
  //           { customer: { phone: { contains: s, mode: 'insensitive' } } },
  //         ]
  //       : undefined;
  //     whereConditions.OR = or;
  //     if (status) {
  //       whereConditions.status = status;
  //     }
  //     whereConditions.customerId = user.id;
  //     whereConditions.paymentConfig = {
  //       method: {
  //         in: sitePaymentConfigMapping[site],
  //       },
  //     };

  //     this.logger.log({ whereConditions });

  //     const { skip, limit } = calculatePagination(page, pageSize);
  //     const [orders, count] = await Promise.all([
  //       this.databaseService.order.findMany({
  //         where: whereConditions,
  //         skip,
  //         take: limit,
  //         include: {
  //           customer: true,
  //         },
  //       }),
  //       this.databaseService.order.count({
  //         where: whereConditions,
  //       }),
  //     ]);
  //     return new AppResponseWithPagination({
  //       data: orders,
  //       message: 'Orders retrieved successfully',
  //       statusCode: HttpStatus.OK,
  //       total: count,
  //       page,
  //       pageSize,
  //     });
  //   } catch (error) {
  //     throw error;
  //   }
  // }

  // async getOrder(id: number) {
  //   try {
  //     const order = await this.databaseService.order.findUniqueOrThrow({
  //       where: { id },
  //       include: {
  //         orderItems: true,
  //         customer: true,
  //         paymentConfig: {
  //           select: {
  //             id: true,
  //             currency: true,
  //             method: true,
  //             name: true,
  //           },
  //         },
  //       },
  //     });
  //     return new AppResponse({
  //       data: order,
  //       message: 'Order retrieved successfully',
  //       statusCode: HttpStatus.OK,
  //     });
  //   } catch (error: any) {
  //     if (error.code === 'P2025') {
  //       throw new BadRequestException('Order is not found');
  //     }
  //     throw error;
  //   }
  // }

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
      await this.databaseService.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.ORDER_DELIVERED,
        },
      });
      return responseData;
    } catch (error) {
      await this.databaseService.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.ORDER_DELIVERED_FAILED,
        },
      });

      this.logger.error(
        `Failed to send email order ${orderRequestId} to ${customerEmail}`,
        error,
      );
      throw new BadRequestException('Failed to send email with eSIM QR codes');
    }
  }

  async confirmAndDeliverOrder(orderCode: string) {
    const claimed = await this.databaseService.order.updateMany({
      where: {
        code: orderCode,
        status: OrderStatus.ORDER_PAYMENT_SUCCESS,
      },
      data: {
        status: OrderStatus.ORDER_BUY_ESIM_SUCCESS,
      },
    });

    if (claimed.count === 0) {
      this.logger.warn(`[FULFILLMENT] Order already processed: ${orderCode}`);
      return null;
    }

    const order = await this.databaseService.order.findUnique({
      where: { code: orderCode },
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

      await this.databaseService.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.ORDER_BUY_ESIM_FAILED,
        },
      });

      throw new BadRequestException('Failed to buy eSIM');
    }

    const result = await this.sendMailDeliver(order, esim);

    this.logger.log(`[FULFILLMENT] Order ${orderCode} delivered`);
    return result;
  }

  async paymentSuccess({ merchantOrderId }: PaymentSuccessDto) {
    const order = await this.databaseService.order.findFirstOrThrow({
      where: { requestId: merchantOrderId },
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
          throw new BadRequestException('Order already paid or delivered');

        case OrderStatus.ORDER_VERIFYING_PAYMENT:
          return { message: 'Payment is verifying, please wait' };

        case OrderStatus.ORDER_EXPIRED_PAYMENT:
          throw new BadRequestException('Order payment expired');

        default:
          throw new BadRequestException('Invalid order status');
      }
    }

    await this.databaseService.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.ORDER_VERIFYING_PAYMENT,
      },
    });

    try {
      const paymentResult = await this.paypalGateway.capturePayment({
        token: order.paymentId,
      });

      const capture =
        paymentResult?.purchase_units?.[0]?.payments?.captures?.[0];

      if (
        paymentResult.status === PaypalStatus.COMPLETED &&
        capture?.status === PaypalStatus.COMPLETED
      ) {
        await this.databaseService.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.ORDER_PAYMENT_SUCCESS,
          },
        });

        const result = await this.confirmAndDeliverOrder(order.code);
        return {
          success: true,
          data: result,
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
  }

  async cancelOrder() {
    try {
      const expiredOrders = await this.databaseService.order.findMany({
        where: {
          status: OrderStatus.ORDER_PENDING_PAYMENT,
          paymentId: {
            not: null,
          },
          expiredTime: {
            lt: new Date(),
          },
        },
      });
      for (const order of expiredOrders) {
        await this.databaseService.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.ORDER_EXPIRED_PAYMENT,
          },
        });
        this.logger.log(`Order ${order.code} is canceled due to expired`);
      }
      if (expiredOrders.length !== 0) {
        this.logger.log(`Canceled ${expiredOrders.length} expired orders`);
      }
    } catch (error) {
      throw error;
    }
  }
}
