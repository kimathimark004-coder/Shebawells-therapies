import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { Request } from "express";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  evaluateLegalReadiness,
  hasUnresolvedPlaceholder,
  isValidPaymentPhone,
  LEGAL_SETTING_KEYS,
  siteContent,
} from "@sheba/shared";

type AdminRequest = Request & { admin: { id: string } };

class SettingsDto {
  @IsInt() @Min(0) @Max(8760) minimumNoticeHours!: number;
  @IsInt() @Min(1) @Max(366) bookingWindowDays!: number;
  @IsOptional() @IsString() @MaxLength(30) whatsappNumber?: string;
  @IsOptional() @IsString() @MaxLength(30) mpesaNumber?: string;
  @IsOptional() @IsBoolean() paymentConfirmed?: boolean;
  @IsOptional() @IsString() @MaxLength(240) practiceAddress?: string;
  @IsOptional() @IsString() @MaxLength(500) practiceMapUrl?: string;
  @IsOptional() @IsString() @MaxLength(600) cancellationPolicy?: string;
  @IsOptional() @IsBoolean() cancellationConfirmed?: boolean;
  @IsOptional() @IsString() @MaxLength(200) responseTimeText?: string;
  @IsOptional() @IsBoolean() responseTimeConfirmed?: boolean;
  @IsOptional() @IsString() @MaxLength(80) groupDuration?: string;
  @IsOptional() @IsString() @MaxLength(80) builderName?: string;
  @IsOptional() @IsString() @MaxLength(160) builderTagline?: string;
  @IsOptional() @IsString() @MaxLength(300) builderUrl?: string;
  @IsOptional() @IsString() @MaxLength(1500) privacyLawfulBasis?: string;
  @IsOptional() @IsString() @MaxLength(1500) privacyProviders?: string;
  @IsOptional() @IsString() @MaxLength(1500) privacyRetention?: string;
  @IsOptional() @IsString() @MaxLength(1500) privacyOdpcStatus?: string;
  @IsOptional() @IsBoolean() privacyApproved?: boolean;
  @IsOptional() @IsString() @MaxLength(1500) termsPaymentTerms?: string;
  @IsOptional() @IsString() @MaxLength(1500) termsCancellationRules?: string;
  @IsOptional() @IsString() @MaxLength(1500) termsDisputeWording?: string;
  @IsOptional() @IsBoolean() termsApproved?: boolean;
}

const ADMIN_SETTING_KEYS = [
  "minimumNoticeHours",
  "bookingWindowDays",
  "whatsappNumber",
  "mpesaNumber",
  "paymentConfirmed",
  "practiceAddress",
  "practiceMapUrl",
  "cancellationPolicy",
  "cancellationConfirmed",
  "responseTimeText",
  "responseTimeConfirmed",
  "groupDuration",
  "builderName",
  "builderTagline",
  "builderUrl",
  ...LEGAL_SETTING_KEYS,
] as const;

