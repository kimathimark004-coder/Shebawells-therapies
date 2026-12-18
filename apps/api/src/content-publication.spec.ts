import assert from "node:assert/strict";
import { test } from "node:test";
import {
  approvedJournalSlugs,
  visibleServiceSlugs,
} from "@sheba/shared";

test("production service allowlist excludes every draft service", () => {
  assert.deepEqual(visibleServiceSlugs(false), []);
});

test("staging preview can show draft services but never an unapproved journal", () => {
  assert.deepEqual(visibleServiceSlugs(true), [
    "individual-therapy",
    "couples-counselling",
    "group-sessions",
  ]);
  assert.deepEqual(approvedJournalSlugs(), []);
});
