import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { DeviceService } from './device.service';
import { GetDeviceDto } from './get-device.dto';
import { AppResponseWithPagination } from '@/common/app-response';
import { DeviceModel } from '@/prisma/generated/prisma/client';
import { Public } from '@/common/decorators/public.decorator';

@ApiTags('Devices')
@Controller('devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Public()
  @ApiOperation({ summary: 'Get supported devices' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Supported devices fetched successfully',
    type: AppResponseWithPagination<Partial<DeviceModel>[]>,
    example: [
      {
        data: [
          {
            id: 20036,
            name: 'iPhone 8',
            status: 'UNSUPPORTED',
            searchSuggest: 'Congrats! You can install eSIMs on iPhone 8',
            brand: {
              id: 191,
              name: 'Unknown',
              status: 'ACTIVE',
            },
          },
          {
            id: 20037,
            name: 'iPhone 8 Plus',
            status: 'UNSUPPORTED',
            searchSuggest: 'Congrats! You can install eSIMs on iPhone 8 Plus',
            brand: {
              id: 191,
              name: 'Unknown',
              status: 'ACTIVE',
            },
          },
        ],
        message: 'Devices fetched successfully',
        statusCode: 200,
        total: 2,
        page: 1,
        pageSize: 10,
      },
    ],
  })
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @Get()
  async getDevices(@Query() getDeviceDto: GetDeviceDto) {
    return await this.deviceService.getDevices(getDeviceDto);
  }
}
