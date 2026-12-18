import assert from "node:assert/strict";
import { test } from "node:test";
import { BookingsService } from "./bookings.service";
import { AvailabilityService } from "../availability/availability.service";
import { PrismaService } from "../prisma/prisma.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

test("returns the booking committed by a concurrent request after an overlap conflict", async () => {
  const existing = { reference: "SW-EXISTING", status: "PENDING" };
  let lookupCount = 0;
  const prisma = {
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

  const result = await service.request({
    serviceId: "service-id",
    startsAt: "2026-12-29T10:00:00.000Z",
    clientName: "Example Client",
    clientEmail: "client@example.test",
  }, "concurrent-test", "00000000-0000-4000-8000-000000000001");

  assert.deepEqual(result, existing);
  assert.equal(lookupCount, 2);
});
