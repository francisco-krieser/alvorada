/*
  Warnings:

  - You are about to drop the column `json` on the `ThreadInsight` table. All the data in the column will be lost.
  - Added the required column `actionItems` to the `ThreadInsight` table without a default value. This is not possible if the table is not empty.
  - Added the required column `summary` to the `ThreadInsight` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('low', 'medium', 'high');

-- AlterTable
ALTER TABLE "ThreadInsight" DROP COLUMN "json",
ADD COLUMN     "actionItems" JSONB NOT NULL,
ADD COLUMN     "attachmentCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "attachmentMentions" TEXT[],
ADD COLUMN     "attachmentTypes" TEXT[],
ADD COLUMN     "participants" TEXT[],
ADD COLUMN     "requiresResponse" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "summary" TEXT NOT NULL,
ADD COLUMN     "topics" TEXT[],
ADD COLUMN     "urgency" "Urgency" NOT NULL DEFAULT 'medium';

-- CreateIndex
CREATE INDEX "ThreadInsight_urgency_idx" ON "ThreadInsight"("urgency");
