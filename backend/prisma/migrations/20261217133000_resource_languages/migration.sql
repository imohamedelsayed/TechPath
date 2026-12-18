-- AlterTable
ALTER TABLE "Resource" ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[];
