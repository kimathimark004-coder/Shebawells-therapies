CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "AdminRole" AS ENUM ('ADMIN');
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED');
CREATE TYPE "JournalStatus" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "AdminUser" (
  "id" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'ADMIN', "active" BOOLEAN NOT NULL DEFAULT true,
  "lastLoginAt" TIMESTAMPTZ(3), "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

CREATE TABLE "Service" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL, "summary" TEXT NOT NULL,
  "description" TEXT NOT NULL, "durationMinutes" INTEGER NOT NULL, "bufferMinutes" INTEGER NOT NULL DEFAULT 0,
  "priceMinor" INTEGER, "currency" TEXT, "isPublic" BOOLEAN NOT NULL DEFAULT false, "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Service_slug_key" ON "Service"("slug");

CREATE TABLE "AvailabilityRule" (
  "id" TEXT NOT NULL, "weekday" INTEGER NOT NULL, "startTime" TEXT NOT NULL, "endTime" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "AvailabilityRule_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AvailabilityRule_weekday_active_idx" ON "AvailabilityRule"("weekday", "active");

CREATE TABLE "AvailabilityException" (
  "id" TEXT NOT NULL, "date" DATE NOT NULL, "isAvailable" BOOLEAN NOT NULL DEFAULT false,
  "startTime" TEXT, "endTime" TEXT, "reason" TEXT, "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AvailabilityException_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AvailabilityException_date_key" ON "AvailabilityException"("date");

CREATE TABLE "Booking" (
  "id" TEXT NOT NULL, "reference" TEXT NOT NULL, "idempotencyKey" TEXT, "serviceId" TEXT NOT NULL, "clientName" TEXT NOT NULL,
  "clientEmail" TEXT NOT NULL, "clientPhone" TEXT, "logisticalNote" TEXT, "adminNotes" TEXT,
  "startAt" TIMESTAMPTZ(3) NOT NULL, "endAt" TIMESTAMPTZ(3) NOT NULL, "busyUntil" TIMESTAMPTZ(3) NOT NULL, "timezone" TEXT NOT NULL,
  "status" "BookingStatus" NOT NULL DEFAULT 'PENDING', "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");
CREATE UNIQUE INDEX "Booking_idempotencyKey_key" ON "Booking"("idempotencyKey");
CREATE INDEX "Booking_startAt_status_idx" ON "Booking"("startAt", "status");
CREATE INDEX "Booking_status_createdAt_idx" ON "Booking"("status", "createdAt");
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_no_overlapping_active_slots" EXCLUDE USING gist
  (tstzrange("startAt", "busyUntil", '[)') WITH &&)
  WHERE ("status" IN ('PENDING', 'CONFIRMED'));

CREATE TABLE "JournalPost" (
  "id" TEXT NOT NULL, "title" TEXT NOT NULL, "slug" TEXT NOT NULL, "excerpt" TEXT NOT NULL, "body" JSONB NOT NULL,
  "status" "JournalStatus" NOT NULL DEFAULT 'DRAFT', "authorDisplayName" TEXT,
  "publishedAt" TIMESTAMPTZ(3), "seoTitle" TEXT, "seoDescription" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "JournalPost_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "JournalPost_slug_key" ON "JournalPost"("slug");
CREATE INDEX "JournalPost_status_publishedAt_idx" ON "JournalPost"("status", "publishedAt");

CREATE TABLE "ContactInquiry" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "message" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "ContactInquiry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ContactInquiry_expiresAt_idx" ON "ContactInquiry"("expiresAt");

CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL, "actorId" TEXT NOT NULL, "action" TEXT NOT NULL, "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL, "metadata" JSONB, "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");
CREATE INDEX "AuditEvent_targetType_targetId_idx" ON "AuditEvent"("targetType", "targetId");
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "RateLimitCounter" (
  "key" TEXT NOT NULL, "hits" INTEGER NOT NULL DEFAULT 0, "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL, CONSTRAINT "RateLimitCounter_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RateLimitCounter_expiresAt_idx" ON "RateLimitCounter"("expiresAt");

CREATE TABLE "AppSetting" (
  "key" TEXT NOT NULL, "value" TEXT NOT NULL, "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "session" (
  "sid" VARCHAR NOT NULL, "sess" JSON NOT NULL, "expire" TIMESTAMP(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);
CREATE INDEX "IDX_session_expire" ON "session"("expire");
