import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DateTime } from "luxon";
import { PrismaService } from "../prisma/prisma.service";
import { generateSlots } from "./availability.logic";
import { bookableServiceSlugs, siteContent } from "@sheba/shared";

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  private async bookingSettings() {
    const rows = await this.prisma.appSetting.findMany({
      where: {
        key: {
          in: ["minimumNoticeHours", "bookingWindowDays"],
        },
      },
    });
    const settings = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
    // These are temporary operational defaults; never expose them as public policy.
    const timezone = siteContent.booking.timezone.value;
    const minimumNoticeHours = Number(
      settings.minimumNoticeHours ??
        siteContent.booking.minimumNoticeHours.value,
    );
    const bookingHorizonDays = Number(
      settings.bookingWindowDays ??
        siteContent.booking.bookingWindowDays.value,
    );
    if (!DateTime.now().setZone(timezone).isValid) {
      throw new Error("Configured booking timezone is invalid.");
    }
    if (!Number.isInteger(minimumNoticeHours) || minimumNoticeHours < 0) {
      throw new Error("Configured minimum booking notice is invalid.");
    }
    if (!Number.isInteger(bookingHorizonDays) || bookingHorizonDays < 1) {
      throw new Error("Configured booking window is invalid.");
    }
    return { timezone, minimumNoticeHours, bookingHorizonDays };
  }

  async timezone() {
    return (await this.bookingSettings()).timezone;
  }

  async forServiceDate(serviceId: string, date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BadRequestException("Date must use YYYY-MM-DD.");
    const preview =
      process.env.NODE_ENV !== "production" ||
      (process.env.DEPLOYMENT_ENV === "staging" &&
        process.env.CONTENT_PREVIEW_DRAFTS === "true");
    const slugs = bookableServiceSlugs(preview);
    if (slugs.length === 0) throw new NotFoundException("Service not found.");
    const service = await this.prisma.service.findFirst({ where: { id: serviceId, isActive: true, isPublic: true, slug: { in: slugs } } });
    if (!service) throw new NotFoundException("Service not found.");
    const { timezone, minimumNoticeHours, bookingHorizonDays } = await this.bookingSettings();
    const day = DateTime.fromISO(date, { zone: timezone });
    if (!day.isValid || day.toISODate() !== date) throw new BadRequestException("Invalid calendar date.");
    const activeRuleCount = await this.prisma.availabilityRule.count({ where: { active: true } });
    const rules = await this.prisma.availabilityRule.findMany({ where: { weekday: day.weekday % 7, active: true } });
    const exception = await this.prisma.availabilityException.findFirst({ where: { date: new Date(`${date}T00:00:00.000Z`) } });
    const start = day.startOf("day").toUTC().toJSDate();
    const end = day.plus({ days: 1 }).startOf("day").toUTC().toJSDate();
    const existing = await this.prisma.booking.findMany({
      where: { startAt: { lt: end }, busyUntil: { gt: start }, status: { in: ["PENDING", "CONFIRMED"] } },
      select: { startAt: true, busyUntil: true },
    });
    const slots = generateSlots({
      date,
      timezone,
      rules,
      exception,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
      intervalMinutes: Number(process.env.BOOKING_SLOT_INTERVAL_MINUTES || 30),
      minimumNoticeHours,
      bookingHorizonDays,
      existing,
    });
    return { date, timezone, hasConfiguredHours: activeRuleCount > 0, slots };
  }

  async validateExactSlot(serviceId: string, startsAt: Date) {
    const timezone = await this.timezone();
    const date = DateTime.fromJSDate(startsAt, { zone: timezone }).toISODate();
    if (!date) throw new BadRequestException("Invalid appointment time.");
    const result = await this.forServiceDate(serviceId, date);
    if (!result.slots.some((slot) => new Date(slot.startsAt).getTime() === startsAt.getTime())) {
      throw new BadRequestException("That appointment time is no longer available.");
    }
    return result;
  }
}
