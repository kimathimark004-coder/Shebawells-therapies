import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from "class-validator";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { bookableServiceSlugs } from "@sheba/shared";

type AdminRequest = Request & { admin: { id: string } };
class ServiceDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100) slug!: string;
  @IsString() @MinLength(10) @MaxLength(300) summary!: string;
  @IsString() @MinLength(10) @MaxLength(5000) description!: string;
  @IsInt() @Min(15) @Max(240) durationMinutes!: number;
  @IsOptional() @IsInt() @Min(0) @Max(120) bufferMinutes?: number;
  @IsOptional() @IsBoolean() isPublic?: boolean;
}

function publicServiceSlugs() {
  const preview =
    process.env.NODE_ENV !== "production" ||
    (process.env.DEPLOYMENT_ENV === "staging" &&
      process.env.CONTENT_PREVIEW_DRAFTS === "true");
  return bookableServiceSlugs(preview);
}

@Controller("services")
export class ServicesController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get()
  list() {
    const slugs = publicServiceSlugs();
    if (slugs.length === 0) return [];
    return this.prisma.service.findMany({
      where: { isActive: true, isPublic: true, slug: { in: slugs } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, summary: true, description: true, durationMinutes: true },
    });
  }

  @Get(":slug")
  one(@Param("slug") slug: string) {
    if (!publicServiceSlugs().includes(slug)) return null;
    return this.prisma.service.findFirst({
      where: { slug, isActive: true, isPublic: true },
      select: { id: true, name: true, slug: true, summary: true, description: true, durationMinutes: true },
    });
  }
}

@Controller("admin/services")
@UseGuards(AdminGuard)
export class AdminServicesController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.prisma.service.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  }

  @Post()
  async create(@Body() body: ServiceDto, @Req() req: AdminRequest) {
    const service = await this.prisma.service.create({ data: body });
    await this.audit.write(req.admin.id, "service.created", "service", service.id);
    return service;
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: ServiceDto, @Req() req: AdminRequest) {
    const service = await this.prisma.service.update({ where: { id }, data: body });
    await this.audit.write(req.admin.id, "service.updated", "service", id);
    return service;
  }

  @Post(":id/archive")
  archive(@Param("id") id: string, @Req() req: AdminRequest) {
    return this.prisma.service.update({ where: { id }, data: { isActive: false, isPublic: false } })
      .then(async (service) => {
        await this.audit.write(req.admin.id, "service.archived", "service", id);
        return service;
      });
  }
}
