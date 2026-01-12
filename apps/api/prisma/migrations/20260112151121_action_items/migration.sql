/*
  Warnings:

  - You are about to drop the column `actionItems` on the `ThreadInsight` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ThreadInsight" DROP COLUMN "actionItems";

-- CreateTable
CREATE TABLE "ActionItem" (
    "id" TEXT NOT NULL,
    "threadInsightId" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActionItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActionItem_threadInsightId_idx" ON "ActionItem"("threadInsightId");

-- AddForeignKey
ALTER TABLE "ActionItem" ADD CONSTRAINT "ActionItem_threadInsightId_fkey" FOREIGN KEY ("threadInsightId") REFERENCES "ThreadInsight"("id") ON DELETE CASCADE ON UPDATE CASCADE;
