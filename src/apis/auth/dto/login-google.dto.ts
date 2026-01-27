import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginGoogleDto {
  @ApiProperty({
    description: 'Google OAuth2 token',
    example:
      'eyJhbGciOiJSUzI1NiIsImtpZCI6IjY2ZjI3YzYxY2E3YjI3ZTAxY2JiOTI3MjA0MjU0ZjhiZGI0MjE3Y2MiLCJ0eXAiOiJKV1QifQ.eyJhenAiOiIxMDI0MjM0NTY3ODkwLXNhbXBsZS1hcHAuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJhdWQiOiIxMDI0MjM0NTY3ODkwLXNhbXBsZS1hcHAuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJzdWIiOiIxMTE   yMzQ1Njc4OTAiLCJlbWFpbCI6InVzZXJAZXhhbXBsZS5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwiaWF0IjoxNjA4MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
  })
  @IsNotEmpty({ message: 'Google token is required' })
  @IsString({ message: 'Google token must be a string' })
  token: string;
}
