import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

export interface ClsContext {
   userId?: string;
   email?: string;
   ip?: string;
   userAgent?: string;
   requestId?: string;
}
@Injectable()
export class ALSService {
   private readonly als = new AsyncLocalStorage<ClsContext>();

   run(context: ClsContext, callback: () => void) {
      this.als.run(context, callback);
   }

   get<T extends keyof ClsContext>(key: T): ClsContext[T] {
      return this.als.getStore()?.[key];
   }

   getAll(): ClsContext | undefined {
      return this.als.getStore();
   }
}
