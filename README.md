# Shebawells Therapies

A calm, accessible website and private appointment-request workspace for a single-practitioner therapy practice in Nairobi, Kenya. The new implementation uses Next.js, NestJS, PostgreSQL and Prisma. It does not import the archived site's credentials, client records, messaging code, database or unapproved media.

## What is included

- Public home, approach, service, contact, booking, privacy and terms routes. Journal routes remain unavailable until an article is approved.
- Multi-step booking with server-generated Africa/Nairobi availability, configurable private notice/window limits, idempotency, and transactional overlap protection. Requests remain pending until an administrator confirms them.
- Admin session authentication, booking management, opening hours and blocked dates, service and journal editing, booking controls, and an audit trail.
- One status-controlled content source at `packages/shared/src/content-config.ts`. Approved content can render publicly; draft content is restricted to staging preview; pending content is not rendered.
- Typographic artwork, an approved logo mark, light/dark themes, responsive layouts, visible keyboard focus and reduced-motion support. No unapproved photographs or fonts are included.
- No payment flow, client accounts, chat, analytics, marketing cookies, or outbound email/SMS integration.

## Local setup (Windows PowerShell)

Use Node.js 20.11 or newer and pnpm 10.12.4. Copy `.env.example` to `.env`, then set private local database credentials, `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 characters, and the admin email/password through local environment settings. Do not commit `.env` or use development credentials in production.

```powershell
pnpm install
docker compose up -d postgres
pnpm db:generate
pnpm db:verify
pnpm dev
```

Open `http://localhost:3000`; the API listens on port 4000 (`pnpm dev` runs both together in one command).

### Health check & troubleshooting

- API health check: `http://127.0.0.1:4000/api/health` (returns `{ "status": "ok", "database": "ok" }` when both API and PostgreSQL are healthy).
- Bookable services check: `http://127.0.0.1:4000/api/services`.
- If `pnpm dev` exits because port 3000 is already occupied by an old Next.js process (which also stops the API via `concurrently -k`), clear stray Node processes and start again:

```powershell
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
pnpm dev
```

- On Windows, keep `API_URL_INTERNAL=http://127.0.0.1:4000` in `.env` so server-side requests use IPv4 directly instead of IPv6 `::1`.
- For local booking tests with temporary weekday hours (never use in production):

```powershell
$env:SEED_DEV_TEST_AVAILABILITY="true"; pnpm db:seed
``` The database seed creates only configured services and practice hours. It creates an administrator only when both private admin environment values are provided. No default administrator credentials are included.

To preview draft public copy locally, use `CONTENT_PREVIEW_DRAFTS=true` with `DEPLOYMENT_ENV=staging`. Never enable this for production. The production web build must use `DEPLOYMENT_ENV=production`.

## Verification

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm db:verify
pnpm build
pnpm test:e2e
```

Database-backed checks require the configured PostgreSQL service. The browser journey requires Playwright Chromium and private admin setup values. See [testing notes](docs/testing.md) for precise commands and the latest verified results.

## Readiness

Production launch is blocked while legal pages and several service, policy and operational items remain draft or pending. See the [launch checklist](docs/launch-checklist.md) for every item that needs owner or counsel approval. Deployment guidance is in [docs/deployment.md](docs/deployment.md); the final repository audit is in [docs/final-audit.md](docs/final-audit.md).

Other engineering references: [architecture](docs/architecture.md), [data model](docs/data-model.md), [security and privacy](docs/security-and-privacy.md), [owner data inventory](docs/owner-data-inventory.md), [product brief](docs/product-brief.md), and [architecture decisions](docs/decisions/).
