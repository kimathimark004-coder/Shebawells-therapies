import "reflect-metadata";
import { config as loadEnv } from "dotenv";
import { ForbiddenException, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { json, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import { AppModule } from "./app.module";

loadEnv({ path: process.env.ENV_FILE || "../../.env" });

async function bootstrap() {
  const databaseUrl = process.env.DATABASE_URL;
  const secret = process.env.SESSION_SECRET;
  const webOrigin = (process.env.WEB_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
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
  app.enableCors({ origin: webOrigin, credentials: true, methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allowedHeaders: ["Content-Type", "Idempotency-Key", "X-Requested-With"] });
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
    store: new PgSession({ conString: databaseUrl, tableName: "session", createTableIfMissing: false, pruneSessionInterval: 15 * 60 }),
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
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: false } }));
  await app.listen(Number(process.env.API_PORT || 4000), "0.0.0.0");
}

bootstrap();
