import { hashSync } from 'bcrypt';

export const adminUser = {
  code: 'ADMIN001',
  email: process.env.ADMIN_EMAIL || 'admin@goesim',
  password: hashSync(process.env.ADMIN_PASSWORD || 'password', 10),
  status: 'ACTIVE',
};
