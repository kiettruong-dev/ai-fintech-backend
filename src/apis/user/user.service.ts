import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { VerifyRegisterDto } from './dto/verify-register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SetPasswordDto } from './dto/set-password.dto';
import { OtpService } from '../otp/otp.service';
import { SessionService } from '../auth/session/session.service';
import { PrismaService } from '@/prisma/prisma.service';
import { UserDecoratorType } from '@/common/decorators/user.decorator';
import {
  AUTH_METHOD,
  CUSTOMER_STATUS,
  USER_STATUS,
} from '@/common/enums/user.enum';
import { APP_ERRORS } from '@/common/constants/error-code.constant';
import { generateCode } from '@/utils/helpers';
import { ROLE } from '@/common/enums/role.enum';
import { SERVICE_OTP } from '@/common/enums/redis-key.enum';
@Injectable()
export class UserService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly otpService: OtpService,
    private readonly sessionService: SessionService,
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
  async findUserById(id: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      include: {
        role: {
          select: { code: true },
        },
        Customers: {
          select: { id: true, fullName: true, code: true },
        },
      },
    });
    return user;
  }

  async registerUser(registerDto: RegisterDto) {
    const { password, email, fullName } = registerDto;
    try {
      const result = await this.prismaService.$transaction(async (prisma) => {
        const role = await prisma.role.findUniqueOrThrow({
          where: { code: ROLE.CUSTOMER },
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
              true,
            );
          }
        }

        const newUser = await prisma.user.create({
          data: {
            email,
            password: await bcrypt.hash(password, 10),
            code: generateCode('USER'),
            status: USER_STATUS.PENDING,
            role: { connect: { id: role.id } },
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
          true,
        );
      });
      return result;
    } catch (error) {
      throw error;
    }
  }

  async verifyRegistrationOtp({ requestId, email, otp }: VerifyRegisterDto) {
    try {
      await this.prismaService.$transaction(async (prisma) => {
        const service = SERVICE_OTP.REGISTER;
        const response = await this.otpService.verifyOTP(
          email,
          service,
          requestId,
          otp,
        );
        const { id } = response.data;
        const user = await prisma.user.update({
          where: { id },
          data: {
            status: USER_STATUS.ACTIVE,
          },
        });
        await prisma.customer.updateMany({
          where: { userId: user.id },
          data: {
            statusPurchase: CUSTOMER_STATUS.VERIFIED,
          },
        });
        await Promise.all([
          this.otpService.delOtp(service, email, requestId),
          this.otpService.delOtpLastRequest(service, email),
          this.otpService.delOtpReference(service, email),
        ]);
      });
      return {
        message: 'Registration verified successfully',
      };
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
      return {
        ...userProfile,
        role: role.code,
        isSetPassword:
          user.password === null && user.method === AUTH_METHOD.GOOGLE
            ? true
            : false,
        message: 'User profile retrieved successfully',
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('User not found');
      }
      throw error;
    }
  }

  async changePassword(
    user: UserDecoratorType,
    { newPassword, oldPassword }: ChangePasswordDto,
  ) {
    try {
      const existingUser = await this.prismaService.user.findUnique({
        where: { id: user.id },
      });
      if (!existingUser) {
        throw new NotFoundException({
          code: APP_ERRORS.USER.USER_NOT_FOUND.code,
          message: APP_ERRORS.USER.USER_NOT_FOUND.description,
        });
      }
      if (!existingUser.password) {
        throw new BadRequestException({
          code: APP_ERRORS.USER.USER_PASSWORD_NOT_SET.code,
          message: APP_ERRORS.USER.USER_PASSWORD_NOT_SET.description,
        });
      }
      const isPasswordValid = await bcrypt.compare(
        oldPassword,
        existingUser.password,
      );
      if (!isPasswordValid) {
        throw new BadRequestException({
          code: APP_ERRORS.USER.USER_INCORRECT_PASSWORD.code,
          message: APP_ERRORS.USER.USER_INCORRECT_PASSWORD.description,
        });
      }
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await this.prismaService.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
        },
      });
      await this.sessionService.revokeAllForUser(user.id);
      return {
        message: 'Password changed successfully',
      };
    } catch (error) {
      throw error;
    }
  }

  async updatePassword(userId: string, newPassword: string) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const user = await this.prismaService.user.update({
        where: { id: userId },
        data: {
          password: hashedPassword,
        },
      });

      return user;
    } catch (error) {
      throw error;
    }
  }

  async setPassword(user: UserDecoratorType, { newPassword }: SetPasswordDto) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { id: user.id },
    });

    if (!existingUser) throw new NotFoundException();

    if (existingUser.password) {
      throw new BadRequestException({
        message: 'Password already set',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prismaService.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
      },
    });

    return {
      message: 'Password set successfully',
    };
  }
}
