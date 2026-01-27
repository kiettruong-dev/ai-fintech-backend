import { PaginateDto } from '@/common/dto/paginate.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export enum Direction {
  ASC = 'asc',
  DESC = 'desc',
}

export class GetEsimDto extends PaginateDto {
  @ApiPropertyOptional({
    description: 'Direction of ordering',
    type: 'string',
    enum: Direction,
  })
  @IsOptional()
  @IsString()
  @IsEnum(Direction)
  direction: Direction;

  @ApiPropertyOptional({
    description: 'Name of column to order by',
    example: 'price',
    default: 'price',
  })
  @IsOptional()
  @IsString()
  orderBy: string = 'price';

  @ApiPropertyOptional({
    description: 'Wildcard search for description. e.g. `vietnam`, `taiwan`',
    example: 'vietnam',
  })
  @IsOptional()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    description:
      'Filter by Bundle Group (exact value) e.g. `Standard eSIM Bundles`',
  })
  @IsOptional()
  @IsString()
  group: string;

  @ApiPropertyOptional({
    description:
      'Comma-separated list of country ISO codes to filter by. This will search for Bundles that include at least one of the countries as their base country. e.g. `GB, US`',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.toUpperCase())
  countries: string;

  @ApiPropertyOptional({
    description:
      'Comma-separated list of region codes to filter by. This will search for Bundles that include at least one of the regions as their base region. e.g. `Asia, Europe`, `North America`, `Oceania`, `Africa`',
  })
  @IsOptional()
  @IsString()
  region: string;
}
