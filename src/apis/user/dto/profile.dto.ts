import { ApiProperty } from '@nestjs/swagger';

export class ProfileDto {
  constructor(data: any) {
    this.id = data.id;
    this.code = data.code;
    this.email = data.email;
    this.method = data.method;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.lastLogin = data.lastLogin;
    this.role = data.role.code;
    this.customerInfo = data.Customers[0]
      ? {
          code: data.Customers[0].code,
          fullName: data.Customers[0].fullName,
          country: data.Customers[0].country,
          phone: data.Customers[0].phone,
          address: data.Customers[0].address,
          statusPurchase: data.Customers[0].statusPurchase,
        }
      : null;
    this.isSetPassword =
      data.password === null && data.method === 'GOOGLE' ? true : false;
  }
  @ApiProperty({ example: 'd63fd9f6-c9dc-40e6-8c3a-b8c6bccca10c' })
  id: string;

  @ApiProperty({ example: 'USER87C6D0DA3240' })
  code: string;

  @ApiProperty({ example: 'kiettruong100702@gmail.com' })
  email: string;

  @ApiProperty({ example: 'MANUAL' })
  method: string;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ example: '2026-01-27T10:01:47.397Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-01-27T10:02:52.279Z' })
  updatedAt: string;

  @ApiProperty({ example: '2026-01-27T10:01:47.397Z' })
  lastLogin: string;

  @ApiProperty({ example: 'CUSTOMER' })
  role: string;

  @ApiProperty({
    example: {
      code: 'CTM9297A7F36DAC',
      fullName: 'Khach1',
      country: 'Switzerland',
      phone: '(821) 999-0352',
      address: '50371 Montana Junctions',
      statusPurchase: 'VERIFIED',
    },
  })
  customerInfo: object;

  @ApiProperty({ example: false })
  isSetPassword: boolean;
}
