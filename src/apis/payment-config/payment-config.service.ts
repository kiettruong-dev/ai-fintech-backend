import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { CreateConfigDto } from './dto/create-config.dto';
import { FilterConfigDto } from './dto/filter-config.dto';
import { UpdateConfigDto } from './dto/update-config.dto';
import { AppResponse, AppResponseWithPagination } from '@/common/app-response';
import { calculatePagination } from '@/utils/helpers';
import { StatusGateway } from '@/common/enums/payment-config.enum';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class PaymentConfigService {
  constructor(private readonly databaseService: PrismaService) {}

  // async createPaymentConfig(createConfigDto: CreateConfigDto) {
  //   try {
  //     const { minFee, maxFee, gateway, method, currency, feePercent } =
  //       createConfigDto;

  //     const existingFee = await this.databaseService.paymentConfig.findFirst({
  //       where: {
  //         name: gateway,
  //         method: method,
  //         currency: currency,
  //       },
  //     });
  //     if (existingFee) {
  //       throw new ConflictException('Fee already exists');
  //     }
  //     if (minFee >= maxFee) {
  //       throw new BadRequestException('min fee must be less than max fee');
  //     }
  //     const paymentConfig = await this.databaseService.paymentConfig.create({
  //       data: {
  //         code: `${gateway}_${method}_${currency}`.toUpperCase(), //TODO: change code generation later
  //         name: gateway,
  //         method: method,
  //         currency: currency,
  //         minFee: minFee,
  //         maxFee: maxFee,
  //         feePercent: feePercent,
  //       },
  //     });
  //     return new AppResponse({
  //       data: {
  //         id: paymentConfig.id,
  //         name: paymentConfig.name,
  //         method: paymentConfig.method,
  //         currency: paymentConfig.currency,
  //       },
  //       message: 'Payment fee created successfully',
  //       statusCode: HttpStatus.CREATED,
  //     });
  //   } catch (error: any) {
  //     throw error;
  //   }
  // }

  async getPaymentConfigs({
    currency,
    method,
    name,
    status,
    statusFee,
    page,
    pageSize,
  }: FilterConfigDto) {
    try {
      const whereConditions: any = {};

      if (currency) {
        whereConditions.currency = currency;
      }
      if (name) {
        whereConditions.name = {
          contains: name,
          mode: 'insensitive',
        };
      }

      if (method) {
        whereConditions.method = method;
      }

      if (status) {
        whereConditions.status = status;
      }

      if (statusFee) {
        whereConditions.isFeeActive = statusFee;
      }

      const { skip, limit } = calculatePagination(page, pageSize);
      const [paymentFees, count] = await Promise.all([
        this.databaseService.paymentConfig.findMany({
          where: whereConditions,
          skip,
          take: limit,
          include: {
            updatedByUser: {
              select: {
                id: true,
                email: true,
                role: true,
              },
            },
          },
        }),
        this.databaseService.paymentConfig.count({
          where: whereConditions,
        }),
      ]);

      return {
        items: paymentFees,
        message: 'Payment fees fetched successfully',
        total: count,
        page,
        pageSize,
      };
    } catch (error) {
      throw error;
    }
  }

  async getPaymentConfig(gateway: string, method: string, currency: string) {
    try {
      const paymentFee =
        await this.databaseService.paymentConfig.findFirstOrThrow({
          where: {
            name: gateway,
            method: method,
            currency: currency,
            status: StatusGateway.ACTIVE,
          },
        });
      return paymentFee;
    } catch (error: any) {
      if (error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  // async updatePaymentConfig(
  //   id: string,
  //   updateConfigDto: UpdateConfigDto,
  //   user: UserDecoratorType,
  // ) {
  //   try {
  //     const {
  //       minFee,
  //       maxFee,
  //       feePercent,
  //       status,
  //       isFeeActive,
  //       currency,
  //       gateway,
  //       method,
  //     } = updateConfigDto;
  //     const paymentConfigFound =
  //       await this.databaseService.paymentConfig.findUnique({
  //         where: {
  //           id: id,
  //         },
  //       });

  //     const name = gateway ?? paymentConfigFound.name;
  //     const methodFound = method ?? paymentConfigFound.method;
  //     const currencyFound = currency ?? paymentConfigFound.currency;
  //     const duplicated = await this.databaseService.paymentConfig.findFirst({
  //       where: {
  //         name,
  //         method: methodFound,
  //         currency: currencyFound,
  //         NOT: { id },
  //       },
  //     });

  //     if (duplicated) {
  //       throw new ConflictException(
  //         'Payment config with same gateway, method, and currency already exists',
  //       );
  //     }

  //     const maxFeeFound = maxFee ?? +paymentConfigFound.maxFee;
  //     if (minFee >= maxFeeFound) {
  //       throw new BadRequestException('min fee must be less than max fee');
  //     }

  //     const paymentConfig = await this.databaseService.paymentConfig.update({
  //       where: {
  //         id: id,
  //       },
  //       data: {
  //         minFee: minFee,
  //         maxFee: maxFee,
  //         feePercent: feePercent,
  //         status: status,
  //         isFeeActive: isFeeActive,
  //         currency: currency,
  //         name: gateway,
  //         method: method,
  //         updatedBy: user.id,
  //       },
  //     });

  //     return new AppResponse({
  //       data: {
  //         id: paymentConfig.id,
  //         name: paymentConfig.name,
  //         method: paymentConfig.method,
  //         currency: paymentConfig.currency,
  //       },
  //       message: 'Payment fee updated successfully',
  //       statusCode: HttpStatus.OK,
  //     });
  //   } catch (error) {
  //     throw error;
  //   }
  // }

  async getGatewayStatus() {
    try {
      const gateways = await this.databaseService.paymentConfig.findMany({
        select: {
          name: true,
          status: true,
          method: true,
          currency: true,
        },
      });
      return new AppResponse({
        data: gateways,
        message: 'Gateways fetched successfully',
        statusCode: HttpStatus.OK,
      });
    } catch (error) {
      throw error;
    }
  }
}
