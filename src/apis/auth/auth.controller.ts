import {
  // Body,
  Controller,
  Delete,
  HttpStatus,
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
    console.log('accessToken: ', accessToken);
    return {
      data: {
        accessToken: accessToken,
        role,
      },
      message: 'Login successful',
      statusCode: HttpStatus.CREATED,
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
      data: {
        accessToken: accessToken,
      },
      message: 'Token refreshed successfully',
      statusCode: HttpStatus.OK,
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
  @UseGuards(JwtAuthGuard)
  @Delete('logout')
  logout(@User() user: UserDecoratorType) {
    return this.authService.logout(user);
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
