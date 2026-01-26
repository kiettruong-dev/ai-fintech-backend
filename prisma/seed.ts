import { PrismaClient } from '@/prisma/generated/prisma/client';
import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

const logger = new Logger('SeedToken');
const adapter = new PrismaPg({
  connectionString:
    'postgresql://dev:dev@localhost:5432/aifintech?schema=public',
});
console.log('process.env.DATABASE_URL: ', process.env.DATABASE_URL);
const prisma = new PrismaClient({
  adapter,
});

const env = process.env.NODE_ENV || 'develop';

async function main() {
  logger.log(`Seed process started in NODE_ENV=${env}`);
  if (['local', 'develop', 'sandbox'].includes(env)) {
    logger.log('Seeding dev...');
    const { seedDev } = await import('./seeds/dev.seed');
    await seedDev(prisma);
  } else if (env === 'production') {
    logger.log('Seeding prod...');
    const { seedProd } = await import('./seeds/prod.seed');
    await seedProd(prisma);
  } else {
    logger.warn(`No seed logic defined for NODE_ENV=${env}`);
  }
}

main()
  .catch((e) => {
    console.log(e);
    logger.error('Seeding failed:', e);
    process.exit(1);
  })
  // eslint-disable-next-line @typescript-eslint/no-misused-promises
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
