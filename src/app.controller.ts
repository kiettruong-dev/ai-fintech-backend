import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  constructor() {}

  @Public()
  @Get('health')
  @HttpCode(HttpStatus.OK)
  health() {
    return {
      data: 'OK',
      message: 'Server is running',
      statusCode: HttpStatus.OK,
    };
  }
}
