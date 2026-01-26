import { Logger } from '@nestjs/common';
import { readFile } from 'fs/promises';
import * as path from 'node:path';

import { adminUser } from '../production-data-init/user';
import { roles } from '../production-data-init/role';
import { paymentConfigs } from '../production-data-init/payment-configs';
import { banks } from '../production-data-init/bank';
import { PrismaClient } from '@/prisma/generated/prisma/client';

const logger = new Logger('SeedToken');

async function seedRoles(prisma: PrismaClient) {
  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {},
      create: role,
    });
  }
  logger.log('Seeded roles');
}

async function seedAdminUser(prisma: PrismaClient, roleId: number) {
  const adminExists = await prisma.user.findUnique({
    where: { email: adminUser.email },
  });

  if (!adminExists) {
    await prisma.user.create({
      data: {
        ...adminUser,
        roleId,
      },
    });
    logger.log(`Seeded admin user: ${adminUser.email}`);
  } else {
    logger.log(`Admin user already exists: ${adminUser.email}`);
  }
}

async function seedPaymentConfigs(prisma: PrismaClient) {
  for (const paymentConfig of paymentConfigs) {
    const filter: any = {
      name_method_currency: {
        name: paymentConfig.name,
        method: paymentConfig.method,
        currency: paymentConfig.currency,
      },
    };
    await prisma.paymentConfig.upsert({
      where: filter,
      update: {},
      create: paymentConfig,
    });
    logger.log(
      `Seeded payment config: ${paymentConfig.name}_${paymentConfig.method}_${paymentConfig.currency}`,
    );
  }
}

async function seedBanks(prisma: PrismaClient) {
  for (const bank of banks) {
    await prisma.bank.upsert({
      where: { code: bank.code },
      update: {},
      create: bank,
    });
  }
  logger.log('Seeded banks');
}

async function seedDevices(prisma: PrismaClient) {
  const devicePathArg = process.argv[2];
  const devicePath = devicePathArg
    ? path.resolve(process.cwd(), devicePathArg)
    : path.resolve(
        process.cwd(),
        'prisma/production-data-init/support-devices.json',
      );
  const deviceJson = await readFile(devicePath, 'utf8');
  const deviceData = JSON.parse(deviceJson);
  for (const deviceBrand of deviceData) {
    const brandName: string = deviceBrand.title ? deviceBrand.title : 'Unknown';
    const where: any = {
      name: brandName,
    };

    const brand = await prisma.deviceBrand.upsert({
      where,
      update: {},
      create: {
        name: brandName,
      },
    });

    await Promise.all(
      deviceBrand.product.map(async (product: any) => {
        const device = {
          name: product.name,
          searchSuggest: product.search_suggest,
          note: product.note,
          status: deviceBrand.title ? 'SUPPORTING' : 'UNSUPPORTED',
          brandId: brand.id,
        };

        const existing = await prisma.deviceModel.findFirst({
          where: {
            name: device.name,
            brandId: brand.id,
          },
        });

        if (existing) {
          return prisma.deviceModel.update({
            where: { id: existing.id },
            data: device,
          });
        } else {
          return prisma.deviceModel.create({
            data: device,
          });
        }
      }),
    );
  }
  logger.log('Seeded devices');
}

export async function seedProd(prisma: PrismaClient) {
  // const app = await NestFactory.createApplicationContext(AppModule);
  // const exchangeRateService = app.get(ExchangeRateConfigService);
  // Seed roles
  await seedRoles(prisma);
  const adminRole = await prisma.role.findUnique({
    where: { code: 'ADMIN' },
  });
  if (!adminRole) {
    throw new Error('Admin role not found');
  }
  // Seed admin user
  await seedAdminUser(prisma, adminRole.id);
  // Seed payment configs
  await seedPaymentConfigs(prisma);
  // Seed banks
  await seedBanks(prisma);
  // Seed devices
  await seedDevices(prisma);
}
