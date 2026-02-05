import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PaymentConfigService } from './payment-config.service';
import { CreateConfigDto, ResponseConfigDto } from './dto/create-config.dto';
import {
  FilterConfigDto,
  ResponseGatewayStatusDto,
  ResponseListConfigDto,
} from './dto/filter-config.dto';
import { UpdateConfigDto } from './dto/update-config.dto';

import {
  ApiPaginatedResponse,
  ApiResponseWithData,
} from '@/common/decorators/app-response.decorator';
import { User, UserDecoratorType } from '@/common/decorators/user.decorator';

@ApiTags('Payment Config - Admin Role')
@Controller('payment-config')
export class PaymentConfigController {
  constructor(private readonly paymentConfigService: PaymentConfigService) {}

  // @ApiBearerAuth()
  // @Post()
  // @ApiOperation({ summary: 'Create new payment config (Admin only)' })
  // @ApiResponseWithData(ResponseConfigDto, {
  //   status: HttpStatus.CREATED,
  //   message: 'Payment created successfully',
  //   description: 'Create new payment config (Admin only)',
  // })
  // @ApiConflictResponse({
  //   description: 'Payment config already exists',
  //   schema: {
  //     example: {
  //       statusCode: 409,
  //       message: 'Fee already exists',
  //       error: 'Conflict',
  //     },
  //   },
  // })
  // @ApiUnauthorizedResponse({
  //   description: 'Unauthorized',
  //   schema: {
  //     example: {
  //       statusCode: 401,
  //       message: 'Unauthorized',
  //       error: 'Unauthorized',
  //     },
  //   },
  // })
  // createPaymentFee(@Body() createConfigDto: CreateConfigDto) {
  //   return this.paymentConfigService.createPaymentConfig(createConfigDto);
  // }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get list of payment configurations (Admin only)' })
  @ApiPaginatedResponse(ResponseListConfigDto, {
    status: HttpStatus.OK,
    message: 'Get list of payment configurations',
    description: 'Get list of payment configurations',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Unexpected error while retrieving tokens',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          message: 'Failed to retrieve tokens',
          error: 'Internal Server Error',
        },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized',
    schema: {
      example: {
        statusCode: 401,
        message: 'Unauthorized',
        error: 'Unauthorized',
      },
    },
  })
  getPaymentConfigs(@Query() filterConfigDto: FilterConfigDto) {
    return this.paymentConfigService.getPaymentConfigs(filterConfigDto);
  }

  // @ApiBearerAuth()
  // @Put(':id')
  // @ApiOperation({ summary: 'Update payment config (Admin only)' })
  // @ApiResponseWithData(ResponseConfigDto, {
  //   status: HttpStatus.OK,
  //   message: 'Payment updated successfully',
  //   description: 'Update payment config (Admin only)',
  // })
  // @ApiConflictResponse({
  //   description: 'Fee config already exists',
  //   schema: {
  //     example: {
  //       statusCode: 409,
  //       message:
  //         'Payment config with same gateway, method, and currency already exists',
  //       error: 'Conflict',
  //     },
  //   },
  // })
  // @ApiUnauthorizedResponse({
  //   description: 'Unauthorized',
  //   schema: {
  //     example: {
  //       statusCode: 401,
  //       message: 'Unauthorized',
  //       error: 'Unauthorized',
  //     },
  //   },
  // })
  // updatePaymentConfig(
  //   @Param('id') id: string,
  //   @Body() updateConfigDto: UpdateConfigDto,
  //   @User() user: UserDecoratorType,
  // ) {
  //   return this.paymentConfigService.updatePaymentConfig(
  //     id,
  //     updateConfigDto,
  //     user,
  //   );
  // }

  @Get('/status')
  @ApiOperation({ summary: 'Get gateway status' })
  @ApiResponseWithData(ResponseGatewayStatusDto, {
    status: HttpStatus.OK,
    message: 'Get gateway status',
    description: 'Get gateway status',
  })
  getGatewayStatus() {
    return this.paymentConfigService.getGatewayStatus();
  }
}
