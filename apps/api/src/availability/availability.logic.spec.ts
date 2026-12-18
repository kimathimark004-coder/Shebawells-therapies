import assert from "node:assert/strict";
import { test } from "node:test";
import { generateSlots } from "./availability.logic";

const common = {
  date: "2027-01-11",
  timezone: "America/New_York",
  rules: [{ weekday: 1, startTime: "09:00", endTime: "11:00" }],
  durationMinutes: 50,
  bufferMinutes: 10,
  intervalMinutes: 30,
  minimumNoticeHours: 0,
  bookingHorizonDays: 60,
  existing: [],
  now: new Date("2027-01-01T12:00:00Z"),
};

test("generates local slots within opening hours and applies service buffer", () => {
  const slots = generateSlots(common);
  assert.deepEqual(slots.map((slot) => slot.localTime), ["09:00", "09:30", "10:00"]);
  assert.equal(slots[0].startsAt, "2027-01-11T14:00:00.000Z");
});

test("skips dates outside the horizon and blocked exceptions", () => {
  assert.deepEqual(generateSlots({ ...common, date: "2027-04-01" }), []);
  assert.deepEqual(generateSlots({ ...common, exception: { isAvailable: false, startTime: null, endTime: null } }), []);
});

test("removes a candidate whose service and buffer overlap a reservation", () => {
  const slots = generateSlots({
    ...common,
    existing: [{ startAt: new Date("2027-01-11T14:30:00Z"), busyUntil: new Date("2027-01-11T15:00:00Z") }],
  });
  assert.deepEqual(slots.map((slot) => slot.localTime), ["10:00"]);
});

test("uses the business timezone across a daylight-saving boundary", () => {
  const slots = generateSlots({
    ...common,
    date: "2027-03-15",
    now: new Date("2027-03-01T12:00:00Z"),
  });
  assert.equal(slots[0].startsAt, "2027-03-15T13:00:00.000Z");
});

test("does not shift date-only values or create nonexistent spring-forward times", () => {
  const slots = generateSlots({
    ...common,
    date: "2027-03-14",
    rules: [{ weekday: 0, startTime: "01:00", endTime: "04:00" }],
    durationMinutes: 30,
    bufferMinutes: 0,
    now: new Date("2027-03-01T12:00:00Z"),
  });
  assert.ok(slots.every((slot) => slot.localTime !== "02:00" && slot.localTime !== "02:30"));
});

test("disambiguates repeated local times when daylight saving time ends", () => {
  const slots = generateSlots({
    ...common,
    date: "2027-11-07",
    rules: [{ weekday: 0, startTime: "01:00", endTime: "02:00" }],
    durationMinutes: 30,
    bufferMinutes: 0,
    intervalMinutes: 30,
    now: new Date("2027-11-01T12:00:00Z"),
  });
  assert.deepEqual(slots.map((slot) => slot.localTime), ["01:00 UTC-04:00", "01:30 UTC-04:00", "01:00 UTC-05:00", "01:30 UTC-05:00"]);
});