function validateHttpsUrl(raw: string | undefined, label: string): string {
  const value = raw?.trim() || "";
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") {
      throw new BadRequestException(`${label} must start with https://.`);
    }
    return parsed.toString();
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException(`Enter a valid https:// ${label.toLowerCase()}.`);
  }
}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminSettingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get("settings")
  async settings() {
    const rows = await this.prisma.appSetting.findMany({
      where: { key: { in: [...ADMIN_SETTING_KEYS] } },
    });
    const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
    const legal = evaluateLegalReadiness(values);

    return {
      bookingTimezone: siteContent.booking.timezone.value,
      minimumNoticeHours: Number(
        values.minimumNoticeHours ?? siteContent.booking.minimumNoticeHours.value,
      ),
      bookingWindowDays: Number(
        values.bookingWindowDays ?? siteContent.booking.bookingWindowDays.value,
      ),
      whatsappNumber: values.whatsappNumber ?? siteContent.whatsapp.number,
      // Never prefill the unconfirmed dummy M-Pesa number into editable settings.
      mpesaNumber: values.mpesaNumber ?? "",
      paymentConfirmed:
        values.paymentConfirmed === "true" && isValidPaymentPhone(values.mpesaNumber),
      practiceAddress: values.practiceAddress ?? "",
      practiceMapUrl: values.practiceMapUrl ?? "",
      cancellationPolicy: values.cancellationPolicy ?? "",
      cancellationConfirmed: values.cancellationConfirmed === "true",
      responseTimeText: values.responseTimeText ?? "",
      responseTimeConfirmed: values.responseTimeConfirmed === "true",
      groupDuration: values.groupDuration ?? "",
      builderName: values.builderName ?? "",
      builderTagline: values.builderTagline ?? "",
      builderUrl: values.builderUrl ?? "",
      privacyLawfulBasis: values.privacyLawfulBasis ?? "",
      privacyProviders: values.privacyProviders ?? "",
      privacyRetention: values.privacyRetention ?? "",
      privacyOdpcStatus: values.privacyOdpcStatus ?? "",
      privacyApproved: legal.privacyApproved,
      privacyMissing: legal.privacyMissing,
      termsPaymentTerms: values.termsPaymentTerms ?? "",
      termsCancellationRules: values.termsCancellationRules ?? "",
      termsDisputeWording: values.termsDisputeWording ?? "",
      termsApproved: legal.termsApproved,
      termsMissing: legal.termsMissing,
      bookingLegalReady: legal.bookingLegalReady,
    };
  }

  @Put("settings")
  async updateSettings(@Body() body: SettingsDto, @Req() req: AdminRequest) {
    const mapUrl = validateHttpsUrl(body.practiceMapUrl, "Map link");
    const builderUrl = validateHttpsUrl(body.builderUrl, "Builder URL");

    const existingRows = await this.prisma.appSetting.findMany({
      where: { key: { in: [...ADMIN_SETTING_KEYS] } },
    });
    const merged: Record<string, string> = Object.fromEntries(
      existingRows.map(({ key, value }) => [key, value]),
    );

    if (body.whatsappNumber !== undefined && body.whatsappNumber.trim() !== "") {
      if (!isValidPaymentPhone(body.whatsappNumber)) {
        throw new BadRequestException("Enter a valid WhatsApp phone number.");
      }
    }

    const nextMpesa =
      body.mpesaNumber !== undefined ? body.mpesaNumber.trim() : merged.mpesaNumber ?? "";
    if (body.paymentConfirmed === true && !isValidPaymentPhone(nextMpesa)) {
      throw new BadRequestException(
        "Enter a valid confirmed M-Pesa phone number before enabling payment instructions.",
      );
    }

    const nextCancellation =
      body.cancellationPolicy !== undefined
        ? body.cancellationPolicy.trim()
        : merged.cancellationPolicy ?? "";
    if (body.cancellationConfirmed === true && hasUnresolvedPlaceholder(nextCancellation)) {
      throw new BadRequestException(
        "Complete the cancellation policy without placeholders before publishing it.",
      );
    }

    const nextResponseTime =
      body.responseTimeText !== undefined
        ? body.responseTimeText.trim()
        : merged.responseTimeText ?? "";
    if (body.responseTimeConfirmed === true && hasUnresolvedPlaceholder(nextResponseTime)) {
      throw new BadRequestException(
        "Complete the response time wording without placeholders before publishing it.",
      );
    }

    for (const key of [
      "privacyLawfulBasis",
      "privacyProviders",
      "privacyRetention",
      "privacyOdpcStatus",
      "termsPaymentTerms",
      "termsCancellationRules",
      "termsDisputeWording",
    ] as const) {
      if (body[key] !== undefined) merged[key] = body[key]!.trim();
    }
    if (body.privacyApproved !== undefined) {
      merged.privacyApproved = body.privacyApproved ? "true" : "false";
    }
    if (body.termsApproved !== undefined) {
      merged.termsApproved = body.termsApproved ? "true" : "false";
    }

    const readiness = evaluateLegalReadiness(merged);
    if (body.privacyApproved === true && !readiness.privacyComplete) {
      throw new BadRequestException(
        `Privacy Notice cannot be approved yet. Complete: ${readiness.privacyMissing.join("; ")}.`,
      );
    }
    if (body.termsApproved === true && !readiness.termsComplete) {
      throw new BadRequestException(
        `Terms of Use cannot be approved yet. Complete: ${readiness.termsMissing.join("; ")}.`,
      );
    }

    const entries: Array<[string, string]> = [
      ["minimumNoticeHours", String(body.minimumNoticeHours)],
      ["bookingWindowDays", String(body.bookingWindowDays)],
    ];
    if (body.whatsappNumber !== undefined)
      entries.push(["whatsappNumber", body.whatsappNumber.trim()]);
    if (body.mpesaNumber !== undefined)
      entries.push(["mpesaNumber", body.mpesaNumber.trim()]);
    if (body.paymentConfirmed !== undefined)
      entries.push(["paymentConfirmed", body.paymentConfirmed ? "true" : "false"]);
    if (body.practiceAddress !== undefined)
      entries.push(["practiceAddress", body.practiceAddress.trim()]);
    if (body.practiceMapUrl !== undefined)
      entries.push(["practiceMapUrl", mapUrl]);
    if (body.cancellationPolicy !== undefined)
      entries.push(["cancellationPolicy", body.cancellationPolicy.trim()]);
    if (body.cancellationConfirmed !== undefined)
      entries.push(["cancellationConfirmed", body.cancellationConfirmed ? "true" : "false"]);
    if (body.responseTimeText !== undefined)
      entries.push(["responseTimeText", body.responseTimeText.trim()]);
    if (body.responseTimeConfirmed !== undefined)
      entries.push(["responseTimeConfirmed", body.responseTimeConfirmed ? "true" : "false"]);
    if (body.groupDuration !== undefined)
      entries.push(["groupDuration", body.groupDuration.trim()]);
    if (body.builderName !== undefined)
      entries.push(["builderName", body.builderName.trim()]);
    if (body.builderTagline !== undefined)
      entries.push(["builderTagline", body.builderTagline.trim()]);
    if (body.builderUrl !== undefined)
      entries.push(["builderUrl", builderUrl]);
    for (const key of LEGAL_SETTING_KEYS) {
      if (body[key] !== undefined) {
        entries.push([
          key,
          key === "privacyApproved" || key === "termsApproved"
            ? body[key]
              ? "true"
              : "false"
            : String(body[key]).trim(),
        ]);
      }
    }

    // Automatically revoke approval if a required field is cleared or reverted to placeholder.
    if (!readiness.privacyComplete) entries.push(["privacyApproved", "false"]);
    if (!readiness.termsComplete) entries.push(["termsApproved", "false"]);

    for (const [key, value] of entries) {
      await this.prisma.appSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }
    await this.audit.write(req.admin.id, "settings.updated", "settings", "practice");
    return this.settings();
  }

  @Get("audit")
  auditEvents() {
    return this.prisma.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        metadata: true,
        createdAt: true,
        actor: { select: { email: true } },
      },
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
