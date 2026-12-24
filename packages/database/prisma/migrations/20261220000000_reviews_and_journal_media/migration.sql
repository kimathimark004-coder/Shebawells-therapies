-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "ReviewDisplayMode" AS ENUM ('FIRST_NAME', 'ANONYMOUS');

-- AlterTable Booking
ALTER TABLE "Booking"
  ADD COLUMN "reviewTokenHash" TEXT,
  ADD COLUMN "reviewTokenExpiresAt" TIMESTAMPTZ(3),
  ADD COLUMN "reviewTokenUsedAt" TIMESTAMPTZ(3);

CREATE UNIQUE INDEX "Booking_reviewTokenHash_key" ON "Booking"("reviewTokenHash");

-- AlterTable JournalPost
ALTER TABLE "JournalPost"
  ADD COLUMN "coverImageUrl" TEXT,
  ADD COLUMN "category" TEXT,
  ADD COLUMN "youtubeUrl" TEXT;

-- CreateTable Review
CREATE TABLE "Review" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "displayMode" "ReviewDisplayMode" NOT NULL DEFAULT 'ANONYMOUS',
  "displayName" TEXT NOT NULL,
  "consentToPublish" BOOLEAN NOT NULL,
  "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
  "approvedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Review_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5),
  CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Review_bookingId_key" ON "Review"("bookingId");
CREATE INDEX "Review_status_createdAt_idx" ON "Review"("status", "createdAt");
