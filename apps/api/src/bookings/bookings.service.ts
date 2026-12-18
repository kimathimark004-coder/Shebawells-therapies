import { ConflictException, Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AvailabilityService } from "../availability/availability.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

export interface BookingRequest {
  serviceId: string;
  startsAt: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  logisticalNote?: string;
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly limits: RateLimitService,
  ) {}

  async request(body: BookingRequest, ip: string, idempotencyKey?: string) {
    await this.limits.check(`booking:${ip}`, 5, 60 * 60);
    if (idempotencyKey && !/^[0-9a-f-]{36}$/i.test(idempotencyKey)) {
      throw new BadRequestException("Invalid idempotency key.");
    }
    if (idempotencyKey) {
      const previous = await this.prisma.booking.findUnique({ where: { idempotencyKey }, select: { reference: true, status: true } });
      if (previous) return previous;
    }
    const service = await this.prisma.service.findFirst({
      where: { id: body.serviceId, isActive: true, isPublic: true },
      select: { id: true, durationMinutes: true, bufferMinutes: true },
    });
    if (!service) throw new NotFoundException("Service not found.");
    const startsAt = new Date(body.startsAt);
    if (!Number.isFinite(startsAt.getTime()) || startsAt.toISOString() !== body.startsAt) {
      throw new BadRequestException("Appointment time must be a valid UTC instant.");
    }
    let timezone: string;
    try {
      const slot = await this.availability.validateExactSlot(service.id, startsAt);
      timezone = slot.timezone;
    } catch (error) {
      if (idempotencyKey) {
        const existing = await this.prisma.booking.findUnique({ where: { idempotencyKey }, select: { reference: true, status: true } });
        if (existing) return existing;
      }
      throw error;
    }
    const endAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
    const busyUntil = new Date(endAt.getTime() + service.bufferMinutes * 60_000);
    const reference = `SW-${randomBytes(8).toString("hex").toUpperCase()}`;
    try {
      const booking = await this.prisma.booking.create({
        data: {
          reference,
          idempotencyKey,
          serviceId: service.id,
          clientName: body.clientName.trim(),
          clientEmail: body.clientEmail.trim().toLowerCase(),
          clientPhone: body.clientPhone?.trim() || null,
          logisticalNote: body.logisticalNote?.trim() || null,
          startAt: startsAt,
          endAt,
          busyUntil,
          timezone,
          status: "PENDING",
        },
        select: { reference: true, status: true },
      });
      return booking;
    } catch (error) {
      const prismaError = error as { code?: string };
      if (prismaError.code === "P2002" && idempotencyKey) {
        const existing = await this.prisma.booking.findUnique({ where: { idempotencyKey }, select: { reference: true, status: true } });
        if (existing) return existing;
      }
      if (prismaError.code === "P2004" || prismaError.code === "P2010") {
        if (idempotencyKey) {
          const existing = await this.prisma.booking.findUnique({ where: { idempotencyKey }, select: { reference: true, status: true } });
          if (existing) return existing;
        }
        throw new ConflictException("That appointment time was just reserved. Please choose another time.");
      }
      throw error;
    }
  }
}
