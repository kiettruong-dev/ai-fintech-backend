-- DropForeignKey
ALTER TABLE "public"."users" DROP CONSTRAINT "users_roleId_fkey";

-- DropForeignKey
ALTER TABLE "public"."customers" DROP CONSTRAINT "customers_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."paymentConfigs" DROP CONSTRAINT "paymentConfigs_updatedBy_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_customerId_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_paymentMethod_fkey";

-- DropForeignKey
ALTER TABLE "public"."orderItems" DROP CONSTRAINT "orderItems_orderId_fkey";

-- DropForeignKey
ALTER TABLE "public"."refunds" DROP CONSTRAINT "refunds_orderId_fkey";

-- DropForeignKey
ALTER TABLE "public"."refunds" DROP CONSTRAINT "refunds_refunder_fkey";

-- DropForeignKey
ALTER TABLE "public"."refunds" DROP CONSTRAINT "refunds_paymentMethod_fkey";

-- DropForeignKey
ALTER TABLE "public"."deviceModels" DROP CONSTRAINT "deviceModels_brandId_fkey";

-- DropTable
DROP TABLE "public"."users";

-- DropTable
DROP TABLE "public"."customers";

-- DropTable
DROP TABLE "public"."roles";

-- DropTable
DROP TABLE "public"."paymentConfigs";

-- DropTable
DROP TABLE "public"."orders";

-- DropTable
DROP TABLE "public"."orderItems";

-- DropTable
DROP TABLE "public"."refunds";

-- DropTable
DROP TABLE "public"."banks";

-- DropTable
DROP TABLE "public"."deviceBrands";

-- DropTable
DROP TABLE "public"."deviceModels";

-- DropEnum
DROP TYPE "public"."UserRole";

