import { ApiProperty } from '@nestjs/swagger';

export class AppResponse<T> {
  @ApiProperty({ description: 'Data response', required: false })
  data: T | null;

  @ApiProperty({ description: 'Message response' })
  message: string;

  @ApiProperty({ description: 'HTTP status code' })
  statusCode: number;
  constructor({
    data,
    message,
    statusCode,
  }: {
    data: T | null;
    message: string;
    statusCode: number;
  }) {
    this.data = data;
    this.message = message;
    this.statusCode = statusCode;
  }
}

export class AppResponseWithPagination<T> extends AppResponse<T> {
  @ApiProperty({ description: 'Total number of items' })
  total: number;
  @ApiProperty({ description: 'Current page number' })
  page: number;
  @ApiProperty({ description: 'Number of items per page' })
  pageSize: number;
  constructor({
    data,
    message,
    statusCode,
    total,
    page,
    pageSize,
  }: {
    data: T | null;
    message: string;
    statusCode: number;
    total: number;
    page: number;
    pageSize: number;
  }) {
    super({ data, message, statusCode });
    this.total = total;
    this.page = page;
    this.pageSize = pageSize;
  }
}
