import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { ALSService } from '../ALS/als.service';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  { statusCode?: number; message?: string; data: T }
> {
  constructor(private readonly alsService: ALSService) {}
  formatSuccessResponse(
    message: string,
    data: any = {},
    traceId: string = 'N/A',
  ): {
    success: boolean;
    data: any;
    message: string;
    timestamp: string;
    trace_id: string;
  } {
    if (
      data?.total !== undefined &&
      data?.page !== undefined &&
      data?.pageSize !== undefined
    ) {
      const { total, page, pageSize, ...items } = data;

      return {
        success: true,
        data: {
          ...items,
          pagination: {
            total: total,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(total / pageSize),
          },
        },
        message: message,
        timestamp: new Date().toISOString(),
        trace_id: traceId,
      };
    }
    return {
      success: true,
      data,
      message: message,
      timestamp: new Date().toISOString(),
      trace_id: traceId,
    };
  }

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<{ statusCode?: number; message?: string; data: T }> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    return next.handle().pipe(
      map((data) => {
        let message = 'Request successful';
        if (data?.message) {
          message = data?.message;
          delete data?.message;
        }
        const formattedResponse = this.formatSuccessResponse(
          message,
          data,
          this.alsService.get('requestId'),
        );
        const statusCode = response.statusCode;
        return { statusCode, ...formattedResponse };
      }),
    );
  }
}
