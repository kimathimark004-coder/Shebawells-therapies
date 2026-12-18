import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RateLimitService {
  constructor(private readonly prisma: PrismaService) {}

  async check(rawKey: string, maxHits: number, windowSeconds: number) {
    const key = createHash("sha256").update(rawKey).digest("hex");
    const expiresAt = new Date(Date.now() + windowSeconds * 1000);
    const rows = await this.prisma.$queryRaw<Array<{ hits: number }>>`
      INSERT INTO "RateLimitCounter" ("key", "hits", "expiresAt", "updatedAt")
      VALUES (${key}, 1, ${expiresAt}, NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "hits" = CASE WHEN "RateLimitCounter"."expiresAt" <= NOW() THEN 1 ELSE "RateLimitCounter"."hits" + 1 END,
        "expiresAt" = CASE WHEN "RateLimitCounter"."expiresAt" <= NOW() THEN EXCLUDED."expiresAt" ELSE "RateLimitCounter"."expiresAt" END,
        "updatedAt" = NOW()
      RETURNING "hits"
    `;
    if ((rows[0]?.hits ?? maxHits + 1) > maxHits) {
      throw new HttpException("Please wait before trying again.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
