-- CreateEnum
CREATE TYPE "MuscleGroup" AS ENUM ('CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'ABS', 'FOREARMS', 'TRAPS', 'FULL_BODY', 'CARDIO');

-- CreateEnum
CREATE TYPE "Level" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "Equipment" AS ENUM ('BARBELL', 'DUMBBELL', 'MACHINE', 'CABLE', 'BODYWEIGHT', 'KETTLEBELL', 'BAND', 'TREADMILL', 'STATIONARY_BIKE', 'ELLIPTICAL', 'ROWING_MACHINE', 'STAIR_CLIMBER', 'JUMP_ROPE', 'OUTDOOR', 'OTHER');

-- CreateEnum
CREATE TYPE "Mechanic" AS ENUM ('COMPOUND', 'ISOLATION');

-- CreateEnum
CREATE TYPE "Force" AS ENUM ('PUSH', 'PULL', 'STATIC');

-- CreateEnum
CREATE TYPE "ExerciseKind" AS ENUM ('STRENGTH', 'CARDIO', 'STRETCHING', 'PLYOMETRIC', 'STRONGMAN');

-- CreateEnum
CREATE TYPE "Goal" AS ENUM ('BUILD_MUSCLE', 'LOSE_FAT', 'STRENGTH', 'ENDURANCE', 'GENERAL_FITNESS');

-- CreateEnum
CREATE TYPE "EquipmentAccess" AS ENUM ('FULL_GYM', 'HOME_WITH_WEIGHTS', 'BODYWEIGHT_ONLY');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "heightCm" DOUBLE PRECISION,
    "startWeightKg" DOUBLE PRECISION,
    "level" "Level",
    "goal" "Goal",
    "equipmentAccess" "EquipmentAccess",
    "daysPerWeek" INTEGER,
    "sessionMinutes" INTEGER,
    "onboardingDone" BOOLEAN NOT NULL DEFAULT false,
    "defaultRestSec" INTEGER NOT NULL DEFAULT 90,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExerciseLibrary" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameVi" TEXT,
    "kind" "ExerciseKind" NOT NULL DEFAULT 'STRENGTH',
    "primaryMuscle" "MuscleGroup" NOT NULL,
    "secondaryMuscles" "MuscleGroup"[],
    "level" "Level" NOT NULL DEFAULT 'BEGINNER',
    "equipment" "Equipment" NOT NULL DEFAULT 'BARBELL',
    "mechanic" "Mechanic",
    "force" "Force",
    "category" TEXT,
    "instructions" TEXT[],
    "instructionsVi" TEXT[],
    "images" TEXT[],
    "videoUrl" TEXT,
    "videoThumbUrl" TEXT,
    "defaultRestSec" INTEGER,
    "defaultDurationSec" INTEGER,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExerciseLibrary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutPlanTemplate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameVi" TEXT,
    "description" TEXT NOT NULL,
    "descriptionVi" TEXT,
    "level" "Level" NOT NULL,
    "goal" "Goal" NOT NULL,
    "equipmentAccess" "EquipmentAccess" NOT NULL,
    "daysPerWeek" INTEGER NOT NULL,
    "sessionMinutes" INTEGER NOT NULL,
    "popularity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WorkoutPlanTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplatePlanDay" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "muscleGroups" "MuscleGroup"[],
    "restDay" BOOLEAN NOT NULL DEFAULT false,
    "label" TEXT,

    CONSTRAINT "TemplatePlanDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateExercise" (
    "id" TEXT NOT NULL,
    "templateDayId" TEXT NOT NULL,
    "libraryId" TEXT NOT NULL,
    "orderIdx" INTEGER NOT NULL,
    "targetSets" INTEGER,
    "targetReps" TEXT,
    "targetRestSec" INTEGER,
    "targetDurationSec" INTEGER,
    "targetDistanceM" DOUBLE PRECISION,
    "notes" TEXT,

    CONSTRAINT "TemplateExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "fromTemplateId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkoutPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanDay" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "muscleGroups" "MuscleGroup"[],
    "restDay" BOOLEAN NOT NULL DEFAULT false,
    "label" TEXT,

    CONSTRAINT "PlanDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanExercise" (
    "id" TEXT NOT NULL,
    "planDayId" TEXT NOT NULL,
    "libraryId" TEXT NOT NULL,
    "orderIdx" INTEGER NOT NULL,
    "targetSets" INTEGER,
    "targetReps" TEXT,
    "targetRestSec" INTEGER,
    "targetDurationSec" INTEGER,
    "targetDistanceM" DOUBLE PRECISION,
    "targetHeartRate" INTEGER,
    "notes" TEXT,

    CONSTRAINT "PlanExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "planDayId" TEXT,
    "notes" TEXT,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkoutSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionSet" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "libraryId" TEXT NOT NULL,
    "setNumber" INTEGER NOT NULL,
    "weightKg" DOUBLE PRECISION,
    "reps" INTEGER,
    "rpe" INTEGER,
    "durationSec" INTEGER,
    "distanceM" DOUBLE PRECISION,
    "avgHeartRate" INTEGER,
    "maxHeartRate" INTEGER,
    "caloriesBurned" INTEGER,
    "incline" DOUBLE PRECISION,
    "resistanceLevel" INTEGER,
    "avgPaceSecPerKm" INTEGER,
    "restSec" INTEGER,
    "completedAt" TIMESTAMP(3),
    "notes" TEXT,

    CONSTRAINT "SessionSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BodyMetric" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "weightKg" DOUBLE PRECISION,
    "thighCm" DOUBLE PRECISION,
    "armCm" DOUBLE PRECISION,
    "chestCm" DOUBLE PRECISION,
    "calfCm" DOUBLE PRECISION,
    "waistCm" DOUBLE PRECISION,

    CONSTRAINT "BodyMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyCalorie" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "caloriesIn" INTEGER,
    "caloriesOut" INTEGER,

    CONSTRAINT "DailyCalorie_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExerciseLibrary_slug_key" ON "ExerciseLibrary"("slug");

-- CreateIndex
CREATE INDEX "ExerciseLibrary_primaryMuscle_level_idx" ON "ExerciseLibrary"("primaryMuscle", "level");

-- CreateIndex
CREATE INDEX "ExerciseLibrary_kind_idx" ON "ExerciseLibrary"("kind");

-- CreateIndex
CREATE INDEX "ExerciseLibrary_slug_idx" ON "ExerciseLibrary"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutPlanTemplate_slug_key" ON "WorkoutPlanTemplate"("slug");

-- CreateIndex
CREATE INDEX "WorkoutPlanTemplate_level_goal_daysPerWeek_idx" ON "WorkoutPlanTemplate"("level", "goal", "daysPerWeek");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePlanDay_templateId_dayOfWeek_key" ON "TemplatePlanDay"("templateId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "TemplateExercise_templateDayId_orderIdx_idx" ON "TemplateExercise"("templateDayId", "orderIdx");

-- CreateIndex
CREATE INDEX "WorkoutPlan_userId_active_idx" ON "WorkoutPlan"("userId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "PlanDay_planId_dayOfWeek_key" ON "PlanDay"("planId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "PlanExercise_planDayId_orderIdx_idx" ON "PlanExercise"("planDayId", "orderIdx");

-- CreateIndex
CREATE INDEX "WorkoutSession_userId_date_idx" ON "WorkoutSession"("userId", "date");

-- CreateIndex
CREATE INDEX "SessionSet_sessionId_idx" ON "SessionSet"("sessionId");

-- CreateIndex
CREATE INDEX "SessionSet_libraryId_idx" ON "SessionSet"("libraryId");

-- CreateIndex
CREATE INDEX "BodyMetric_userId_date_idx" ON "BodyMetric"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "BodyMetric_userId_date_key" ON "BodyMetric"("userId", "date");

-- CreateIndex
CREATE INDEX "DailyCalorie_userId_date_idx" ON "DailyCalorie"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyCalorie_userId_date_key" ON "DailyCalorie"("userId", "date");

-- AddForeignKey
ALTER TABLE "TemplatePlanDay" ADD CONSTRAINT "TemplatePlanDay_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "WorkoutPlanTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateExercise" ADD CONSTRAINT "TemplateExercise_templateDayId_fkey" FOREIGN KEY ("templateDayId") REFERENCES "TemplatePlanDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateExercise" ADD CONSTRAINT "TemplateExercise_libraryId_fkey" FOREIGN KEY ("libraryId") REFERENCES "ExerciseLibrary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutPlan" ADD CONSTRAINT "WorkoutPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanDay" ADD CONSTRAINT "PlanDay_planId_fkey" FOREIGN KEY ("planId") REFERENCES "WorkoutPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanExercise" ADD CONSTRAINT "PlanExercise_planDayId_fkey" FOREIGN KEY ("planDayId") REFERENCES "PlanDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanExercise" ADD CONSTRAINT "PlanExercise_libraryId_fkey" FOREIGN KEY ("libraryId") REFERENCES "ExerciseLibrary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSession" ADD CONSTRAINT "WorkoutSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSession" ADD CONSTRAINT "WorkoutSession_planDayId_fkey" FOREIGN KEY ("planDayId") REFERENCES "PlanDay"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionSet" ADD CONSTRAINT "SessionSet_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WorkoutSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionSet" ADD CONSTRAINT "SessionSet_libraryId_fkey" FOREIGN KEY ("libraryId") REFERENCES "ExerciseLibrary"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BodyMetric" ADD CONSTRAINT "BodyMetric_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyCalorie" ADD CONSTRAINT "DailyCalorie_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
