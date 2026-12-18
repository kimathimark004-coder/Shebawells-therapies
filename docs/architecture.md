# Architecture

## Runtime shape

```text
Browser ── Next.js App Router (apps/web)
    │             │
    │ public APIs │ server-side API fetches
    └─────────────┴── NestJS REST API (apps/api)
                          │
                    Prisma / PostgreSQL
```

The web app renders public routes server-first and uses client components for the booking journey, forms, theme control and admin workspace. The API owns validation, authentication, authorization, privacy filtering, booking availability and state transitions.

## API areas

`auth`, `bookings`, `availability`, `services`, `journal`, `contact`, `admin`, `audit` and `prisma`.

| Route | Access | Purpose |
|---|---|---|
| `GET /api/services`, `/api/services/:slug` | Public | Configured, active service projections only. |
| `GET /api/availability?serviceId=&date=` | Public, rate-limited | Server-created slots in Africa/Nairobi. |
| `GET /api/public/settings` | Public | Owner-approved identity/contact/timezone fields. |
| `POST /api/bookings` | Public, rate-limited | Revalidate and reserve a slot as pending. |
| `GET /api/journal`, `/api/journal/:slug` | Public | Approved configured articles only; currently none are approved. |
| `POST /api/contact` | Public, rate-limited | General enquiry with server-validated consent. |
| `/api/auth/*` | Public login/logout; session is admin-only | Server-side admin session. |
| `/api/admin/*` | Active administrator only | Bookings, availability, services, journal CMS, settings and audit. |

## Booking consistency

1. Availability reads the configured service duration/buffer, weekday rules and date exceptions. It applies the Nairobi timezone, private notice/window settings and existing active reservations.
2. The visitor submits the selected UTC instant and minimum contact data, plus a random idempotency key.
3. The API recalculates that local calendar date and rejects any instant that is no longer an exact available slot.
4. PostgreSQL stores the booking as pending. An exclusion constraint protects `[startAt, busyUntil)` for pending and confirmed requests.
5. A repeated idempotency key returns its committed booking after a concurrent overlap conflict.

Session `endAt` and capacity-blocking `busyUntil` are distinct UTC instants; timezone is stored with each booking. Weekly rules use local time. Admin date filters and exceptions use the same configured timezone.

## Content publication

`packages/shared/src/content-config.ts` is the single source for the status of approved, draft and pending owner-supplied content. Web route visibility and API allowlists use those statuses. Draft preview is available only outside production or when an explicitly configured staging deployment enables it. Journal links and routes are hidden until an article is approved.

The administrator can edit database service/journal content, but public services and journal posts still must match configured approved slugs. Unapproved edits cannot become public by changing a database flag alone.

## Session and data boundaries

Admin sessions are opaque server-side PostgreSQL sessions. The cookie is HttpOnly, SameSite Strict and Secure in production. Login regenerates session IDs; every protected API request resolves an active admin. CORS is exact-origin allowlisted, and write requests require the configured Origin plus a custom request header.

Rate-limit counters are shared through PostgreSQL. `Helmet` headers and API `Cache-Control: no-store` are enabled. No access token is stored in browser storage. Personal information retention is not set until owner/counsel approval; see [security and privacy](security-and-privacy.md).

## Deployment

Use separate web/API runtimes and managed PostgreSQL. Configure the private server-side API URL, browser-visible API URL, exact web origin and secret values through environment configuration. Apply migrations before starting API replicas. See [deployment guidance](deployment.md).
