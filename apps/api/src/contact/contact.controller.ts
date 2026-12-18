import { Body, Controller, Post, Req } from "@nestjs/common";
import { Equals, IsBoolean, IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";

export class ContactDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(10) @MaxLength(2000) message!: string;
  @IsBoolean() @Equals(true) privacyAccepted!: boolean;
}

@Controller("contact")
export class ContactController {
  constructor(private readonly prisma: PrismaService, private readonly limits: RateLimitService) {}

  @Post()
  async send(@Body() body: ContactDto, @Req() req: Request) {
    await this.limits.check(`contact:${req.ip}`, 3, 60 * 60);
    await this.prisma.contactInquiry.create({
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        message: body.message.trim(),
      },
    });
    return { received: true };
  }
}
