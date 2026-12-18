import assert from "node:assert/strict";
import { test } from "node:test";
import { UnauthorizedException } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { PrismaService } from "../prisma/prisma.service";

function serviceFor(user: unknown) {
  const prisma = {
    adminUser: { findUnique: async () => user },
  } as unknown as PrismaService;
  return new AuthService(prisma);
}

test("admin session lookup rejects missing users and inactive or non-admin accounts", async () => {
  await assert.rejects(() => serviceFor(null).sessionAdmin("missing"), UnauthorizedException);
  await assert.rejects(() => serviceFor({ id: "inactive", active: false, role: "ADMIN" }).sessionAdmin("inactive"), UnauthorizedException);
  await assert.rejects(() => serviceFor({ id: "client", active: true, role: "CLIENT" }).sessionAdmin("client"), UnauthorizedException);
});

test("admin session lookup returns only an active administrator record", async () => {
  const admin = { id: "admin-1", email: "admin@example.test", active: true, role: "ADMIN" };
  assert.equal(await serviceFor(admin).sessionAdmin("admin-1"), admin);
  await assert.rejects(() => serviceFor(admin).sessionAdmin(undefined), UnauthorizedException);
});
