import { Body, Controller, Delete, Get, Param, Put, Req, UseGuards } from "@nestjs/common";
import { IsInt, Max, Min } from "class-validator";
import { Request } from "express";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { siteContent } from "@sheba/shared";

type AdminRequest = Request & { admin: { id: string } };
class SettingsDto {
  @IsInt() @Min(0) @Max(8760) minimumNoticeHours!: number;
  @IsInt() @Min(1) @Max(366) bookingWindowDays!: number;
}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminSettingsController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get("settings")
  async settings() {
    const rows = await this.prisma.appSetting.findMany({
      where: { key: { in: ["minimumNoticeHours", "bookingWindowDays"] } },
    });
    const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
    return {
      bookingTimezone: siteContent.booking.timezone.value,
      minimumNoticeHours: Number(values.minimumNoticeHours ?? siteContent.booking.minimumNoticeHours.value),
      bookingWindowDays: Number(values.bookingWindowDays ?? siteContent.booking.bookingWindowDays.value),
    };
  }

  @Put("settings")
  async updateSettings(@Body() body: SettingsDto, @Req() req: AdminRequest) {
    for (const [key, value] of Object.entries(body)) {
      const text = String(value);
      await this.prisma.appSetting.upsert({ where: { key }, update: { value: text }, create: { key, value: text } });
    }
    await this.audit.write(req.admin.id, "settings.updated", "settings", "practice");
    return body;
  }

  @Get("audit")
  auditEvents() {
    return this.prisma.auditEvent.findMany({
      orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, action: true, targetType: true, targetId: true, metadata: true, createdAt: true, actor: { select: { email: true } } },
    });
  }

  @Get("inquiries")
  inquiries() {
    return this.prisma.contactInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  }

  @Delete("inquiries/:id")
  async deleteInquiry(@Param("id") id: string, @Req() req: AdminRequest) {
    await this.prisma.contactInquiry.delete({ where: { id } });
    await this.audit.write(req.admin.id, "inquiry.deleted", "inquiry", id);
    return { ok: true };
  }
}
