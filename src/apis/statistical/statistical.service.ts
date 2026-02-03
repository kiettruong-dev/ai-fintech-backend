import { Injectable, Logger } from '@nestjs/common';
import { GetIdCustomerDto } from '../customer/dto/filter-customer';
import { RevenueStatus } from '@/common/enums/order.enum';
import { OrderStatus } from '@/common/enums/order.enum';
import { PrismaService } from '@/prisma/prisma.service';

export const REVENUE_TO_ORDER_PRIMARY = {
  [RevenueStatus.ORDER_SUCCESS]: OrderStatus.ORDER_DELIVERED,
} as const satisfies Record<RevenueStatus, OrderStatus>;

@Injectable()
export class StatisticalService {
  private readonly logger = new Logger(StatisticalService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async getStatisticalOrderCustomer({ customerId }: GetIdCustomerDto) {
    try {
      const [
        totalOrdersSuccess,
        totalOrdersPending,
        ordersSuccess,
        orderPending,
        lastOrder,
      ] = await Promise.all([
        this.prismaService.order.count({
          where: { customerId, status: OrderStatus.ORDER_DELIVERED },
        }),
        this.prismaService.order.count({
          where: { customerId, status: OrderStatus.ORDER_PENDING_PAYMENT },
        }),
        this.prismaService.order.findMany({
          where: { customerId, status: OrderStatus.ORDER_DELIVERED },
        }),
        this.prismaService.order.findMany({
          where: { customerId, status: OrderStatus.ORDER_PENDING_PAYMENT },
        }),
        this.prismaService.order.findFirst({
          where: { customerId },
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true, totalAmount: true, id: true, code: true },
        }),
      ]);
      const totalAmountOrdersPending = orderPending.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );
      const totalAmountOrdersSuccess = ordersSuccess.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );
      return {
        totalOrdersSuccess,
        totalOrdersPending,
        totalAmountOrdersPending,
        totalAmountOrdersSuccess,
        lastOrder,
      };
    } catch (error) {
      throw error;
    }
  }

  // async getRevenueSummary(
  //   query: GetRevenueDto,
  // ): Promise<RevenueSummaryResponseDto> {
  //   const { from, to, paymentGateway, method, currency, status } = query;
  //   const where: any = {};

  //   this.logger.debug('paymentGateway:', paymentGateway);

  //   if (!paymentGateway) {
  //     throw new BadRequestException('Payment gateway is required');
  //   }

  //   if (paymentGateway.length >= 2) {
  //     this.logger.debug('paymentGateway:', paymentGateway);
  //     this.logger.debug(
  //       'paymentGateway.includes(GateWay.CRYPTO):',
  //       paymentGateway.includes(GateWay.CRYPTO),
  //     );
  //     this.logger.debug(
  //       'paymentGateway.includes(GateWay.PAYPAL):',
  //       paymentGateway.includes(GateWay.PAYPAL),
  //     );
  //     if (
  //       (paymentGateway.includes(GateWay.CRYPTO) &&
  //         paymentGateway.includes(GateWay.GPAY)) ||
  //       (paymentGateway.includes(GateWay.PAYPAL) &&
  //         paymentGateway.includes(GateWay.GPAY))
  //     ) {
  //       throw new BadRequestException(
  //         'Please select only one of the following: [GPAY] or [CRYPTO, PAYPAL]',
  //       );
  //     }
  //   }

  //   if (status?.length) {
  //     where.status = REVENUE_TO_ORDER_PRIMARY[status];
  //   }

  //   if (from || to) {
  //     where.createdAt = {};
  //     if (from) {
  //       const fromDate = new Date(from);
  //       fromDate.setHours(0, 0, 0, 0);
  //       where.createdAt.gte = fromDate;
  //     }
  //     if (to) {
  //       const toDate = new Date(to);
  //       toDate.setHours(23, 59, 59, 999);
  //       where.createdAt.lte = toDate;
  //     }
  //   }

  //   if (method?.length && !paymentGateway?.length) {
  //     where.paymentConfig = {
  //       method: {
  //         in: method,
  //       },
  //     };
  //   }

  //   if (paymentGateway?.length && !method?.length) {
  //     where.paymentConfig = {
  //       name: {
  //         in: paymentGateway,
  //       },
  //     };
  //   }

  //   if (method?.length && paymentGateway?.length) {
  //     where.paymentConfig = {
  //       AND: [
  //         {
  //           name: {
  //             in: paymentGateway,
  //           },
  //         },
  //         {
  //           method: {
  //             in: method,
  //           },
  //         },
  //       ],
  //     };
  //   }

  //   if (currency?.length) {
  //     where.paymentConfig = {
  //       ...where.paymentConfig,
  //       currency: {
  //         in: currency,
  //       },
  //     };
  //   }

  //   // Lấy tất cả orders thành công với thông tin payment config
  //   const orders = await this.databaseService.order.findMany({
  //     where,
  //     select: {
  //       totalAmount: true,
  //       paymentConfig: {
  //         select: {
  //           name: true,
  //           currency: true,
  //           method: true,
  //         },
  //       },
  //     },
  //   });

  //   const groupByMethod = Array.isArray(method) && method.length > 0;
  //   const rates = await this.databaseService.exchangeRateConfig.findMany({
  //     where: {},
  //   });

  //   const revenueByGroup: Record<string, any> = orders.reduce(
  //     (acc, order) => {
  //       const gatewayName = order.paymentConfig?.name || 'UNKNOWN';
  //       const methodName = order.paymentConfig?.method || null;
  //       const currencyCode = order.paymentConfig?.currency || 'UNKNOWN';
  //       const key = groupByMethod
  //         ? `${gatewayName}__${methodName}__${currencyCode}`
  //         : `${gatewayName}__${currencyCode}`;

  //       let exchnageRate: number = 1;
  //       if (currencyCode === (Currency.BNB as string)) {
  //         exchnageRate = rates.find(
  //           (rate) =>
  //             (rate.baseCurrency as Currency) === Currency.BNB &&
  //             (rate.targetCurrency as Currency) === Currency.USD,
  //         )?.finalRate;
  //         order.totalAmount = order.totalAmount * exchnageRate;
  //       }

  //       const paymentGatewayMap = {
  //         [GateWay.CRYPTO]: [
  //           PaymentMethod.USDT,
  //           PaymentMethod.USDC,
  //           PaymentMethod.BNB,
  //         ].join(','),
  //         [GateWay.GPAY]: [
  //           PaymentMethod.VISA,
  //           PaymentMethod.ATM,
  //           PaymentMethod.QR,
  //         ].join(','),
  //         [GateWay.PAYPAL]: [PaymentMethod.PAYPAL_CHECKOUT].join(','),
  //       };

  //       if (!acc[key]) {
  //         acc[key] = {
  //           paymentGateway: gatewayName as GateWay,
  //           currency: currencyCode,
  //           method: groupByMethod
  //             ? methodName
  //             : paymentGatewayMap[gatewayName as GateWay],
  //           totalAmount: 0,
  //           orderCount: 0,
  //         };
  //       }

  //       acc[key].totalAmount += Number(order.totalAmount);
  //       acc[key].orderCount += 1;

  //       return acc;
  //     },
  //     {} as Record<string, any>,
  //   );

  //   // Chuyển đổi object thành array và sắp xếp theo tổng doanh thu giảm dần
  //   const summary = Object.values(revenueByGroup).sort(
  //     (a: any, b: any) => b.totalAmount - a.totalAmount,
  //   );

  //   // Tính tổng doanh thu tổng thể
  //   const totalRevenue = summary.reduce((sum: number, item: any) => {
  //     if (item.currency === Currency.BNB) {
  //       return sum + item.totalAmount * item.rate;
  //     }
  //     return sum + item.totalAmount;
  //   }, 0);
  //   const totalOrders = summary.reduce(
  //     (sum: number, item: any) => sum + item.orderCount,
  //     0,
  //   );

  //   return {
  //     summary,
  //     totalRevenue,
  //     totalOrders,
  //     period: {
  //       from: from || null,
  //       to: to || null,
  //     },
  //   };
  // }
}
