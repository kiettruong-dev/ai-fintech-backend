import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';
import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import { AppResponse, AppResponseWithPagination } from '../app-response';

export function ApiResponseWithData<TModel extends Type<any>>(
  model: TModel,
  options?: {
    status?: number;
    message?: string;
    description?: string;
  },
) {
  const {
    status = HttpStatus.OK,
    message = 'Success',
    description = 'Successful response',
  } = options || {};

  return applyDecorators(
    ApiExtraModels(AppResponse, model),
    ApiResponse({
      status,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(AppResponse) },
          {
            properties: {
              data: model ? { $ref: getSchemaPath(model) } : { type: 'null' },
              message: {
                example: message,
              },
              statusCode: {
                example: status,
              },
            },
          },
        ],
      },
    }),
  );
}
export function ApiPaginatedResponse<TModel extends Type<any>>(
  model: TModel,
  options?: {
    status?: number;
    message?: string;
    description?: string;
  },
) {
  const {
    status = HttpStatus.OK,
    message = 'Success',
    description = 'Successful paginated response',
  } = options || {};

  return applyDecorators(
    ApiExtraModels(AppResponseWithPagination, model),
    ApiResponse({
      status,
      description,
      schema: {
        allOf: [
          { $ref: getSchemaPath(AppResponseWithPagination) },
          {
            properties: {
              data: {
                type: 'array',
                items: { $ref: getSchemaPath(model) },
              },
              total: { type: 'number', example: 100 },
              page: { type: 'number', example: 1 },
              pageSize: { type: 'number', example: 10 },
              message: { type: 'string', example: message },
              statusCode: { type: 'number', example: status },
            },
          },
        ],
      },
    }),
  );
}
