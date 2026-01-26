import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  maskedRefreshToken: string;

  @IsString()
  sessionId: string;
}

export class RefreshTokenResponseDto {
  @ApiProperty({ example: 'new-jwt-access-token' })
  accessToken: string;

  @ApiProperty({ example: 'user-role' })
  role: string;
}
