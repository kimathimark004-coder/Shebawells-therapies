import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RetentionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RetentionService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    void this.removeExpired();
    this.timer = setInterval(() => void this.removeExpired(), 60 * 60 * 1000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async removeExpired() {
    try {
      await this.prisma.contactInquiry.deleteMany({ where: { expiresAt: { lte: new Date() } } });
      await this.prisma.rateLimitCounter.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    } catch {
      this.logger.warn("Scheduled retention cleanup failed; it will retry on the next interval.");
    }
  }
}
