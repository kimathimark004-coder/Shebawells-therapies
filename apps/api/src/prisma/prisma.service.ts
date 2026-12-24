import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@sheba/database/client";

function describeDatabaseTarget(rawUrl: string | undefined): string {
  if (!rawUrl) return "unset DATABASE_URL";
  try {
    const parsed = new URL(rawUrl);
    const port = parsed.port ? `:${parsed.port}` : "";
    return `${parsed.hostname}${port}${parsed.pathname || ""}`;
  } catch {
    return "invalid DATABASE_URL";
  }
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log(`Connected to PostgreSQL at ${describeDatabaseTarget(process.env.DATABASE_URL)}`);
    } catch (error) {
      const target = describeDatabaseTarget(process.env.DATABASE_URL);
      this.logger.error(
        `Failed to connect to PostgreSQL at ${target}. Ensure PostgreSQL is running and DATABASE_URL is valid.`,
      );
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
