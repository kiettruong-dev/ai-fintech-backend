-- DropForeignKey
ALTER TABLE "public"."customers" DROP CONSTRAINT "customers_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."OrderStatusHistory" DROP CONSTRAINT "OrderStatusHistory_orderId_fkey";

-- DropIndex
DROP INDEX "public"."customers_userId_key";

-- AlterTable
ALTER TABLE "public"."customers" ALTER COLUMN "userId" DROP NOT NULL;

-- DropTable
DROP TABLE "public"."OrderStatusHistory";

-- AddForeignKey
ALTER TABLE "public"."customers" ADD CONSTRAINT "customers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

