import {
  BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, Patch, Query, Req, UseGuards,
} from "@nestjs/common";
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { Request } from "express";
import { DateTime } from "luxon";
import { siteContent } from "@sheba/shared";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

type AdminRequest = Request & { admin: { id: string } };
class BookingStatusDto {
  @IsIn(["CONFIRMED", "CANCELLED", "COMPLETED"]) status!: "CONFIRMED" | "CANCELLED" | "COMPLETED";
  @IsOptional() @IsString() @MaxLength(1000) adminNotes?: string;
}
class BookingNotesDto {
  @IsOptional() @IsString() @MaxLength(1000) adminNotes?: string;
}

export function isAllowedBookingTransition(current: string, next: string) {
  const transitions: Record<string, readonly string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: [],
  };
  return transitions[current]?.includes(next) ?? false;
}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminBookingsController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get("overview")
  async overview() {
    const now = new Date();
    const [upcoming, pending, confirmed, completed, cancelled] = await Promise.all([
      this.prisma.booking.count({ where: { startAt: { gte: now }, status: { in: ["PENDING", "CONFIRMED"] } } }),
      this.prisma.booking.count({ where: { status: "PENDING" } }),
      this.prisma.booking.count({ where: { status: "CONFIRMED" } }),
      this.prisma.booking.count({ where: { status: "COMPLETED" } }),
      this.prisma.booking.count({ where: { status: "CANCELLED" } }),
    ]);
    return { upcoming, pending, confirmed, completed, cancelled };
  }

  @Get("bookings")
  async list(
    @Query("page") pageText?: string,
    @Query("pageSize") sizeText?: string,
    @Query("status") status?: string,
    @Query("q") query = "",
    @Query("date") date?: string,
    @Query("sort") sort?: string,
  ) {
    const page = Math.max(1, Number(pageText) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(sizeText) || 20));
    if (status && !["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].includes(status)) throw new BadRequestException("Unknown booking status.");
    const timezone = siteContent.booking.timezone.value;
    const range = date ? DateTime.fromISO(date, { zone: timezone }) : null;
    if (date && (!range?.isValid || range.toISODate() !== date || !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
      throw new BadRequestException("Date filter must use YYYY-MM-DD.");
    }
    const rangeStart = range?.startOf("day").toUTC().toJSDate();
    const rangeEnd = range?.plus({ days: 1 }).startOf("day").toUTC().toJSDate();
    const where = {
      ...(status ? { status: status as "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" } : {}),
      ...(query.trim() ? { OR: [
        { clientName: { contains: query.trim(), mode: "insensitive" as const } },
        { clientEmail: { contains: query.trim(), mode: "insensitive" as const } },
        { reference: { contains: query.trim(), mode: "insensitive" as const } },
      ] } : {}),
      ...(rangeStart && rangeEnd ? { startAt: { gte: rangeStart, lt: rangeEnd } } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where, include: { service: { select: { name: true, durationMinutes: true } } },
        orderBy: { startAt: sort === "asc" ? "asc" : "desc" }, skip: (page - 1) * pageSize, take: pageSize,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
  }

  @Get("bookings/:id")
  async detail(@Param("id") id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: true,
        review: { select: { id: true, status: true, rating: true, createdAt: true } },
      },
    });
    if (!booking) throw new NotFoundException("Booking not found.");
    const history = await this.prisma.auditEvent.findMany({
      where: { targetType: "booking", targetId: id },
      orderBy: { createdAt: "asc" },
      select: { action: true, metadata: true, createdAt: true, actor: { select: { email: true } } },
    });
    const { reviewTokenHash: _omit, ...safeBooking } = booking;
    void _omit;
    return { ...safeBooking, history };
  }

  @Patch("bookings/:id/notes")
  async updateNotes(@Param("id") id: string, @Body() body: BookingNotesDto, @Req() req: AdminRequest) {
    const booking = await this.prisma.booking.update({
      where: { id },
      data: { adminNotes: body.adminNotes?.trim() || null },
      select: { id: true, reference: true, adminNotes: true },
    });
    await this.audit.write(req.admin.id, "booking.notes.updated", "booking", id);
    return booking;
  }

  @Patch("bookings/:id")
  async changeStatus(@Param("id") id: string, @Body() body: BookingStatusDto, @Req() req: AdminRequest) {
    const current = await this.prisma.booking.findUnique({ where: { id } });
    if (!current) throw new NotFoundException("Booking not found.");
    if (!isAllowedBookingTransition(current.status, body.status)) {
      throw new BadRequestException(`A ${current.status.toLowerCase()} booking cannot transition to ${body.status.toLowerCase()}.`);
    }
    const updatedCount = await this.prisma.booking.updateMany({
      where: { id, status: current.status },
      data: { status: body.status, ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes.trim() || null } : {}) },
    });
    if (updatedCount.count === 0) throw new ConflictException("The booking changed. Refresh and try again.");
    const updated = await this.prisma.booking.findUniqueOrThrow({ where: { id } });
    await this.audit.write(req.admin.id, `booking.${body.status.toLowerCase()}`, "booking", id, { from: current.status, to: body.status });
    return updated;
  }
}
