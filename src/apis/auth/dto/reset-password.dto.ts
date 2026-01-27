import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsNumberString,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'StrongPassword123!',
    description:
      'New password for the user, must be at least 8 characters long and include uppercase, lowercase, number, and special characters',
  })
  @IsString()
  @IsNotEmpty({ message: 'New password is required' })
  @MinLength(8, { message: 'New password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    },
  )
  newPassword: string;

  @ApiProperty({
    example: 'admin@example.com',
    description: 'User email address',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'requestId12345',
    description: 'The request ID received when requesting password reset',
  })
  @IsString()
  @IsNotEmpty({ message: 'Request ID is required' })
  requestId: string;

  @ApiProperty({
    example: '123456',
    description: 'The OTP code sent to the user email',
  })
  @IsString()
  @IsNotEmpty({ message: 'OTP code is required' })
  @IsNumberString({}, { message: 'OTP must contain only digits' })
  @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
  otp: string;
}
