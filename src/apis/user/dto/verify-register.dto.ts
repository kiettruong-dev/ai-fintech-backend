import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyRegisterDto {
   @ApiProperty({
      description: 'Email of the user',
      example: 'example@gmail.com',
   })
   @IsEmail()
   @IsNotEmpty()
   email: string;

   @ApiProperty({
      description: 'Request ID is cached to avoid overwriting OTP',
      example: 'fsdbfbsdfb',
   })
   @IsString()
   @MaxLength(100)
   @IsNotEmpty()
   requestId: string;

   @ApiProperty({
      description: 'OTP code',
      example: '123456',
   })
   @IsString()
   @MaxLength(6)
   @IsNotEmpty()
   otp: string;
}
