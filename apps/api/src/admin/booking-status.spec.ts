import assert from "node:assert/strict";
import { test } from "node:test";
import { isAllowedBookingTransition } from "./admin-bookings.controller";

test("booking statuses allow only the intended forward transitions", () => {
  assert.equal(isAllowedBookingTransition("PENDING", "CONFIRMED"), true);
  assert.equal(isAllowedBookingTransition("PENDING", "CANCELLED"), true);
  assert.equal(isAllowedBookingTransition("CONFIRMED", "COMPLETED"), true);
  assert.equal(isAllowedBookingTransition("CONFIRMED", "CANCELLED"), true);
  assert.equal(isAllowedBookingTransition("COMPLETED", "CONFIRMED"), false);
  assert.equal(isAllowedBookingTransition("CANCELLED", "PENDING"), false);
  assert.equal(isAllowedBookingTransition("UNKNOWN", "CONFIRMED"), false);
});
