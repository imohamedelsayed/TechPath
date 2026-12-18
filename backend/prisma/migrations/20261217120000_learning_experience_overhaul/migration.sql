-- CreateEnum
CREATE TYPE "AssessmentStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "AssessmentEvidenceStatus" AS ENUM ('ASSESSED', 'PROVISIONAL', 'INSUFFICIENT_EVIDENCE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ResourceType" ADD VALUE 'PROJECT';
ALTER TYPE "ResourceType" ADD VALUE 'ARTICLE';
ALTER TYPE "ResourceType" ADD VALUE 'CERTIFICATION';

-- AlterEnum
ALTER TYPE "ResourceVerificationStatus" ADD VALUE 'VERIFIED';

-- AlterTable
ALTER TABLE "Recommendation" ADD COLUMN     "assessmentAttemptId" TEXT,
ADD COLUMN     "gaps" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "scoreBreakdown" JSONB,
ADD COLUMN     "startingPoint" TEXT;

-- AlterTable
ALTER TABLE "Resource" ADD COLUMN     "author" TEXT,
ADD COLUMN     "estimatedMinutes" INTEGER,
ADD COLUMN     "lastReviewedAt" TIMESTAMP(3),
ADD COLUMN     "provider" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "RoadmapStage" ADD COLUMN     "learningObjectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "projectBrief" TEXT;

-- AlterTable
ALTER TABLE "RoadmapTopic" ADD COLUMN     "activityType" TEXT NOT NULL DEFAULT 'CONCEPT',
ADD COLUMN     "completionCriteria" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "estimatedMinutes" INTEGER NOT NULL DEFAULT 60;

-- AlterTable
ALTER TABLE "Track" ADD COLUMN     "estimatedHours" INTEGER NOT NULL DEFAULT 120,
ADD COLUMN     "expectedOutcomes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "familyId" TEXT,
ADD COLUMN     "learningObjectives" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "UserPreferences" ADD COLUMN     "background" TEXT,
ADD COLUMN     "careerGoal" TEXT,
ADD COLUMN     "preferredPricing" "PricingClassification"[] DEFAULT ARRAY[]::"PricingClassification"[],
ADD COLUMN     "preferredResourceTypes" "ResourceType"[] DEFAULT ARRAY[]::"ResourceType"[];

-- AlterTable
ALTER TABLE "UserRoadmap" ADD COLUMN     "assessmentAttemptId" TEXT,
ADD COLUMN     "planSnapshot" JSONB;

-- CreateTable
CREATE TABLE "TrackFamily" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "learningObjectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "expectedOutcomes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackFamily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackFamilyPrerequisite" (
    "familyId" TEXT NOT NULL,
    "prerequisiteId" TEXT NOT NULL,

    CONSTRAINT "TrackFamilyPrerequisite_pkey" PRIMARY KEY ("familyId","prerequisiteId")
);

-- CreateTable
CREATE TABLE "ResourceFamily" (
    "resourceId" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,

    CONSTRAINT "ResourceFamily_pkey" PRIMARY KEY ("resourceId","familyId")
);

-- CreateTable
CREATE TABLE "AssessmentQuestion" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "skillId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "difficulty" "Difficulty" NOT NULL,
    "prompt" TEXT NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "AssessmentQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentOption" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AssessmentOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "AssessmentStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "evidenceStatus" "AssessmentEvidenceStatus" NOT NULL DEFAULT 'INSUFFICIENT_EVIDENCE',
    "resultLevel" "Difficulty",
    "score" DOUBLE PRECISION,
    "answerCount" INTEGER NOT NULL DEFAULT 0,
    "levelScores" JSONB,
    "weakSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "AssessmentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentAnswer" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssessmentAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TrackFamily_slug_key" ON "TrackFamily"("slug");

-- CreateIndex
CREATE INDEX "ResourceFamily_familyId_idx" ON "ResourceFamily"("familyId");

-- CreateIndex
CREATE INDEX "AssessmentQuestion_familyId_version_difficulty_active_idx" ON "AssessmentQuestion"("familyId", "version", "difficulty", "active");

-- CreateIndex
CREATE INDEX "AssessmentOption_questionId_idx" ON "AssessmentOption"("questionId");

-- CreateIndex
CREATE INDEX "AssessmentAttempt_userId_familyId_startedAt_idx" ON "AssessmentAttempt"("userId", "familyId", "startedAt");

-- CreateIndex
CREATE INDEX "AssessmentAnswer_attemptId_createdAt_idx" ON "AssessmentAnswer"("attemptId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentAnswer_attemptId_questionId_key" ON "AssessmentAnswer"("attemptId", "questionId");

-- CreateIndex
CREATE INDEX "Resource_provider_language_pricing_idx" ON "Resource"("provider", "language", "pricing");

-- CreateIndex
CREATE INDEX "Track_familyId_difficulty_idx" ON "Track"("familyId", "difficulty");

-- AddForeignKey
ALTER TABLE "Track" ADD CONSTRAINT "Track_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "TrackFamily"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackFamilyPrerequisite" ADD CONSTRAINT "TrackFamilyPrerequisite_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "TrackFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackFamilyPrerequisite" ADD CONSTRAINT "TrackFamilyPrerequisite_prerequisiteId_fkey" FOREIGN KEY ("prerequisiteId") REFERENCES "TrackFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceFamily" ADD CONSTRAINT "ResourceFamily_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceFamily" ADD CONSTRAINT "ResourceFamily_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "TrackFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRoadmap" ADD CONSTRAINT "UserRoadmap_assessmentAttemptId_fkey" FOREIGN KEY ("assessmentAttemptId") REFERENCES "AssessmentAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommendation" ADD CONSTRAINT "Recommendation_assessmentAttemptId_fkey" FOREIGN KEY ("assessmentAttemptId") REFERENCES "AssessmentAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentQuestion" ADD CONSTRAINT "AssessmentQuestion_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "TrackFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentQuestion" ADD CONSTRAINT "AssessmentQuestion_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentOption" ADD CONSTRAINT "AssessmentOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AssessmentQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAttempt" ADD CONSTRAINT "AssessmentAttempt_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "TrackFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAnswer" ADD CONSTRAINT "AssessmentAnswer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "AssessmentAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAnswer" ADD CONSTRAINT "AssessmentAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AssessmentQuestion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentAnswer" ADD CONSTRAINT "AssessmentAnswer_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "AssessmentOption"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
