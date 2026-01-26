import { Controller, Get, HttpStatus, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserService } from './user.service';
import { ProfileDto } from './dto/profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User, UserDecoratorType } from '@/common/decorators/user.decorator';
import { ApiResponseWithData } from '@/common/decorators/app-response.decorator';

@ApiTags('User')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponseWithData(ProfileDto, {
    status: HttpStatus.OK,
    message: 'User profile retrieved successfully',
    description: 'Returns the profile of the authenticated user',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description:
      'Unauthorized – Bearer token is missing, invalid, expired, or session is expired',
    schema: {
      example: {
        statusCode: 401,
        message: 'Session expired',
        error: 'Unauthorized',
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User not found – user ID in token is no longer valid',
    schema: {
      example: {
        statusCode: 404,
        message: 'User not found',
        error: 'Not Found',
      },
    },
  })
  @Get('self')
  getProfile(@User() user: UserDecoratorType) {
    return this.userService.profile(user.id);
  }
}
