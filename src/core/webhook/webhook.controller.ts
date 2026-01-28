import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import { Public } from '@/common/decorators/public.decorator';

@ApiTags('Webhook')
@Controller('webhook')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  // @ApiExcludeEndpoint(
  //   ['development', 'production'].includes(process.env.NODE_ENV),
  // )
  // @HttpCode(200)
  // @Post('gpay')
  // async gpay(@Body() body: any) {
  //   return await this.webhookService.handleGpayWebhook(body);
  // }

  @Public()
  @ApiExcludeEndpoint(
    ['development', 'production'].includes(process.env.NODE_ENV),
  )
  @HttpCode(200)
  @Post('paypal')
  async paypal(@Headers() headers: any, @Body() body: any) {
    return await this.webhookService.handlePaypalWebhook(body, headers);
  }
}
