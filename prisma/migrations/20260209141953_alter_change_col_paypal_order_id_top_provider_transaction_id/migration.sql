/*
  Warnings:

  - You are about to drop the column `paypalOrderId` on the `refunds` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "refunds" DROP COLUMN "paypalOrderId",
ADD COLUMN     "providerTransactionId" TEXT,
ALTER COLUMN "refundMethod" SET DEFAULT 'PAYPAL_REFUND',
ALTER COLUMN "transferStatus" SET DEFAULT 'ORDER_PENDING';
