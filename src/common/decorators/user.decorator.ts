import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface UserDecoratorType {
  id: string;
  role: string;
  code: string;
  email: string;
  status: string;
}

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
