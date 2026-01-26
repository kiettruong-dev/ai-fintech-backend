import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginateDto } from '@/common/dto/paginate.dto';

export class GetDeviceDto extends PaginateDto {
  @ApiPropertyOptional({
    description: 'The name of the device want to search',
    example: 'iPhone 13',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
