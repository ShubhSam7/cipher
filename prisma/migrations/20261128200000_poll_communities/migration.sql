-- AlterTable
ALTER TABLE "polls" ADD COLUMN     "communityId" TEXT;

-- CreateIndex
CREATE INDEX "polls_communityId_idx" ON "polls"("communityId");

-- AddForeignKey
ALTER TABLE "polls" ADD CONSTRAINT "polls_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

