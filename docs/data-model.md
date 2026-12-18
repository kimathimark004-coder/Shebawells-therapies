# Data model

The Prisma schema is in `packages/database/prisma/schema.prisma`. Migrations are new and do not import the archived database or its records.

| Model | Purpose |
|---|---|
| `AdminUser` | Administrator identity, Argon2id password hash, active state and role. |
| `Service` | Configured service description, duration, buffer, visibility and active state. No fee or currency columns are present. |
| `AvailabilityRule` | Weekday and local opening period. |
| `AvailabilityException` | Date-specific closure or additional hours, with an internal reason. |
| `Booking` | Request reference, idempotency key, required contact fields, optional phone/practical note, private admin note, UTC start/end/busy interval, timezone and status. |
| `JournalPost` | Article title, excerpt, structured plain-text body, publication state and optional search metadata. |
| `ContactInquiry` | Name, email and general enquiry message. Retention is not configured until the owner and counsel set a policy. |
| `AuditEvent` | Administrator action, target and timestamp; does not store contact-message content. |
| `AppSetting` | Internal minimum-notice and booking-window controls. |
| `RateLimitCounter` | Hashed request key, counter and short expiry used by the shared limiter. |

`connect-pg-simple` stores server-side sessions in its PostgreSQL table; sessions are not Prisma models. There is no client account or messaging model.

## Booking capacity

`PENDING` and `CONFIRMED` requests block capacity. `CANCELLED` and `COMPLETED` do not. `endAt` marks the end of the session; `busyUntil` includes the configured buffer. The GiST exclusion constraint protects `[startAt, busyUntil)` for active requests. The server validates exact available UTC instants using Africa/Nairobi local calendar dates before attempting a transaction. An idempotency key returns its committed booking on retries.

## Fresh database setup

```powershell
pnpm db:generate
pnpm db:verify
```

Use an empty database created for this application. The seed contains only owner-provided practice details and configured draft service content; it creates an admin only from private environment values.
