import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { ALSService } from '../ALS/als.service';

@Injectable()
export class ALSInterceptor implements NestInterceptor {
  constructor(private readonly alsService: ALSService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();

    const store = {
      userId: req.user?._id || req.user?.id,
      email: req.user?.email,
      roles: req.user?.roles,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: crypto.randomUUID(),
    };

    return new Observable((observer) => {
      this.alsService.run(store, () => {
        next.handle().subscribe(observer);
      });
    });
  }
}
