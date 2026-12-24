import assert from "node:assert/strict";
import { test } from "node:test";
import { extractYoutubeVideoId, isSafeMediaUrl, siteContent } from "@sheba/shared";
import { PrismaService } from "../prisma/prisma.service";
import { PublicSettingsController } from "./public-settings.controller";

test("public settings expose only approved identity and contact fields", async () => {
  const settings = await new PublicSettingsController().settings();
  assert.equal(settings.displayName, "Shebawells Therapies");
  assert.equal(settings.publicEmail, siteContent.contact.publicDetails.value.email);
  assert.equal(settings.publicPhone, siteContent.contact.publicDetails.value.phones[0]);
  assert.equal(settings.bookingTimezone, siteContent.booking.timezone.value);
  // Unconfirmed payment, cancellation, response time, and policies stay hidden publicly.
  assert.equal(settings.paymentConfirmed, false);
  assert.equal(settings.mpesaNumber, "");
  assert.equal(settings.cancellationConfirmed, false);
  assert.equal(settings.cancellationPolicy, null);
  assert.equal(settings.responseTimeConfirmed, false);
  assert.equal(settings.responseTimeText, null);
  assert.equal(settings.practiceAddress, null);
  assert.equal(settings.practiceMapUrl, null);
  assert.equal(settings.builderName, null);
  assert.equal(settings.privacyApproved, false);
  assert.equal(settings.termsApproved, false);
  assert.equal(settings.bookingLegalReady, false);
  assert.equal(settings.privacyPolicy, null);
  assert.equal(settings.termsPolicy, null);
  assert.equal("bookingPolicy" in settings, false);
  assert.equal("notificationEmail" in settings, false);
});

test("public settings never leak unconfirmed M-Pesa, unsafe map URLs, or draft legal text", async () => {
  const prisma = {
    appSetting: {
      findMany: async () => [
        { key: "mpesaNumber", value: "0720 312451" },
        { key: "paymentConfirmed", value: "false" },
        { key: "practiceMapUrl", value: "javascript:alert(1)" },
        { key: "privacyLawfulBasis", value: "Draft internal text" },
        { key: "privacyApproved", value: "false" },
      ],
    },
  } as unknown as PrismaService;
  const settings = await new PublicSettingsController(prisma).settings();
  assert.equal(settings.paymentConfirmed, false);
  assert.equal(settings.mpesaNumber, "");
  assert.equal(settings.practiceMapUrl, null);
  assert.equal(settings.privacyApproved, false);
  assert.equal(settings.privacyPolicy, null);
  assert.equal(settings.bookingLegalReady, false);
});

test("media helpers accept only valid YouTube URLs and safe image URLs", () => {
  assert.equal(extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(extractYoutubeVideoId("javascript:alert(1)"), null);
  assert.equal(isSafeMediaUrl("/images/therapy-room.webp"), true);
  assert.equal(isSafeMediaUrl("https://example.com/photo.jpg"), true);
  assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
  assert.equal(isSafeMediaUrl("//evil.example/x.jpg"), false);
});
