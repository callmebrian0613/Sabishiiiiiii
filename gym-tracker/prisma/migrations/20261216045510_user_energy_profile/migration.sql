-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('MALE', 'FEMALE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activityFactor" DOUBLE PRECISION NOT NULL DEFAULT 1.2,
ADD COLUMN     "birthYear" INTEGER,
ADD COLUMN     "sex" "Sex";
