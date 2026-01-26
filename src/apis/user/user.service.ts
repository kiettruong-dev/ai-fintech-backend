import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';
import { AppResponse } from '@/common/app-response';
import { PrismaService } from '@/prisma/prisma.service';
import { USER_STATUS } from '@/common/enums/user.enum';
import { APP_ERRORS } from '@/common/constants/error-code.constant';
import * as bcrypt from 'bcrypt';
import { generateCode } from '@/utils/helpers';
import { OtpService } from '../otp/otp.service';
import { SERVICE_OTP } from '@/common/constants/redis.constant';
import { RegisterDto } from './dto/register.dto';
import e from 'express';
@Injectable()
export class UserService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly otpService: OtpService,
  ) {}

  async findUserByEmail(email: string) {
    return await this.prismaService.user.findUnique({
      where: { email },
      include: {
        role: {
          select: { code: true },
        },
      },
    });
  }

  async registerUser(registerDto: RegisterDto) {
    const { password, email, fullName } = registerDto;
    try {
      const result = await this.prismaService.$transaction(async (prisma) => {
        const role = await prisma.role.findUniqueOrThrow({
          where: { code: 'CUSTOMER' },
        });
        const existingUser = await prisma.user.findUnique({
          where: { email },
          include: {
            role: {
              select: { code: true },
            },
          },
        });
        if (existingUser) {
          if (existingUser.status !== USER_STATUS.PENDING) {
            throw new ConflictException({
              code: APP_ERRORS.USER.USER_ALREADY_EXISTS.code,
              message: APP_ERRORS.USER.USER_ALREADY_EXISTS.description,
            });
          }
          if (existingUser.status === USER_STATUS.PENDING) {
            if (password) {
              existingUser.password = await bcrypt.hash(password, 10);
            }
            await prisma.user.update({
              where: { id: existingUser.id },
              data: {
                password: existingUser.password,
              },
            });
            if (fullName) {
              const customer = await prisma.customer.findFirst({
                where: { userId: existingUser.id },
              });
              if (customer) {
                await prisma.customer.update({
                  where: { id: customer.id },
                  data: {
                    fullName,
                  },
                });
              }
            }
            return await this.otpService.sendOTP(
              existingUser.email,
              SERVICE_OTP.REGISTER,
              {
                id: existingUser.id,
                email: existingUser.email,
                role: existingUser.role.code,
                status: existingUser.status,
              },
            );
          }
        }

        const newUser = await prisma.user.create({
          data: {
            email,
            password: await bcrypt.hash(password, 10),
            code: generateCode('USER'),
            status: USER_STATUS.PENDING,
            roleId: role.id,
          },
          include: {
            role: {
              select: { code: true },
            },
          },
        });
        await prisma.customer.create({
          data: {
            code: generateCode('CTM'),
            fullName,
            userId: newUser.id,
          },
        });
        return await this.otpService.sendOTP(
          newUser.email,
          SERVICE_OTP.REGISTER,
          {
            id: newUser.id,
            email: newUser.email,
            role: newUser.role.code,
            status: newUser.status,
          },
        );
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async profile(id: string) {
    try {
      const user = await this.prismaService.user.findUniqueOrThrow({
        where: { id },
        include: {
          role: {
            select: { code: true },
          },
        },
      });
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, role, ...userProfile } = user;
      return new AppResponse({
        data: { ...userProfile, role: role.code },
        message: 'User profile retrieved successfully',
        statusCode: HttpStatus.OK,
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('User not found');
      }
      throw error;
    }
  }
}
