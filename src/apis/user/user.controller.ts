import { Body, Controller, Get, HttpStatus, Patch, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserService } from './user.service';
import { ProfileDto } from './dto/profile.dto';
import { User, UserDecoratorType } from '@/common/decorators/user.decorator';
import { ApiResponseWithData } from '@/common/decorators/app-response.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { Throttle } from '@nestjs/throttler';
import { RegisterDto } from './dto/register.dto';
import { VerifyRegisterDto } from './dto/verify-register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SetPasswordDto } from './dto/set-password.dto';

@ApiTags('User')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @ApiOperation({ summary: 'Register a new user' })
  // @ApiResponseWithData(RegisterUserResponseDto, {
  //   status: HttpStatusCode.Created,
  //   description:
  //     'User registered successfully, OTP has been sent to your email.',
  //   message: 'OTP has been sent to your email.',
  // })
  @Public()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @Post('register')
  async registerUser(@Body() registerDto: RegisterDto) {
    return this.userService.registerUser(registerDto);
  }

  @ApiOperation({ summary: 'Verify registration OTP' })
  // @ApiResponseWithData(RegisterUserVerifyResponseDto, {
  //   status: HttpStatusCode.Ok,
  //   description: 'User registration verified successfully.',
  //   message: 'Registration verified successfully',
  // })
  @Public()
  @Post('register/confirm')
  async verifyRegistrationOtp(@Body() verifyRegisterDto: VerifyRegisterDto) {
    return this.userService.verifyRegistrationOtp(verifyRegisterDto);
  }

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

  @ApiOperation({ summary: 'Change password for current user' })
  // @ApiResponseWithData(undefined, {
  //   status: HttpStatusCode.Ok,
  //   description: 'Password changed successfully',
  //   message: 'Password changed successfully',
  // })
  // @UseGuards(RolesGuard)
  // @Roles({
  //   roles: [Role.USER, Role.MERCHANT],
  //   isMerchantVerified: false,
  // })
  @Patch('password')
  async changePassword(
    @User() user: UserDecoratorType,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(user, changePasswordDto);
  }

  @ApiOperation({ summary: 'Set password for current user' })
  // @ApiResponseWithData(undefined, {
  //   status: HttpStatusCode.Ok,
  //   description: 'Password set successfully',
  //   message: 'Password set successfully',
  // })
  // @UseGuards(RolesGuard)
  // @Roles({
  //   roles: [Role.USER],
  // })
  @Patch('set-password')
  async setPassword(
    @User() user: UserDecoratorType,
    @Body() setPasswordDto: SetPasswordDto,
  ) {
    return this.userService.setPassword(user, setPasswordDto);
  }
}
