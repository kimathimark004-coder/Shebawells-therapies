import assert from "node:assert/strict";
import { test } from "node:test";
import { BadRequestException, ConflictException, ServiceUnavailableException } from "@nestjs/common";
import { BookingsService } from "./bookings.service";
import { AvailabilityService } from "../availability/availability.service";
import { PrismaService } from "../prisma/prisma.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

const approvedLegalRows = [
  { key: "privacyLawfulBasis", value: "Lawful basis confirmed." },
  { key: "privacyProviders", value: "Providers confirmed." },
  { key: "privacyRetention", value: "Retention confirmed." },
  { key: "privacyOdpcStatus", value: "ODPC status confirmed." },
  { key: "privacyApproved", value: "true" },
  { key: "termsPaymentTerms", value: "Payment terms confirmed." },
  { key: "termsCancellationRules", value: "Cancellation rules confirmed." },
  { key: "termsDisputeWording", value: "Dispute wording confirmed." },
  { key: "termsApproved", value: "true" },
];

test("returns the booking committed by a concurrent request after an overlap conflict", async () => {
  const existing = { reference: "SW-EXISTING", status: "PENDING" };
  let lookupCount = 0;
  const prisma = {
    appSetting: { findMany: async () => approvedLegalRows },
    booking: {
      findUnique: async () => {
        lookupCount += 1;
        return lookupCount === 1 ? null : existing;
      },
      create: async () => {
        throw { code: "P2004" };
      },
    },
    service: {
      findFirst: async () => ({ id: "service-id", durationMinutes: 30, bufferMinutes: 0 }),
    },
  } as unknown as PrismaService;
  const availability = {
    validateExactSlot: async () => ({ timezone: "Etc/UTC" }),
  } as unknown as AvailabilityService;
  const limits = { check: async () => undefined } as unknown as RateLimitService;
  const service = new BookingsService(prisma, availability, limits);
  const result = await service.request(
    {
      serviceId: "service-id",
      startsAt: "2026-12-29T10:00:00.000Z",
      clientName: "Example Client",
      clientEmail: "client@example.test",
    },
    "concurrent-test",
    "00000000-0000-4000-8000-000000000001",
  );
  assert.deepEqual(result, existing);
  assert.equal(lookupCount, 2);
});

test("blocks booking submission with 503 when Privacy or Terms are not approved", async () => {
  const prisma = {
    appSetting: { findMany: async () => [{ key: "privacyApproved", value: "false" }] },
  } as unknown as PrismaService;
  const availability = {} as unknown as AvailabilityService;
  const limits = { check: async () => undefined } as unknown as RateLimitService;
  const service = new BookingsService(prisma, availability, limits);

  await assert.rejects(
    () =>
      service.request(
        {
          serviceId: "service-id",
          startsAt: "2026-12-29T10:00:00.000Z",
          clientName: "Example Client",
          clientEmail: "client@example.test",
        },
        "legal-gate-test",
      ),
    (error: unknown) => error instanceof ServiceUnavailableException,
  );
});

test("maps PostgreSQL 23P01 overlap violation to 409 ConflictException", async () => {
  const prisma = {
    appSetting: { findMany: async () => approvedLegalRows },
    booking: {
      findUnique: async () => null,
      create: async () => {
        throw { code: "P2010", meta: { code: "23P01" } };
      },
    },
    service: {
      findFirst: async () => ({ id: "service-id", durationMinutes: 60, bufferMinutes: 15 }),
    },
  } as unknown as PrismaService;
  const availability = {
    validateExactSlot: async () => ({ timezone: "Africa/Nairobi" }),
  } as unknown as AvailabilityService;
  const limits = { check: async () => undefined } as unknown as RateLimitService;
  const service = new BookingsService(prisma, availability, limits);

  await assert.rejects(
    () =>
      service.request(
        {
          serviceId: "service-id",
          startsAt: "2026-12-29T10:00:00.000Z",
          clientName: "Example Client",
          clientEmail: "client@example.test",
        },
        "overlap-23p01-test",
      ),
    (error: unknown) => error instanceof ConflictException,
  );
});

test("rejects malformed idempotency key and non-UTC appointment time", async () => {
  const prisma = {
    appSetting: { findMany: async () => approvedLegalRows },
    booking: { findUnique: async () => null },
    service: {
      findFirst: async () => ({ id: "service-id", durationMinutes: 60, bufferMinutes: 0 }),
    },
  } as unknown as PrismaService;
  const availability = {
    validateExactSlot: async () => ({ timezone: "Africa/Nairobi" }),
  } as unknown as AvailabilityService;
  const limits = { check: async () => undefined } as unknown as RateLimitService;
  const service = new BookingsService(prisma, availability, limits);

  await assert.rejects(
    () =>
      service.request(
        {
          serviceId: "service-id",
          startsAt: "2026-12-29T10:00:00.000Z",
          clientName: "Example Client",
          clientEmail: "client@example.test",
        },
        "bad-key-test",
        "not-a-uuid",
      ),
    (error: unknown) => error instanceof BadRequestException,
  );

  await assert.rejects(
    () =>
      service.request(
        {
          serviceId: "service-id",
          startsAt: "2026-12-29 10:00",
          clientName: "Example Client",
          clientEmail: "client@example.test",
        },
        "bad-date-test",
      ),
    (error: unknown) => error instanceof BadRequestException,
  );
});
