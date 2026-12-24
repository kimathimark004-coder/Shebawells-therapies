import { BadRequestException, Body, Controller, Post, Req } from "@nestjs/common";
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

export class ContactDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsOptional() @IsString() @MaxLength(120) topic?: string;
  @IsString() @MinLength(10) @MaxLength(2000) message!: string;
  @IsBoolean() @Equals(true) privacyAccepted!: boolean;
  // Honeypot field — must stay empty for real visitors.
  @IsOptional() @IsString() @MaxLength(200) website?: string;
}

@Controller("contact")
export class ContactController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly limits: RateLimitService,
  ) {}

  @Post()
  async send(@Body() body: ContactDto, @Req() req: Request) {
    if (body.website && body.website.trim().length > 0) {
      throw new BadRequestException("Unable to send this message.");
    }
    await this.limits.check(`contact:${req.ip}`, 3, 60 * 60);
    const cleanTopic = body.topic?.trim();
    const messageBody = cleanTopic
      ? `[Topic: ${cleanTopic}]\n\n${body.message.trim()}`
      : body.message.trim();
    await this.prisma.contactInquiry.create({
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        message: messageBody.slice(0, 2000),
      },
    });
    return { received: true };
  }
}
