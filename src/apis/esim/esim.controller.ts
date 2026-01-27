import { Controller, Get, Logger, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { EsimService } from './esim.service';
import { GetEsimDto } from './dto/get-esim.dto';
import { GetNetworkDto } from './dto/get-network.dto';
import { AppResponse, AppResponseWithPagination } from '@/common/app-response';
import { Public } from '@/common/decorators/public.decorator';

@ApiTags('Esims')
@Throttle({ default: { limit: 200, ttl: 60000 } })
@Controller('esims')
export class EsimController {
  private readonly logger = new Logger(EsimController.name);

  constructor(private readonly esimService: EsimService) {}

  @Public()
  @ApiOperation({
    summary: 'Get Esims',
    description: 'Get Esims from the Esim API',
  })
  @Get()
  async getEsims(@Query() query: GetEsimDto) {
    return await this.esimService.getEsims(query);
  }

  @Public()
  @ApiOperation({
    summary: 'Get Esims Networks',
    description: 'Get Esims Networks from the Esim API',
  })
  @Get('networks')
  async getNetworks(@Query() query: GetNetworkDto) {
    const response = await this.esimService.getNetworks(query);
    return response;
  }
}
