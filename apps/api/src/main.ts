import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { ForbiddenException, Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { json, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import { AppModule } from "./app.module";

const logger = new Logger("Bootstrap");

function loadEnvironmentFile(): void {
  const candidates = process.env.ENV_FILE
    ? [path.resolve(process.env.ENV_FILE)]
    : [
        path.resolve(__dirname, "../../../.env"),
        path.resolve(process.cwd(), ".env"),
        path.resolve(process.cwd(), "../../.env"),
      ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      loadEnv({ path: candidate });
      return;
    }
  }
}

function parseApiPort(raw: string | undefined): number {
  if (!raw || !raw.trim()) return 4000;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid API_PORT "${raw}". Expected an integer between 1 and 65535.`);
  }
  return parsed;
}

function parseWebOrigin(raw: string | undefined): string {
  const cleaned = (raw || "http://localhost:3000").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(cleaned)) {
    throw new Error(`Invalid WEB_ORIGIN "${cleaned}". Expected an absolute http:// or https:// URL.`);
  }
  return cleaned;
}

function formatStartupError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const code = (error as Error & { code?: string; errorCode?: string }).code
    || (error as Error & { errorCode?: string }).errorCode;
  if (code === "EADDRINUSE") {
    return `Port ${process.env.API_PORT || 4000} is already in use. Stop the existing process or update API_PORT.`;
  }
  if (code === "P1001" || /Can't reach database server/i.test(error.message)) {
    return `PostgreSQL is unreachable (${error.message.trim()}). Start PostgreSQL (e.g. docker compose up -d postgres) and verify DATABASE_URL.`;
  }
  if (code === "P1000") {
    return "PostgreSQL authentication failed. Verify the credentials in DATABASE_URL.";
  }
  if (code === "P1003") {
    return "Target PostgreSQL database does not exist. Verify DATABASE_URL and run migrations (pnpm db:migrate).";
  }
  return error.message;
}

loadEnvironmentFile();

async function bootstrap() {
  const databaseUrl = process.env.DATABASE_URL;
  const secret = process.env.SESSION_SECRET;
  const port = parseApiPort(process.env.API_PORT);
  const webOrigin = parseWebOrigin(process.env.WEB_ORIGIN);

  if (!databaseUrl) throw new Error("DATABASE_URL is required (check your .env file or deployment secrets).");
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  if (process.env.NODE_ENV === "production" && process.env.SESSION_COOKIE_SECURE !== "true") {
    throw new Error("SESSION_COOKIE_SECURE=true is required in production.");
  }

  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use(helmet());
  app.use(json({ limit: "50kb" }));
  app.enableCors({
    origin: webOrigin,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Idempotency-Key", "X-Requested-With"],
  });
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      if (req.headers.origin !== webOrigin || req.headers["x-requested-with"] !== "fetch") {
        next(new ForbiddenException("Request origin validation failed."));
        return;
      }
    }
    next();
  });
  const PgSession = connectPgSimple(session);
  app.use(session({
    name: "sheba.sid",
    store: new PgSession({
      conString: databaseUrl,
      tableName: "session",
      createTableIfMissing: false,
      pruneSessionInterval: 15 * 60,
    }),
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.SESSION_COOKIE_SECURE === "true",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    },
  }));
  app.setGlobalPrefix("api");
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
  }));
  app.enableShutdownHooks();
  await app.listen(port, "0.0.0.0");
  logger.log(
    `API listening on http://0.0.0.0:${port}/api (WEB_ORIGIN=${webOrigin}, health=/api/health)`,
  );
}

bootstrap().catch((error) => {
  logger.error(`API startup failed: ${formatStartupError(error)}`);
  process.exit(1);
});
