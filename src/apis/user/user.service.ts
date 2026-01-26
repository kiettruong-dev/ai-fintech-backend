import { HttpStatus, Injectable } from '@nestjs/common';
import { AppResponse } from '@/common/app-response';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {}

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
