import assert from "node:assert/strict";
import { test } from "node:test";
import {
  approvedJournalSlugs,
  visibleServiceSlugs,
} from "@sheba/shared";

test("production service allowlist includes all approved services", () => {
  assert.deepEqual(visibleServiceSlugs(false), [
    "individual-therapy",
    "couples-counselling",
    "group-sessions",
  ]);
});

test("journal exposes only owner-approved articles", () => {
  assert.deepEqual(visibleServiceSlugs(true), [
    "individual-therapy",
    "couples-counselling",
    "group-sessions",
  ]);
  assert.deepEqual(approvedJournalSlugs(), [
    "understanding-anxiety-and-gentle-ways-to-cope",
  ]);
});
