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

test("no journal article is auto-published from config", () => {
  assert.deepEqual(approvedJournalSlugs(), []);
});
