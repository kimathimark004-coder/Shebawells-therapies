import assert from "node:assert/strict";
import { test } from "node:test";
import { siteContent } from "@sheba/shared";
import { PublicSettingsController } from "./public-settings.controller";

test("public settings expose only approved identity and contact fields", () => {
  const settings = new PublicSettingsController().settings();

  assert.deepEqual(settings, {
    displayName: siteContent.identity.name.value,
    publicEmail: siteContent.contact.publicDetails.value.email,
    publicPhone: siteContent.contact.publicDetails.value.phones[0],
    publicPhones: siteContent.contact.publicDetails.value.phones,
    bookingTimezone: siteContent.booking.timezone.value,
  });
  assert.equal("bookingPolicy" in settings, false);
  assert.equal("notificationEmail" in settings, false);
});
