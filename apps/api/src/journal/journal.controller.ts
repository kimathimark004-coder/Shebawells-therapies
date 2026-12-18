import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards, BadRequestException } from "@nestjs/common";
import { IsIn, IsObject, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { approvedJournalSlugs } from "@sheba/shared";

type AdminRequest = Request & { admin: { id: string } };

class PostDto {
  @IsString() @MinLength(3) @MaxLength(180) title!: string;
  @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(180) slug!: string;
  @IsString() @MinLength(10) @MaxLength(400) excerpt!: string;
  @IsObject() body!: { blocks: Array<{ type: "paragraph" | "heading"; text: string }> };
  @IsIn(["DRAFT", "PUBLISHED"]) status!: "DRAFT" | "PUBLISHED";
  @IsOptional() @IsString() @MaxLength(100) authorDisplayName?: string | null;
  @IsOptional() @IsString() @MaxLength(180) seoTitle?: string | null;
  @IsOptional() @IsString() @MaxLength(300) seoDescription?: string | null;
}

function assertStructuredBody(body: PostDto["body"]) {
  if (!body || !Array.isArray(body.blocks) || body.blocks.length > 100) throw new BadRequestException("Journal content must contain structured text blocks.");
  for (const block of body.blocks) {
    if (!block || !["paragraph", "heading"].includes(block.type) || typeof block.text !== "string" || block.text.length > 5000) {
      throw new BadRequestException("Journal blocks may only contain plain text headings and paragraphs.");
    }
  }
}

@Controller("journal")
export class JournalController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query("page") pageText?: string, @Query("q") query = "", @Query("pageSize") sizeText?: string) {
    const slugs = approvedJournalSlugs();
    if (slugs.length === 0) {
      const page = Math.max(1, Number(pageText) || 1);
      return { items: [], page, pageSize: Math.min(20, Math.max(1, Number(sizeText) || 9)), total: 0, totalPages: 0 };
    }
    const page = Math.max(1, Number(pageText) || 1);
    const pageSize = Math.min(20, Math.max(1, Number(sizeText) || 9));
    const where = {
      status: "PUBLISHED" as const,
      slug: { in: slugs },
      ...(query.trim() ? { OR: [
        { title: { contains: query.trim(), mode: "insensitive" as const } },
        { excerpt: { contains: query.trim(), mode: "insensitive" as const } },
      ] } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.journalPost.findMany({
        where, orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
        skip: (page - 1) * pageSize, take: pageSize,
        select: { title: true, slug: true, excerpt: true, authorDisplayName: true, publishedAt: true },
      }),
      this.prisma.journalPost.count({ where }),
    ]);
    return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
  }

  @Get(":slug")
  one(@Param("slug") slug: string) {
    if (!approvedJournalSlugs().some((approvedSlug) => approvedSlug === slug)) return null;
    return this.prisma.journalPost.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { title: true, slug: true, excerpt: true, body: true, authorDisplayName: true, publishedAt: true, seoTitle: true, seoDescription: true },
    });
  }
}

@Controller("admin/journal")
@UseGuards(AdminGuard)
export class AdminJournalController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.prisma.journalPost.findMany({ orderBy: { updatedAt: "desc" } });
  }

  @Post()
  async create(@Body() body: PostDto, @Req() req: AdminRequest) {
    assertStructuredBody(body.body);
    const data = { ...body, publishedAt: body.status === "PUBLISHED" ? new Date() : null };
    const post = await this.prisma.journalPost.create({ data });
    await this.audit.write(req.admin.id, body.status === "PUBLISHED" ? "journal.published" : "journal.created", "journal", post.id);
    return post;
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: PostDto, @Req() req: AdminRequest) {
    if (body.body) assertStructuredBody(body.body);
    const post = await this.prisma.journalPost.update({
      where: { id },
      data: { ...body, ...(body.status === "PUBLISHED" ? { publishedAt: new Date() } : body.status === "DRAFT" ? { publishedAt: null } : {}) },
    });
    await this.audit.write(req.admin.id, body.status === "PUBLISHED" ? "journal.published" : "journal.updated", "journal", id);
    return post;
  }

  @Delete(":id")
  async remove(@Param("id") id: string, @Req() req: AdminRequest) {
    await this.prisma.journalPost.delete({ where: { id } });
    await this.audit.write(req.admin.id, "journal.deleted", "journal", id);
    return { ok: true };
  }
}
