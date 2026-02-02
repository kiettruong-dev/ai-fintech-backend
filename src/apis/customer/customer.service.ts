import { HttpStatus, Injectable } from '@nestjs/common';
// import { CustomerResponseDto } from './dto/response.dto';
import { FilterCustomerDto } from './dto/filter-customer';
// import { UserDecoratorType } from '@/common/decorators/user.decorator';
import { calculatePagination } from '@/utils/helpers';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class CustomerService {
  constructor(private readonly databaseService: PrismaService) {}

  // async getCustomer(
  //   user: UserDecoratorType,
  // ): Promise<AppResponse<CustomerResponseDto>> {
  //   const customer = await this.databaseService.customer.findUnique({
  //     where: { id: user.id },
  //     select: {
  //       id: true,
  //       email: true,
  //       firstName: true,
  //       lastName: true,
  //       country: true,
  //       phone: true,
  //       address: true,
  //     },
  //   });

  //   if (!customer) {
  //     throw new NotFoundException('Customer not found');
  //   }

  //   return new AppResponse({
  //     data: customer,
  //     message: 'Customer fetched successfully',
  //     statusCode: HttpStatus.OK,
  //   });
  // }

  async getAllCustomers({
    page,
    pageSize,
    search,
    statusPurchase,
    status,
    method,
  }: FilterCustomerDto) {
    try {
      const { skip, limit } = calculatePagination(page, pageSize);
      const whereConditions: any = {};
      if (search) {
        whereConditions.user = {
          email: {
            contains: search,
            mode: 'insensitive',
          },
        };
      }
      if (statusPurchase) {
        whereConditions.statusPurchase = statusPurchase;
      }
      if (status) {
        whereConditions.user = {
          ...whereConditions.user,
          status,
        };
      }
      if (method) {
        whereConditions.user = {
          ...whereConditions.user,
          method,
        };
      }
      const [customers, count] = await Promise.all([
        this.databaseService.customer.findMany({
          skip,
          take: limit,
          where: whereConditions,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                email: true,
                method: true,
                lastLogin: true,
                status: true,
              },
            },
          },
        }),
        this.databaseService.customer.count({
          where: whereConditions,
        }),
      ]);
      const data = customers.map((customer) => ({
        ...customer,
        email: customer.user?.email || null,
        authMethod: customer.user?.method || null,
        lastLogin: customer.user?.lastLogin || null,
        status: customer.user?.status || null,
        user: undefined as undefined,
      }));
      return {
        items: data,
        message: 'Customers fetched successfully',
        statusCode: HttpStatus.OK,
        total: count,
        page,
        pageSize,
      };
    } catch (error) {
      throw error;
    }
  }
}
