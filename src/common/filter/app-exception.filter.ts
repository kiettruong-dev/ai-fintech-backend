import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Response } from 'express';
import { ALSService } from 'src/common/ALS/als.service';
import { APP_ERRORS } from 'src/common/constants/error-code.constant';

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(private readonly alsService: ALSService) {}
  private readonly logger = new Logger(AppExceptionFilter.name);
  formatErrorResponse(
    code: any,
    message: string,
    details: any = {},
    traceId: string = 'N/A',
  ): {
    success: boolean;
    message: string;
    error: {
      code: any;
      details: any;
    };
    timestamp: string;
    trace_id: string;
  } {
    return {
      success: false,
      message: message,
      error: {
        code: code,
        details: details,
      },
      timestamp: new Date().toISOString(),
      trace_id: traceId,
    };
  }
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = APP_ERRORS.SYSTEM.SYS_UNKNOWN.code;
    let message = APP_ERRORS.SYSTEM.SYS_UNKNOWN.description;
    let details: any = null;

    if (
      exception instanceof HttpException ||
      exception instanceof UnauthorizedException
    ) {
      status = exception.getStatus();
      const errorResponse = exception.getResponse();
      code = (errorResponse as any)?.code || code;
      message = (errorResponse as any)?.message || message;
      details = (errorResponse as any)?.details || null;
      if (
        exception instanceof BadRequestException &&
        Array.isArray((errorResponse as any).message)
      ) {
        code =
          (errorResponse as any)?.code ||
          APP_ERRORS.VALIDATION.VAL_REQUIRED.code;
        message = 'validation error';
        details = { content: (errorResponse as any).message.join(', ') };
      }
      if (exception instanceof UnauthorizedException) {
        code =
          (errorResponse as any)?.code ||
          APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.code;
        message =
          (errorResponse as any)?.message ||
          APP_ERRORS.AUTH.AUTH_INVALID_TOKEN.description;
      }
    }
    if (exception instanceof ThrottlerException) {
      status = HttpStatus.TOO_MANY_REQUESTS;
      code = APP_ERRORS.SYSTEM.SYS_RATE_LIMIT.code;
      message = APP_ERRORS.SYSTEM.SYS_RATE_LIMIT.description;
    }
    this.logger.error(
      `Status: ${status} - path: ${ctx.getRequest<Request>().url} - Method: ${
        ctx.getRequest<Request>().method
      } - Code: ${code} - Message: ${message} `,
      exception.stack,
    );
    const statusCode = status || HttpStatus.INTERNAL_SERVER_ERROR;
    const errorPayload = this.formatErrorResponse(
      code,
      message,
      details,
      this.alsService.get('requestId'),
    );
    response.status(status).json({ statusCode, ...errorPayload });
  }
}
