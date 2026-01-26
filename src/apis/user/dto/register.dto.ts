import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  IsStrongPassword,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    type: 'string',
    description: 'Full name of the user',
    example: 'John Smith',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  @Length(1, 150, { message: 'Full name must be between 1 and 150 characters' })
  fullName: string;

  @ApiProperty({
    type: 'string',
    description: 'Email address of the user',
    example: 'john.doe@example.com',
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    type: 'string',
    description: 'Password of the user',
    example: 'P@ssw0rd123',
    pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])(?=.{8,})',
  })
  @IsNotEmpty()
  @IsString()
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
    {
      message:
        'Password is not strong enough. Must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one symbol.',
    },
  )
  password: string;
}
