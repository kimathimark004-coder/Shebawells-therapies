import {
  Body, Controller, Get, Post, Req, Res, UnauthorizedException, UseGuards,
} from "@nestjs/common";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import { Request, Response } from "express";
import { AdminGuard } from "./admin.guard";
import { AuthService } from "./auth.service";
import { RateLimitService } from "../rate-limit/rate-limit.service";
import { PrismaService } from "../prisma/prisma.service";

class LoginDto {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(12) @MaxLength(200) password!: string;
}

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limits: RateLimitService,
    private readonly prisma: PrismaService,
  ) {}

  @Post("login")
  async login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.limits.check(`login:${req.ip}`, 8, 15 * 60);
    const user = await this.auth.verify(body.email, body.password);
    await new Promise<void>((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
    req.session.adminId = user.id;
    await new Promise<void>((resolve, reject) => req.session.save((error) => error ? reject(error) : resolve()));
    await this.prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    res.setHeader("Cache-Control", "no-store");
    return { id: user.id, email: user.email };
  }

  @UseGuards(AdminGuard)
  @Get("session")
  session(@Req() req: Request) {
    const admin = (req as Request & { admin: { id: string; email: string } }).admin;
    return { id: admin.id, email: admin.email };
  }

  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await new Promise<void>((resolve, reject) => req.session.destroy((error) => error ? reject(new UnauthorizedException("Could not end session.")) : resolve()));
    res.clearCookie("sheba.sid", { httpOnly: true, sameSite: "strict", secure: process.env.SESSION_COOKIE_SECURE === "true", path: "/" });
    return { ok: true };
  }
}
