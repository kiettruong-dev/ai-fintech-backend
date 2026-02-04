import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { FilterCustomerDto, GetIdCustomerDto } from './dto/filter-customer';
import { calculatePagination } from '@/utils/helpers';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class CustomerService {
  constructor(private readonly databaseService: PrismaService) {}

  async getCustomerDetails({ customerId }: GetIdCustomerDto) {
    const customer = await this.databaseService.customer.findUnique({
      where: { id: customerId },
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
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return {
      ...customer,
      email: customer.user?.email || null,
      authMethod: customer.user?.method || null,
      lastLogin: customer.user?.lastLogin || null,
      status: customer.user?.status || null,
      user: undefined as undefined,
      message: 'Customer fetched successfully',
    };
  }

  async getCustomerByUserId(userId: string) {
    return this.databaseService.customer.findUnique({
      where: { userId },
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
    });
  }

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
