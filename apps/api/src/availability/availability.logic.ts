import { DateTime } from "luxon";

export interface OpeningRule {
  weekday: number;
  startTime: string;
  endTime: string;
}

export interface OccupiedInterval {
  startAt: Date;
  busyUntil: Date;
}

export interface SlotOptions {
  date: string;
  timezone: string;
  rules: OpeningRule[];
  exception?: { isAvailable: boolean; startTime: string | null; endTime: string | null } | null;
  durationMinutes: number;
  bufferMinutes: number;
  intervalMinutes: number;
  minimumNoticeHours: number;
  bookingHorizonDays: number;
  existing: OccupiedInterval[];
  now?: Date;
}

export function generateSlots(options: SlotOptions) {
  const {
    date, timezone, durationMinutes, bufferMinutes, intervalMinutes, minimumNoticeHours,
    bookingHorizonDays, existing, now = new Date(),
  } = options;
  const day = DateTime.fromISO(date, { zone: timezone }).startOf("day");
  if (!day.isValid || day.toISODate() !== date || intervalMinutes < 5) return [];
  const today = DateTime.fromJSDate(now, { zone: timezone }).startOf("day");
  const maxDay = today.plus({ days: bookingHorizonDays });
  if (day < today || day > maxDay) return [];
  if (options.exception && !options.exception.isAvailable) return [];
  const exception = options.exception;
  const openings = exception?.isAvailable && exception.startTime && exception.endTime
    ? [{ weekday: day.weekday % 7, startTime: exception.startTime, endTime: exception.endTime }]
    : options.rules.filter((rule) => rule.weekday === day.weekday % 7);
  const earliest = DateTime.fromJSDate(now).plus({ hours: minimumNoticeHours }).toMillis();
  const candidates: Array<{ startsAt: string; localTime: string; timezone: string; utcOffset: string }> = [];
  for (const opening of openings) {
    const startParts = opening.startTime.split(":").map(Number);
    const endParts = opening.endTime.split(":").map(Number);
    const openAt = day.set({ hour: startParts[0], minute: startParts[1], second: 0, millisecond: 0 });
    const closeAt = day.set({ hour: endParts[0], minute: endParts[1], second: 0, millisecond: 0 });
    if (!openAt.isValid || !closeAt.isValid || closeAt <= openAt) continue;
    for (let cursor = openAt; cursor.plus({ minutes: durationMinutes + bufferMinutes }) <= closeAt; cursor = cursor.plus({ minutes: intervalMinutes })) {
      const localTime = cursor.toFormat("HH:mm");
      if (cursor.toISODate() !== date || cursor.hour !== Number(localTime.slice(0, 2)) || cursor.minute !== Number(localTime.slice(3))) continue;
      const occupiedTo = cursor.plus({ minutes: durationMinutes + bufferMinutes });
      if (cursor.toMillis() < earliest) continue;
      const overlaps = existing.some((item) => cursor.toMillis() < item.busyUntil.getTime() && occupiedTo.toMillis() > item.startAt.getTime());
      if (!overlaps) candidates.push({ startsAt: cursor.toUTC().toISO()!, localTime, timezone, utcOffset: cursor.toFormat("ZZ") });
    }
  }
  const timeCounts = new Map<string, number>();
  for (const candidate of candidates) timeCounts.set(candidate.localTime, (timeCounts.get(candidate.localTime) || 0) + 1);
  return candidates.map(({ utcOffset, ...candidate }) => ({
    ...candidate,
    localTime: timeCounts.get(candidate.localTime)! > 1 ? `${candidate.localTime} UTC${utcOffset}` : candidate.localTime,
  }));
}
