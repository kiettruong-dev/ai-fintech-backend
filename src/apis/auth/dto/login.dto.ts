import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';
import { ROLE } from '@/common/enums/role.enum';

export class LoginDto {
  @ApiProperty({
    example: 'admin@example.com',
    description: 'User email address',
  })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPassword123!', description: 'User password' })
  @IsString()
  password: string;
}

export class LoginResponseDto {
  @ApiProperty({
    example: 'jwt-access-token',
    description: 'JWT access token',
  })
  accessToken: string;

  @ApiProperty({
    example: 'admin',
    description: 'User role',
    enum: ROLE,
  })
  role: string;
}
