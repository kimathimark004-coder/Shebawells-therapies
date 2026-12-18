# ADR 001: Keep a web/API monorepo

- **Status:** Accepted
- **Decision:** Use Next.js App Router, a separate NestJS REST API, Prisma/PostgreSQL and a small shared-contract package.
- **Reason:** The product needs public server-rendered pages, a separately guarded admin surface, server-authoritative availability and demonstrable migrations. Shared package contains only genuinely shared TypeScript contracts.
- **Trade-off:** Two deployable apps need origin/CORS/session configuration. Keep server secrets and database access on the API side.
