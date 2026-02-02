import { ApiProperty } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty({ example: '39210333-a36a-4fec-9e81-8783bd204778' })
  id: string;

  @ApiProperty({ example: 'test@gmail.com' })
  email: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'Vietnam' })
  country: string;

  @ApiProperty({ example: '0909090909' })
  phone: string;

  @ApiProperty({ example: '123 Main St, Anytown, USA' })
  address: string;
}
