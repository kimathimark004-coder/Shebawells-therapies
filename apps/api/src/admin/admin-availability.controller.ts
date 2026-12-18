import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards, BadRequestException } from "@nestjs/common";
import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { DateTime } from "luxon";
import { Request } from "express";
import { siteContent } from "@sheba/shared";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";

type AdminRequest = Request & { admin: { id: string } };
class RuleDto {
  @IsInt() @Min(0) @Max(6) weekday!: number;
  @IsString() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) startTime!: string;
  @IsString() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) endTime!: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
class RulesDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => RuleDto) rules!: RuleDto[];
}
class ExceptionDto {
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @IsBoolean() isAvailable!: boolean;
  @IsOptional() @IsString() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) startTime?: string;
  @IsOptional() @IsString() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) endTime?: string;
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
}

@Controller("admin/availability")
@UseGuards(AdminGuard)
export class AdminAvailabilityController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get("rules")
  rules() {
    return this.prisma.availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startTime: "asc" }] });
  }

  @Put("rules")
  async replaceRules(@Body() body: RulesDto, @Req() req: AdminRequest) {
    for (let index = 0; index < body.rules.length; index += 1) {
      const rule = body.rules[index];
      if (rule.startTime >= rule.endTime) throw new BadRequestException("Each opening period must end after it starts.");
      const overlaps = body.rules.slice(index + 1).some((other) =>
        other.weekday === rule.weekday && rule.startTime < other.endTime && other.startTime < rule.endTime,
      );
      if (overlaps) throw new BadRequestException("Weekly opening periods cannot overlap.");
    }
    const rules = await this.prisma.$transaction(async (tx) => {
      await tx.availabilityRule.deleteMany();
      if (body.rules.length) await tx.availabilityRule.createMany({ data: body.rules });
      return tx.availabilityRule.findMany({ orderBy: [{ weekday: "asc" }, { startTime: "asc" }] });
    });
    await this.audit.write(req.admin.id, "availability.rules.updated", "availability", "weekly");
    return rules;
  }

  @Get("exceptions")
  exceptions() {
    return this.prisma.availabilityException.findMany({ orderBy: { date: "asc" } });
  }

  @Post("exceptions")
  async addException(@Body() body: ExceptionDto, @Req() req: AdminRequest) {
    const timezone = siteContent.booking.timezone.value;
    const date = DateTime.fromISO(body.date, { zone: timezone });
    if (!date.isValid || date.toISODate() !== body.date) throw new BadRequestException("Invalid calendar date.");
    if (body.isAvailable && (!body.startTime || !body.endTime || body.startTime >= body.endTime)) {
      throw new BadRequestException("An available exception requires a valid opening period.");
    }
    const result = await this.prisma.availabilityException.create({
      data: { ...body, date: new Date(`${body.date}T00:00:00.000Z`), createdById: req.admin.id },
    });
    await this.audit.write(req.admin.id, body.isAvailable ? "availability.exception.opened" : "availability.exception.blocked", "exception", result.id);
    return result;
  }

  @Delete("exceptions/:id")
  async removeException(@Param("id") id: string, @Req() req: AdminRequest) {
    await this.prisma.availabilityException.delete({ where: { id } });
    await this.audit.write(req.admin.id, "availability.exception.deleted", "exception", id);
    return { ok: true };
  }
}
