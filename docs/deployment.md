# Setup and deployment

## Private configuration

Copy `.env.example` to `.env` for local work. Keep all values private and out of source control. Configure these values through environment secrets in a deployment:

| Variable | Use |
|---|---|
| `DATABASE_URL` | PostgreSQL connection for the API and Prisma. |
| `SESSION_SECRET` | Random value of at least 32 characters. Rotate using a reviewed session invalidation plan. |
| `SESSION_COOKIE_SECURE` | Set to `true` behind HTTPS. Production startup fails closed otherwise. |
| `WEB_ORIGIN` | Exact public web origin allowed by the API. |
| `NEXT_PUBLIC_API_URL` | Browser-visible API URL. Never put secrets in a `NEXT_PUBLIC_*` value. |
| `API_URL_INTERNAL` | Server-side web-to-API URL. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Private initial administrator values. The seed creates an account only when both are supplied. Do not use shared or default credentials. |
| `BOOKING_SLOT_INTERVAL_MINUTES` | Internal slot cadence. The practice timezone and opening hours come from the approved content configuration and seeded calendar. |

Minimum notice and booking-window defaults are 24 hours and 60 days. They are internal scheduling controls, can be changed by an administrator, and are not public policy. The 15-minute buffer is also adjustable in the service administration. Closures can be maintained as blocked dates.

## Production gate

Do not launch while any required public content is DRAFT or PENDING. In particular, counsel must approve the privacy notice and Terms, and the owner must resolve the [launch checklist](launch-checklist.md). Production must use `DEPLOYMENT_ENV=production` and must not enable `CONTENT_PREVIEW_DRAFTS`.

The web/API code has no notification provider integration. Do not configure or send external email/SMS until the provider, data handling and copy are separately reviewed and approved. No payment, client account, chat or tracking service is configured.

## Release sequence

1. Complete every owner and counsel action in the launch checklist.
2. Configure a managed PostgreSQL database, restricted app role, TLS, backups and restoration checks.
3. Configure HTTPS, the exact web origin and secret values in the deployment secret manager.
4. Apply the committed Prisma migrations with `pnpm db:migrate`; seed configured practice content and provision the administrator with private environment values.
5. Build API and web using the production deployment flag; do not enable draft preview.
6. Deploy API and web, then verify cookies, CORS, admin authorization, booking status wording and availability against the approved calendar.
7. Run the accessibility and production-content checks documented in `testing.md` and `final-audit.md`.

`docker compose up -d postgres` is only for local development. It requires a local database password in `.env`; it is not a production template.
