import { siteContent } from "@sheba/shared";
import { PrismaClient } from "../generated/client";
import argon2 from "argon2";

const prisma = new PrismaClient();
let operation = "database setup";

async function main() {
  operation = "practice settings";
  const defaults = {
    // Private operational defaults: 24 hours' notice and a 60-day window; neither is public policy.
    minimumNoticeHours: String(siteContent.booking.minimumNoticeHours.value),
    bookingWindowDays: String(siteContent.booking.bookingWindowDays.value),
  };
  for (const [key, value] of Object.entries(defaults)) {
    await prisma.appSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  for (const [sortOrder, item] of siteContent.services.entries()) {
    operation = "practice service";
    const service = item.value;
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {
        name: service.name,
        summary: service.summary,
        description: service.description,
        durationMinutes: service.durationMinutes,
        bufferMinutes: siteContent.booking.bufferMinutes.value,
        sortOrder,
        isPublic: true,
        isActive: true,
      },
      create: {
        name: service.name,
        slug: service.slug,
        summary: service.summary,
        description: service.description,
        durationMinutes: service.durationMinutes,
        bufferMinutes: siteContent.booking.bufferMinutes.value,
        sortOrder,
        isPublic: true,
        isActive: true,
      },
    });
  }

  await prisma.availabilityRule.deleteMany({
    where: { id: { startsWith: "demo-weekday-" } },
  });

  for (const hours of siteContent.booking.weeklyHours.value) {
    operation = "weekly availability";
    const id = `practice-weekday-${hours.weekday}`;
    await prisma.availabilityRule.upsert({
      where: { id },
      update: { startTime: hours.start, endTime: hours.end, active: true },
      create: {
        id,
        weekday: hours.weekday,
        startTime: hours.start,
        endTime: hours.end,
        active: true,
      },
    });
  }
  await prisma.availabilityRule.updateMany({
    where: { id: "practice-weekday-0" },
    data: { active: false },
  });


  for (const entry of siteContent.journal.articles) {
    if (entry.status !== "APPROVED") continue;
    operation = "journal setup";
    const article = entry.value;
    await prisma.journalPost.upsert({
      where: { slug: article.slug },
      update: {},
      create: {
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        body: { blocks: article.body.blocks.map((block) => ({ type: block.type, text: block.text })) },
        status: "PUBLISHED",
        authorDisplayName: article.authorDisplayName,
        publishedAt: new Date(article.publishedAt),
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
    console.error(`Database setup failed during ${operation}${code}. Check the configured database and private setup values.`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
