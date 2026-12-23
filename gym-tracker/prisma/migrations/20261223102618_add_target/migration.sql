-- CreateEnum
CREATE TYPE "TargetKind" AS ENUM ('WEIGHT', 'LIFT', 'SESSIONS_PER_WEEK');

-- CreateTable
CREATE TABLE "Target" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "TargetKind" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "startValue" DOUBLE PRECISION,
    "libraryId" TEXT,
    "deadline" DATE,
    "achievedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Target_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Target_userId_achievedAt_idx" ON "Target"("userId", "achievedAt");

-- AddForeignKey
ALTER TABLE "Target" ADD CONSTRAINT "Target_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Target" ADD CONSTRAINT "Target_libraryId_fkey" FOREIGN KEY ("libraryId") REFERENCES "ExerciseLibrary"("id") ON DELETE CASCADE ON UPDATE CASCADE;
