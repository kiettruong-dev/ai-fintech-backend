import {
  Body,
  // Body,
  Controller,
  Delete,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CookieOptions, Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { LoginDto, LoginResponseDto } from './dto/login.dto';
import {
  RefreshTokenDto,
  RefreshTokenResponseDto,
} from './dto/refresh-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
// import { LoginGoogleDto, LoginGoogleResponseDto } from './dto/login-google.dto';
import { User, UserDecoratorType } from '@/common/decorators/user.decorator';
import { ApiResponseWithData } from '@/common/decorators/app-response.decorator';
import { ACCESS_KEY, REFRESH_KEY } from '@/common/constants/auth.constant';
import { Public } from '@/common/decorators/public.decorator';
import { Throttle } from '@nestjs/throttler';
import { RequestForgotPasswordDto } from './dto/request-forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginGoogleDto } from './dto/login-google.dto';
import { roles } from 'prisma/production-data-init/role';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly configCookieOptions: CookieOptions;

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    this.configCookieOptions = {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/',
    };
  }

  @ApiOperation({ summary: 'Login and receive access & refresh tokens' })
  @ApiBody({ type: LoginDto })
  @ApiResponseWithData(LoginResponseDto, {
    status: HttpStatus.CREATED,
    message: 'Login successful',
    description: 'Login successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid email format or incorrect credentials',
    schema: {
      example: {
        statusCode: 401,
        message: 'Invalid email or password',
        error: 'Unauthorized',
      },
    },
  })
  @Public()
  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(
    @User() user: UserDecoratorType,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, role, sessionId } =
      await this.authService.login(user);
    const cookieExpiresIn = this.configService.get('JWT_REFRESH_EXPIRATION');
    const { maskedRefreshToken } =
      this.authService.maskRefreshToken(refreshToken);
    res.cookie(REFRESH_KEY, maskedRefreshToken, {
      ...this.configCookieOptions,
      maxAge: cookieExpiresIn,
    });
    res.cookie(ACCESS_KEY, sessionId, {
      ...this.configCookieOptions,
      maxAge: cookieExpiresIn,
    });
    return {
      accessToken: accessToken,
      role,
      message: 'Login successful',
    };
  }

  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponseWithData(RefreshTokenResponseDto, {
    status: HttpStatus.OK,
    message: 'Token refreshed successfully',
    description: 'Returns a new access token',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Session expired or invalid token',
    schema: {
      example: {
        statusCode: 401,
        message: 'Session expired or invalid token',
        error: 'Unauthorized',
      },
    },
  })
  @Public()
  @Post('refresh-token')
  async refreshToken(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const maskedRefreshToken = req.cookies.rfaift;
    const sessionId = req.cookies.ataift;

    const { accessToken, refreshToken, isAdmin } =
      await this.authService.refreshToken({
        maskedRefreshToken,
        sessionId,
      });
    const { maskedRefreshToken: maskedNewRefreshToken } =
      this.authService.maskRefreshToken(refreshToken);

    const cookieExpiresIn = this.configService.get(
      isAdmin ? 'JWT_ADMIN_REFRESH_EXPIRE' : 'JWT_REFRESH_EXPIRE',
    );
    res.cookie(REFRESH_KEY, maskedNewRefreshToken, {
      ...this.configCookieOptions,
      maxAge: cookieExpiresIn,
    });
    return {
      accessToken: accessToken,
      message: 'Token refreshed successfully',
    };
  }

  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Logout successful',
    schema: {
      example: {
        statusCode: 200,
        message: 'Logout successful',
        data: null,
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - Session expired or invalid token',
    schema: {
      example: {
        statusCode: 401,
        message: 'Invalid token or Session expired',
        error: 'Unauthorized',
      },
    },
  })
  @Post('logout')
  async logout(
    @User() user: UserDecoratorType,
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
  ) {
    const sessionId = req.cookies.ataift;
    if (!sessionId) {
      return { message: 'Logout failed' };
    }
    await this.authService.logout(user, sessionId);
    res.clearCookie(REFRESH_KEY, {
      path: '/',
    });
    res.clearCookie(ACCESS_KEY, {
      path: '/',
    });
    return { message: 'Logout successfully' };
  }

  @Public()
  @Post('forgot-password')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  forgotPasswordRequest(@Body() body: RequestForgotPasswordDto) {
    return this.authService.forgotPasswordRequest(body);
  }

  @Public()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @Patch('reset-password')
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }

  @Public()
  @Post('google')
  async googleAuth(
    @Body() body: LoginGoogleDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, role, sessionId } =
      await this.authService.loginGoogle(body);
    const cookieExpiresIn = this.configService.get('jwt.expiresInRefresh');
    const { maskedRefreshToken } =
      await this.authService.maskRefreshToken(refreshToken);
    res.cookie(REFRESH_KEY, maskedRefreshToken, {
      ...this.configCookieOptions,
      maxAge: cookieExpiresIn,
    });
    res.cookie(ACCESS_KEY, sessionId, {
      ...this.configCookieOptions,
      maxAge: cookieExpiresIn,
    });
    return { accessToken, role, message: 'Login with Google successful' };
  }

  // @ApiOperation({ summary: 'Login with Google for customer' })
  // @ApiResponse({
  //   status: HttpStatus.OK,
  //   description: 'Login with Google successful',
  //   schema: {
  //     example: {
  //       statusCode: 200,
  //       message: 'Login with Google successful',
  //       data: {
  //         access_token: 'jwt-access-token',
  //         role: 'customer',
  //       },
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: HttpStatus.BAD_REQUEST,
  //   description: 'Bad Request - Invalid access token',
  //   schema: {
  //     example: {
  //       statusCode: HttpStatus.BAD_REQUEST,
  //       message: 'Invalid access token',
  //       error: 'Bad Request',
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: HttpStatus.UNAUTHORIZED,
  //   description: 'Unauthorized - Customer not found',
  //   schema: {
  //     example: {
  //       statusCode: HttpStatus.UNAUTHORIZED,
  //       message: 'Customer not found',
  //       error: 'Unauthorized',
  //     },
  //   },
  // })
  // @Post('login/google')
  // async loginGoogle(
  //   @Req() req: Request,
  //   @Body() loginGoogleDto: LoginGoogleDto,
  // ): Promise<AppResponse<LoginGoogleResponseDto>> {
  //   return this.authService.loginGoogle(loginGoogleDto, req);
  // }
}
