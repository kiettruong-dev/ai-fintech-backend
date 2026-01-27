import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

export class GetEsimDetailsDto {
  @ApiPropertyOptional({
    description: 'Wildcard search for description. e.g. `vietnam`, `taiwan`',
    example: 'vietnam',
  })
  @IsOptional()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    description:
      'Comma-separated list of country ISO codes to filter by. This will search for Bundles that include at least one of the countries as their base country. e.g. `GB, US`',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.toUpperCase())
  countries: string;
}
