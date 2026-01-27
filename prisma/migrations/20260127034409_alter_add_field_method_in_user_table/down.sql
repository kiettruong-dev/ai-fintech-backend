-- AlterTable
ALTER TABLE "public"."users" DROP COLUMN "method",
ALTER COLUMN "password" SET NOT NULL;

