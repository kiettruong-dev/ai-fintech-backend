-- AlterTable
ALTER TABLE "public"."refunds" DROP COLUMN "providerTransactionId",
ADD COLUMN     "paypalOrderId" TEXT,
ALTER COLUMN "refundMethod" SET DEFAULT 'GPAY_WALLET_TO_BANK',
ALTER COLUMN "transferStatus" SET DEFAULT 'CREATED';

