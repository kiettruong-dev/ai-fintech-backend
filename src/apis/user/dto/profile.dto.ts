import { ApiProperty } from '@nestjs/swagger';

export class ProfileDto {
  @ApiProperty({ example: '39210333-a36a-4fec-9e81-8783bd204778' })
  id: string;

  @ApiProperty({ example: 'adminroot@goesim.com' })
  email: string;

  @ApiProperty({ example: 'Administrator' })
  fullName: string;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: 'admin' })
  role: string;

  @ApiProperty({ example: '2025-07-25T03:53:14.680Z' })
  createdAt: string;

  @ApiProperty({ example: '2025-07-25T03:53:14.680Z' })
  updatedAt: string;

  @ApiProperty({ example: '2025-07-25T03:53:14.680Z' })
  lastLogin: string;
}
