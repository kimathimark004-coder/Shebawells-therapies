import { Injectable, UnauthorizedException } from "@nestjs/common";
import argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async verify(email: string, password: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user?.active || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException("Email or password is incorrect.");
    }
    return user;
  }

  async sessionAdmin(id?: string) {
    if (!id) throw new UnauthorizedException("Administrator sign-in is required.");
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin || !admin.active || admin.role !== "ADMIN") {
      throw new UnauthorizedException("Administrator access is required.");
    }
    return admin;
  }
}
