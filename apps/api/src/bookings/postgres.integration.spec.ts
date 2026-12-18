import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { DateTime } from "luxon";
import { AvailabilityService } from "../availability/availability.service";
import { PrismaService } from "../prisma/prisma.service";

test("PostgreSQL rejects concurrent overlapping active appointments", {
  skip: process.env.RUN_DB_INTEGRATION !== "true",
}, async () => {
  const prisma = new PrismaService();
  await prisma.$connect();
  const slug = `collision-${randomBytes(8).toString("hex")}`;
  let serviceId: string | undefined;
  try {
    const service = await prisma.service.create({
      data: { name: "Integration fixture", slug, summary: "Private test service.", description: "Never visible.", durationMinutes: 45, isPublic: false },
    });
    serviceId = service.id;
    const startAt = new Date(Date.now() + 100 * 24 * 60 * 60 * 1000);
    startAt.setUTCMinutes(0, 0, 0);
    const endAt = new Date(startAt.getTime() + 45 * 60_000);
    const busyUntil = new Date(endAt.getTime() + 15 * 60_000);
    const create = (suffix: string) => prisma.booking.create({
      data: {
        reference: `SW-${randomBytes(8).toString("hex").toUpperCase()}`,
        serviceId: service!.id,
        clientName: `Test ${suffix}`,
        clientEmail: `test-${suffix.toLowerCase()}@example.test`,
        startAt,
        endAt,
        busyUntil,
        timezone: "Etc/UTC",
        status: "PENDING",
      },
    });
    const results = await Promise.allSettled([create("One"), create("Two")]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  } finally {
    if (serviceId) {
      await prisma.booking.deleteMany({ where: { serviceId } });
      await prisma.service.delete({ where: { id: serviceId } });
    }
    await prisma.$disconnect();
  }
});

test("availability exceptions preserve their calendar date east of UTC", {
  skip: process.env.RUN_DB_INTEGRATION !== "true",
}, async () => {
  const prisma = new PrismaService();
  await prisma.$connect();
  const timezone = "Africa/Nairobi";
  const date = DateTime.fromJSDate(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), { zone: timezone }).toISODate();
  let exceptionId: string | undefined;
  try {
    if (!date) throw new Error("Could not calculate the integration date.");
    const service = await prisma.service.findUnique({ where: { slug: "individual-therapy" } });
    if (!service) throw new Error("The configured service is not seeded for the integration test.");
    const exception = await prisma.availabilityException.create({
      data: {
        date: new Date(`${date}T00:00:00.000Z`),
        isAvailable: true,
        startTime: "09:00",
        endTime: "11:00",
        createdById: "integration-test",
      },
    });
    exceptionId = exception.id;
    const result = await new AvailabilityService(prisma).forServiceDate(service.id, date);
    assert.deepEqual(result.slots.map((slot) => slot.localTime), ["09:00", "09:30"]);
  } finally {
    if (exceptionId) await prisma.availabilityException.delete({ where: { id: exceptionId } });
    await prisma.$disconnect();
  }
});
