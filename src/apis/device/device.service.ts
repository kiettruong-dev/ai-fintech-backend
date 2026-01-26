import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import Fuse from 'fuse.js';
// If you still get "is not a constructor", try the following instead:
// import * as Fuse from 'fuse.js';
// and update usage: new (Fuse as any).default(...)
import { gunzipSync, gzipSync } from 'zlib';
import { GetDeviceDto } from './get-device.dto';
import { AppResponseWithPagination } from '@/common/app-response';
import { calculatePagination } from '@/utils/helpers';
import { CACHE_DEVICES_KEY } from '@/common/constants/devices.constant';
import { PrismaService } from '@/prisma/prisma.service';
import { DeviceModel } from '@/prisma/generated/prisma/client';

const FuseCtor = require('fuse.js');
@Injectable()
export class DeviceService implements OnModuleInit {
  private fuseSearchService: Fuse<DeviceModel>;
  private readonly logger: Logger = new Logger(DeviceService.name);
  constructor(
    private readonly prismaService: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.fuseSearchService = new FuseCtor([], {
      keys: ['name'],
      isCaseSensitive: false,
      includeScore: false,
      ignoreDiacritics: false,
      shouldSort: true,
      includeMatches: false,
      findAllMatches: false,
      minMatchCharLength: 1,
      location: 0,
      threshold: 0.3,
      distance: 100,
      useExtendedSearch: false,
      ignoreLocation: false,
      ignoreFieldNorm: false,
      fieldNormWeight: 1,
    });
  }

  async onModuleInit() {
    await this.cacheManager.del(CACHE_DEVICES_KEY);
  }

  async getDevicesFromDatabase(): Promise<DeviceModel[]> {
    return (await this.prismaService.deviceModel.findMany({
      select: {
        id: true,
        name: true,
        status: true,
        searchSuggest: true,
        brand: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    })) as unknown as DeviceModel[];
  }

  async getDevices(getDeviceDto: GetDeviceDto) {
    const { search, page, pageSize } = getDeviceDto;
    const { skip, limit } = calculatePagination(page, pageSize);

    let devices: DeviceModel[];

    const cachedData = await this.cacheManager.get<any>(CACHE_DEVICES_KEY);

    if (cachedData) {
      const buffer = Buffer.isBuffer(cachedData)
        ? cachedData
        : Buffer.from(cachedData.data);

      devices = JSON.parse(gunzipSync(new Uint8Array(buffer)).toString());
    } else {
      devices = await this.getDevicesFromDatabase();
      const compressed = gzipSync(JSON.stringify(devices));
      await this.cacheManager.set(CACHE_DEVICES_KEY, compressed);
    }

    this.fuseSearchService.setCollection(devices);

    const results = search
      ? this.fuseSearchService.search(search).map((r) => r.item)
      : devices;

    return {
      items: results.slice(skip, skip + limit),
      total: results.length,
      page,
      pageSize,
      message: 'Devices fetched successfully',
    };
  }
}
