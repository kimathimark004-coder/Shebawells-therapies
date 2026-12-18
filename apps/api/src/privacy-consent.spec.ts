import assert from "node:assert/strict";
import { test } from "node:test";
import { validate } from "class-validator";
import { CreateBookingDto } from "./bookings/bookings.controller";
import { ContactDto } from "./contact/contact.controller";

function bookingDto(privacyAccepted?: unknown) {
  const dto = Object.assign(new CreateBookingDto(), {
    serviceId: "service-id",
    startsAt: "2026-12-29T10:00:00.000Z",
    clientName: "Example Client",
    clientEmail: "client@example.test",
  });
  if (privacyAccepted !== undefined) Object.assign(dto, { privacyAccepted });
  return dto;
}

function contactDto(privacyAccepted?: unknown) {
  const dto = Object.assign(new ContactDto(), {
    name: "Example Client",
    email: "client@example.test",
    message: "A practical question about the service.",
  });
  if (privacyAccepted !== undefined) Object.assign(dto, { privacyAccepted });
  return dto;
}

async function hasConsentError(dto: object) {
  return (await validate(dto)).some((error) => error.property === "privacyAccepted");
}

test("booking consent must be explicitly true", async () => {
  assert.equal(await hasConsentError(bookingDto()), true);
  assert.equal(await hasConsentError(bookingDto(false)), true);
  assert.equal(await hasConsentError(bookingDto("true")), true);
  assert.equal(await hasConsentError(bookingDto(true)), false);
});

test("contact consent must be explicitly true", async () => {
  assert.equal(await hasConsentError(contactDto()), true);
  assert.equal(await hasConsentError(contactDto(false)), true);
  assert.equal(await hasConsentError(contactDto("true")), true);
  assert.equal(await hasConsentError(contactDto(true)), false);
});
