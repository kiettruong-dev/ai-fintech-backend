import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  health() {
    return {
      data: 'OK',
      message: 'Server is running',
      statusCode: HttpStatus.OK,
    };
  }
  @Get()
  getHello() {
    return this.appService.getHello();
  }
}
