import { siteContent } from "@sheba/shared";
import { PrismaClient } from "../generated/client";
import argon2 from "argon2";

const prisma = new PrismaClient();
let operation = "database setup";

async function main() {
  operation = "practice settings";
  const defaults = {
    minimumNoticeHours: String(siteContent.booking.minimumNoticeHours.value),
    bookingWindowDays: String(siteContent.booking.bookingWindowDays.value),
    paymentConfirmed: "false",
    cancellationConfirmed: "false",
    responseTimeConfirmed: "false",
  };
  for (const [key, value] of Object.entries(defaults)) {
    await prisma.appSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  for (const [sortOrder, item] of siteContent.services.entries()) {
    operation = "practice service";
    const service = item.value;
    const isBookable = service.bookableOnline;
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {
        name: service.name,
        summary: service.summary,
        description: service.description,
        durationMinutes: service.durationMinutes,
        bufferMinutes: siteContent.booking.bufferMinutes.value,
        sortOrder,
        isPublic: isBookable,
        isActive: isBookable,
      },
      create: {
        name: service.name,
        slug: service.slug,
        summary: service.summary,
        description: service.description,
        durationMinutes: service.durationMinutes,
        bufferMinutes: siteContent.booking.bufferMinutes.value,
        sortOrder,
        isPublic: isBookable,
        isActive: isBookable,
      },
    });
  }

  // Never invent or seed real therapist hours in production.
  // Explicitly opt in ONLY in development with SEED_DEV_TEST_AVAILABILITY=true.
  if (process.env.NODE_ENV !== "production" && process.env.SEED_DEV_TEST_AVAILABILITY === "true") {
    operation = "development TEST availability";
    const testWeekdays = [1, 2, 3, 4, 5]; // Mon–Fri 09:00–17:00 TEST ONLY
    for (const weekday of testWeekdays) {
      const id = `dev-test-weekday-${weekday}`;
      await prisma.availabilityRule.upsert({
        where: { id },
        update: { startTime: "09:00", endTime: "17:00", active: true },
        create: { id, weekday, startTime: "09:00", endTime: "17:00", active: true },
      });
    }
    console.info("Development TEST availability rules seeded (Mon–Fri 09:00–17:00 Africa/Nairobi).");
  } else {
    // Clean up any legacy demo/guessed rules if they exist without touching therapist-created rules.
    await prisma.availabilityRule.deleteMany({
      where: { id: { startsWith: "demo-weekday-" } },
    });
  }

  for (const entry of siteContent.journal.articles) {
    if (entry.status !== "APPROVED" && entry.status !== "DRAFT") continue;
    operation = "journal setup";
    const article = entry.value;
    await prisma.journalPost.upsert({
      where: { slug: article.slug },
      update: {},
      create: {
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        body: {
          blocks: article.body.blocks.map((block) => ({
            type: block.type,
            text: block.text,
          })),
        },
        status: "DRAFT",
        authorDisplayName: article.authorDisplayName,
        publishedAt: null,
        seoTitle: article.title,
        seoDescription: article.excerpt,
      },
    });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    operation = "administrator setup";
    await prisma.adminUser.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: await argon2.hash(password, {
          type: argon2.argon2id,
        }),
      },
    });
  } else {
    console.info("Administrator creation skipped; private setup is required.");
  }
}

main()
  .catch((error: unknown) => {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? ` (${error.code})`
        : "";
    console.error(
      `Database setup failed during ${operation}${code}. Check the configured database and private setup values.`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
