/*
  Warnings:

  - You are about to drop the `OrderStatusHistory` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "OrderStatusHistory" DROP CONSTRAINT "OrderStatusHistory_orderId_fkey";

-- DropTable
DROP TABLE "OrderStatusHistory";

-- CreateTable
CREATE TABLE "orderStatusHistories" (
    "id" TEXT NOT NULL,
    "orderId" INTEGER NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orderStatusHistories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "orderStatusHistories_orderId_idx" ON "orderStatusHistories"("orderId");

-- AddForeignKey
ALTER TABLE "orderStatusHistories" ADD CONSTRAINT "orderStatusHistories_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
