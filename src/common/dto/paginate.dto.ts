import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, Max, Min } from 'class-validator';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from '../constants/pagination.constant';

export class PaginateDto {
  @ApiPropertyOptional({
    description: 'Page number (starts from 1)',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Min(1)
  @Transform(({ value }) => parseInt(value) || DEFAULT_PAGE)
  page?: number = 1;

  @ApiPropertyOptional({
    description: `Number of items per page (max: ${MAX_PAGE_SIZE})`,
    example: 10,
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
  })
  @IsOptional()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  @Transform(({ value }) => parseInt(value) || DEFAULT_PAGE_SIZE)
  pageSize?: number = 10;
}
