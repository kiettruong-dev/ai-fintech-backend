import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestForgotPasswordDto {
  @ApiProperty({
    example: 'admin@example.com',
    description: 'User email address',
  })
  @IsEmail({}, { message: 'Invalid email format' })
  email: string;
}

export class RequestForgotPasswordResponseDto {
  @ApiProperty({
    example: 'requestId12345',
    description: 'The request ID received when requesting password reset',
  })
  requestId: string;

  @ApiProperty({
    example: 1763308861248,
    description: 'The expiration time of the OTP in timestamp format',
  })
  expireAt: number;
}
