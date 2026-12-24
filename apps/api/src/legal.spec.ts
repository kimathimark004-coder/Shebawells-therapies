import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateLegalReadiness,
  hasUnresolvedPlaceholder,
  isValidPaymentPhone,
  safeHttpsUrl,
} from "@sheba/shared";

const fullApprovedValues = {
  privacyLawfulBasis: "Consent and legitimate interest under Kenya Data Protection Act, 2019.",
  privacyProviders: "Hosted on verified production cloud and database providers.",
  privacyRetention: "Records retained strictly for legal and clinical record obligations.",
  privacyOdpcStatus: "Registration details confirmed by the practice owner.",
  privacyApproved: "true",
  termsPaymentTerms: "Payment timing and accepted methods confirmed by the practice.",
  termsCancellationRules: "Cancellation and rescheduling notice confirmed by the practice.",
  termsDisputeWording: "Governed by the laws of Kenya with direct resolution first.",
  termsApproved: "true",
};

test("hasUnresolvedPlaceholder rejects empty strings and draft markers", () => {
  assert.equal(hasUnresolvedPlaceholder(""), true);
  assert.equal(hasUnresolvedPlaceholder("   "), true);
  assert.equal(hasUnresolvedPlaceholder("[TO BE CONFIRMED BY DORCAS]"), true);
  assert.equal(hasUnresolvedPlaceholder("TBD by counsel"), true);
  assert.equal(hasUnresolvedPlaceholder("TODO fill retention"), true);
  assert.equal(hasUnresolvedPlaceholder("Lorem ipsum dolor"), true);
  assert.equal(hasUnresolvedPlaceholder("Confirmed text under Kenyan law."), false);
});

test("evaluateLegalReadiness blocks approval when any confirmation is missing or placeholder", () => {
  const empty = evaluateLegalReadiness({});
  assert.equal(empty.privacyApproved, false);
  assert.equal(empty.termsApproved, false);
  assert.equal(empty.bookingLegalReady, false);
  assert.equal(empty.privacyMissing.length, 4);
  assert.equal(empty.termsMissing.length, 3);

  const partial = evaluateLegalReadiness({
    ...fullApprovedValues,
    privacyOdpcStatus: "[TO BE CONFIRMED BY DORCAS]",
  });
  assert.equal(partial.privacyApproved, false);
  assert.equal(partial.termsApproved, true);
  assert.equal(partial.bookingLegalReady, false);
  assert.deepEqual(partial.privacyMissing, ["ODPC registration status or applicable exemption"]);

  const approved = evaluateLegalReadiness(fullApprovedValues);
  assert.equal(approved.privacyApproved, true);
  assert.equal(approved.termsApproved, true);
  assert.equal(approved.bookingLegalReady, true);
});

test("isValidPaymentPhone and safeHttpsUrl validate inputs strictly", () => {
  assert.equal(isValidPaymentPhone(""), false);
  assert.equal(isValidPaymentPhone("abc"), false);
  assert.equal(isValidPaymentPhone("0720 123 456"), true);
  assert.equal(isValidPaymentPhone("+254 720 123 456"), true);
  assert.equal(safeHttpsUrl("https://maps.google.com/?q=Nairobi"), "https://maps.google.com/?q=Nairobi");
  assert.equal(safeHttpsUrl("http://insecure.example"), null);
  assert.equal(safeHttpsUrl("javascript:alert(1)"), null);
});
