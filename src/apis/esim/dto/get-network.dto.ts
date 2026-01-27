import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

function capitalizeWords(str: string) {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export class GetNetworkDto {
  @ApiPropertyOptional({
    description: 'List of Countries e.g. United Kingdom, United States',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => capitalizeWords(value))
  countries: string;

  @ApiPropertyOptional({
    description: 'List of ISOs e.g. GB, US',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.toUpperCase())
  isos: string;

  @ApiPropertyOptional({
    description: 'Used to toggle returning of all Countries e.g. true/false',
  })
  @IsOptional()
  @IsString()
  returnAll: string;
}
