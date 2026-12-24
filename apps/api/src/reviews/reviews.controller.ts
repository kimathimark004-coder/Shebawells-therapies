import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import {
  Equals,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Request } from "express";
import { AdminGuard } from "../auth/admin.guard";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

type AdminRequest = Request & { admin: { id: string } };

export function hashReviewToken(rawToken: string): string {
  return createHash("sha256").update(rawToken.trim()).digest("hex");
}

class SubmitReviewDto {
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() @MinLength(10) @MaxLength(2000) content!: string;
  @IsIn(["FIRST_NAME", "ANONYMOUS"]) displayMode!: "FIRST_NAME" | "ANONYMOUS";
  @IsOptional() @IsString() @MaxLength(60) firstName?: string;
  @IsBoolean() @Equals(true, { message: "Please confirm your consent to publish this review." })
  consentToPublish!: boolean;
}

class ReviewStatusDto {
  @IsIn(["PENDING", "APPROVED", "HIDDEN"]) status!: "PENDING" | "APPROVED" | "HIDDEN";
}

@Controller("reviews")
export class ReviewsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly limits: RateLimitService,
  ) {}

  @Get()
  async listApproved() {
    const items = await this.prisma.review.findMany({
      where: { status: "APPROVED", consentToPublish: true },
      orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
      take: 30,
      select: {
        id: true,
        rating: true,
        content: true,
        displayName: true,
        approvedAt: true,
      },
    });
    const count = items.length;
    const averageRating =
      count > 0
        ? Math.round((items.reduce((sum, item) => sum + item.rating, 0) / count) * 10) / 10
        : null;
    return { items, count, averageRating };
  }

  @Get("invite/:token")
  async checkInvite(@Param("token") token: string) {
    if (!token || token.length < 24 || token.length > 128) {
      return { valid: false, reason: "invalid" };
    }
    const tokenHash = hashReviewToken(token);
    const booking = await this.prisma.booking.findUnique({
      where: { reviewTokenHash: tokenHash },
      select: {
        status: true,
        reviewTokenExpiresAt: true,
        reviewTokenUsedAt: true,
        review: { select: { id: true } },
        service: { select: { name: true } },
      },
    });
    if (!booking || booking.status !== "COMPLETED") {
      return { valid: false, reason: "invalid" };
    }
    if (booking.reviewTokenUsedAt || booking.review) {
      return { valid: false, reason: "used" };
    }
    if (!booking.reviewTokenExpiresAt || booking.reviewTokenExpiresAt <= new Date()) {
      return { valid: false, reason: "expired" };
    }
    return {
      valid: true,
      serviceName: booking.service.name,
    };
  }

  @Post("invite/:token")
  async submitReview(
    @Param("token") token: string,
    @Body() body: SubmitReviewDto,
    @Req() req: Request,
  ) {
    await this.limits.check(`review:${req.ip}`, 6, 15 * 60);
    if (!token || token.length < 24 || token.length > 128) {
      throw new NotFoundException("This review link is invalid.");
    }
    const tokenHash = hashReviewToken(token);
    const now = new Date();
    const cleanFirstName = (body.firstName || "").trim().split(/\s+/)[0] || "";
    if (body.displayMode === "FIRST_NAME" && cleanFirstName.length < 2) {
      throw new BadRequestException("Please enter your first name or choose Anonymous.");
    }
    const displayName =
      body.displayMode === "ANONYMOUS" ? "Anonymous" : cleanFirstName.slice(0, 40);

    await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { reviewTokenHash: tokenHash },
        select: {
          id: true,
          status: true,
          reviewTokenExpiresAt: true,
          reviewTokenUsedAt: true,
          review: { select: { id: true } },
        },
      });
      if (!booking || booking.status !== "COMPLETED") {
        throw new NotFoundException("This review link is invalid.");
      }
      if (booking.reviewTokenUsedAt || booking.review) {
        throw new ConflictException("This review link has already been used.");
      }
      if (!booking.reviewTokenExpiresAt || booking.reviewTokenExpiresAt <= now) {
        throw new BadRequestException("This review link has expired.");
      }
      const marked = await tx.booking.updateMany({
        where: { id: booking.id, reviewTokenUsedAt: null },
        data: { reviewTokenUsedAt: now },
      });
      if (marked.count === 0) {
        throw new ConflictException("This review link has already been used.");
      }
      await tx.review.create({
        data: {
          bookingId: booking.id,
          rating: body.rating,
          content: body.content.trim(),
          displayMode: body.displayMode,
          displayName,
          consentToPublish: true,
          status: "PENDING",
        },
      });
    });

    return {
      ok: true,
      message: "Thank you for sharing your reflection. It will be reviewed privately before anything is published.",
    };
  }
}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminReviewsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Post("bookings/:id/review-invite")
  async createInvite(@Param("id") id: string, @Req() req: AdminRequest) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      select: { id: true, status: true, review: { select: { id: true } } },
    });
    if (!booking) throw new NotFoundException("Booking not found.");
    if (booking.status !== "COMPLETED") {
      throw new BadRequestException("A review link can only be created after a session is marked Completed.");
    }
    if (booking.review) {
      throw new ConflictException("A review has already been submitted for this session.");
    }
    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = hashReviewToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await this.prisma.booking.update({
      where: { id },
      data: {
        reviewTokenHash: tokenHash,
        reviewTokenExpiresAt: expiresAt,
        reviewTokenUsedAt: null,
      },
    });
    await this.audit.write(req.admin.id, "review.invite.created", "booking", id);
    const webOrigin = (process.env.WEB_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");
    return {
      url: `${webOrigin}/review/${rawToken}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  @Get("reviews")
  list() {
    return this.prisma.review.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        rating: true,
        content: true,
        displayMode: true,
        displayName: true,
        consentToPublish: true,
        status: true,
        approvedAt: true,
        createdAt: true,
        booking: {
          select: {
            reference: true,
            service: { select: { name: true } },
          },
        },
      },
    });
  }

  @Patch("reviews/:id")
  async updateStatus(
    @Param("id") id: string,
    @Body() body: ReviewStatusDto,
    @Req() req: AdminRequest,
  ) {
    const existing = await this.prisma.review.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Review not found.");
    if (body.status === "APPROVED" && !existing.consentToPublish) {
      throw new BadRequestException("Cannot publish a review without client consent.");
    }
    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        status: body.status,
        approvedAt: body.status === "APPROVED" ? existing.approvedAt ?? new Date() : null,
      },
    });
    await this.audit.write(req.admin.id, `review.${body.status.toLowerCase()}`, "review", id);
    return updated;
  }

  @Delete("reviews/:id")
  async remove(@Param("id") id: string, @Req() req: AdminRequest) {
    await this.prisma.review.delete({ where: { id } });
    await this.audit.write(req.admin.id, "review.deleted", "review", id);
    return { ok: true };
  }
}
