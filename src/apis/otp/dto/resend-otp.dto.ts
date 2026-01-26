import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional } from 'class-validator';

export class ResendOtpDto {
   @ApiProperty({
      description: 'Email of the user',
      example: 'example@gmail.com',
   })
   @IsEmail()
   @IsNotEmpty()
   email: string;
}
