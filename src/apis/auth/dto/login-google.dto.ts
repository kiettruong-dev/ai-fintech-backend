import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { Role } from '@/common/enums/role.enum';

export class LoginGoogleDto {
  @ApiProperty({
    description: 'User access token',
    example: 'google-access-token',
  })
  @IsString()
  accessToken: string;
}

export class LoginGoogleResponseDto {
  @ApiProperty({
    example: 'jwt-access-token',
    description: 'JWT access token',
  })
  access_token: string;

  @ApiProperty({
    example: 'customer',
    description: 'User role',
    enum: Role,
  })
  role: string;
}
