import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosResponse } from 'axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { GetEsimDto } from './dto/get-esim.dto';
import { GetNetworkDto } from './dto/get-network.dto';
import { AppResponse, AppResponseWithPagination } from '@/common/app-response';
import {
  AssignmentResponse,
  OrderBodyRequest,
  OrderBodyResponseWithTransaction,
  OrderBodyResponseWithValidate,
  OrderInfo,
} from '@/common/types/esim.type';
import { RedisKey } from '@/common/enums/redis-key.enum';

@Injectable()
export class EsimService {
  private readonly logger = new Logger(EsimService.name);

  private readonly endpoint: Record<string, string>;
  private readonly baseUrl: string;
  private readonly isProductionEnvironment: boolean;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.isProductionEnvironment =
      this.configService.getOrThrow('NODE_ENV') === 'production';
    this.baseUrl = this.configService.getOrThrow('ESIM_GO_BASE_URL');
    this.endpoint = {
      getCatalogue: '/v2.5/catalogue',
      getNetworks: '/v2.5/networks',
      getBundle: '/v2.5/catalogue/bundle',
      orders: '/v2.5/orders',
      assignments: '/v2.5//esims/assignments',
    };
  }

  async getEsims(query: GetEsimDto) {
    const url = new URL(this.endpoint.getCatalogue, this.baseUrl);
    const { pageSize: pageSizeQuery, page: pageQuery, ...rest } = query;
    const queryParams: Record<string, string> = {
      ...rest,
      perPage: pageSizeQuery?.toString() || '10',
      page: pageQuery?.toString() || '1',
    };
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, value as string);
    });
    this.logger.debug(`Query Params: ${url}`);
    let bundles: any;
    let total: number;
    let page: number;
    let pageSize: number;
    const ONE_DAY = 1000 * 60 * 60;

    try {
      const key = `${RedisKey.ESIM}:${url.href.split('//')[1]}`;
      const cachedCatalogue = await this.cacheManager.get<string>(key);
      if (cachedCatalogue) {
        this.logger.debug('Using cached catalogue');
        const data = JSON.parse(cachedCatalogue);
        bundles = data?.bundles;
        total = data?.rows;
        page = pageQuery;
        pageSize = data?.pageSize;
      } else {
        const response = await this.httpService.axiosRef.get(url.href);
        bundles = response.data?.bundles;
        total = response.data?.rows;
        page = pageQuery;
        pageSize = response.data?.pageSize;
        this.logger.debug(`Fetched ${bundles.length} bundles from API`);
        await this.cacheManager.set<string>(
          key,
          JSON.stringify(response.data),
          ONE_DAY,
        );
      }

      return {
        items: bundles,
        message: 'Esims fetched successfully',
        total,
        page,
        pageSize,
      };
    } catch (error: any) {
      this.logger.error(error);
      throw new BadRequestException(error.response?.data?.message);
    }
  }

  async getNetworks(query: GetNetworkDto) {
    if (!query.countries && !query.isos) {
      throw new BadRequestException(
        'invalid request: either Country or ISO must be provided if not returning all countries',
      );
    }
    const url = new URL(this.endpoint.getNetworks, this.baseUrl);
    Object.entries(query).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    this.logger.debug(`Query Params: ${url.href}`);
    try {
      const response = await this.httpService.axiosRef.get(url.href);
      return {
        ...response.data,
        message: 'Networks fetched successfully',
      };
    } catch (error: any) {
      this.logger.error(JSON.stringify(error?.response?.data));
      throw new BadRequestException(error.response?.data?.message);
    }
  }

  async getBundle(bundle: string): Promise<any> {
    const url = new URL(`${this.endpoint.getBundle}/${bundle}`, this.baseUrl);
    this.logger.debug(`Get Bundle: ${url.href}`);
    const response = await this.httpService.axiosRef.get(url.href);
    return response.data;
  }

  async buy(
    orderInfo: OrderInfo[],
  ): Promise<OrderBodyResponseWithTransaction | OrderBodyResponseWithValidate> {
    const bodyRequest: OrderBodyRequest = {
      type: this.isProductionEnvironment ? 'transaction' : 'validate',
      assign: true,
      order: orderInfo.map((item) => ({
        type: 'bundle',
        quantity: item.quantity,
        item: item.bundle,
        iccids: item.iccids || [],
        allowReassign: true,
      })),
    };
    const url = new URL(this.endpoint.orders, this.baseUrl);
    const response: AxiosResponse<
      OrderBodyResponseWithTransaction | OrderBodyResponseWithValidate
    > = await this.httpService.axiosRef.post(url.href, bodyRequest);
    const dataResponse = response.data;
    return dataResponse;
  }

  async getAssignments(
    reference: string,
    additionalFields: string = 'appleInstallUrl',
  ): Promise<AssignmentResponse[]> {
    const url = new URL(this.endpoint.assignments, this.baseUrl);
    url.searchParams.append('reference', reference);
    url.searchParams.append('additionalFields', additionalFields);
    const response: AxiosResponse<AssignmentResponse[]> =
      await this.httpService.axiosRef.get(url.href, {
        headers: { Accept: 'application/json' },
      });
    const dataResponse: AssignmentResponse[] = response.data;
    return dataResponse;
  }
}
