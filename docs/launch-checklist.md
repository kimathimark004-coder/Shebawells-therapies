# Launch checklist

Production remains blocked until the remaining unchecked items below are resolved. Edit statuses in `packages/shared/src/content-config.ts` only after the owner or counsel has approved the corresponding content.

## Completed (Phases 1–6)

### Functionality, accessibility & responsive UX (Phase 1)
- [x] Fixed `docker-compose.yml` PostgreSQL healthcheck to read `POSTGRES_USER` and `POSTGRES_DB` from env.
- [x] Hardened booking flow (`idempotencyKey` resets on service/date/slot change; bounces to Step 2 only on `409` conflict; human-readable `Africa/Nairobi` dates; `inputMode="tel"`).
- [x] Improved admin login/logout busy states, debounced search with `AbortController`, and inline two-step Cancel confirmation (no browser `alert`/`confirm`).
- [x] Applied iOS Safari safeguards: `viewportFit: "cover"`, safe-area insets, `min-height: 80dvh`, native date/time normalization, 44px minimum tap targets, theme-init script to prevent dark-mode flash.
- [x] Added `robots: { index: false, follow: false }` to `/admin` and `/booking/confirmation`.
- [x] Lint (0 warnings), typecheck (`@sheba/shared`, `@sheba/api`, `@sheba/web`), and unit tests (15/15) pass.

### Images & performance (Phase 2)
- [x] Compressed `apps/web/public/` from 7.2 MB to 200.6 KB (97.3% reduction):
  - `public/shebawells-mark.png` (14.1 KB, 225×200)
  - `public/images/dorcas-marangu-portrait.webp` (89.7 KB, 1200×989)
  - `public/images/therapy-room.webp` (96.9 KB, 1024×1536)
- [x] Removed 18 unused, duplicate, or hash-named image files (including exact duplicate `38809853439143ae7cd35165799d32e4.jpg`, `download.png`, and `download (1).png`).
- [x] Wired images with `next/image`, descriptive alt text, responsive `sizes`, and lazy loading below the fold.

### Motion & polish (Phase 3)
- [x] Added gentle `Reveal` scroll fade/rise component (`IntersectionObserver`, one-shot), hero stagger, calm hover lift and press states, and full `prefers-reduced-motion` overrides.

### Tone, copy & verified practice details (Phase 4)
- [x] Standardized branding to **Shebawells Therapies** (one word) across app and shared config.
- [x] Published verified details from the official flyer and Hona profile: 9 years’ experience, Counseling Psychologist · Marriage & Family Therapist, English & Kiswahili, Christian/spiritual approach option, *Verified by Hona* link, and 14 areas of support.
- [x] Updated session pricing & durations:
  - Individual Therapy: **KSH 3,000 per 60-minute session**
  - Couples Counselling: **KSH 6,000 per 2-hour session (120 minutes)**
- [x] Published warm, plain-language copy across home, about, services, booking, confirmation, contact, journal, error, and 404 pages, with confidentiality reassurance and first-session expectations.
- [x] Enabled urgent-support block with separate valid `tel:999` and `tel:112` links, Kenya Red Cross (`1199`), and Befrienders Kenya (`+254 722 178 177`), plus a footer emergency callout.

### SEO (Phase 5)
- [x] Added `apps/web/src/lib/seo.ts` with canonical URLs, Open Graph, Twitter cards, and `MedicalBusiness` JSON-LD structured data (`KES 3000` / `KES 6000` offers).
- [x] Applied `buildPageMetadata` across public routes, including `/journal` and `/journal/[slug]`.
- [x] Added `sitemap.ts` and `robots.ts` (indexing disabled outside `DEPLOYMENT_ENV=production`; `/admin` and `/booking/confirmation` disallowed).
- [x] Confirmed single `<h1>` per page and descriptive link labels.

### Security, icons & config (Phase 6)
- [x] Confirmed `AdminGuard` protects every admin controller (`admin/availability`, `admin` bookings/settings, `admin/journal`, `admin/services`, `auth/session`), plus `RateLimitService`, `helmet()`, `httpOnly`/`sameSite: "strict"` Postgres-backed sessions, and `ValidationPipe` whitelisting.
- [x] Normalized trailing slashes on `WEB_ORIGIN` in `apps/api/src/main.ts` to prevent accidental CSRF/origin rejections.
- [x] Added `Strict-Transport-Security` header in production in `apps/web/next.config.ts`.
- [x] Documented `NEXT_PUBLIC_SITE_URL`, `DEPLOYMENT_ENV`, and `CONTENT_PREVIEW_DRAFTS` in `.env.example`.
- [x] Generated `apps/web/src/app/icon.png` (64×64) and `apps/web/src/app/apple-icon.png` (180×180) from `shebawells-mark.png`.
- [x] Verified no analytics/marketing cookies exist (only `localStorage` theme preference and admin-only `sheba.sid` session cookie).
- [x] Verified warm, accessible `not-found.tsx` (404) and `error.tsx` pages exist.

---

## Remaining launch blockers

### Owner review (Dorcas Marangu)
- [ ] Approve final wording for **Group Sessions** (currently `DRAFT`; topic, size, schedule, and format are unset).
- [ ] Provide CBT certificate body, title, and year only if a certificate claim should be shown.
- [ ] Confirm holiday/closure dates and review the 15-minute booking buffer.
- [ ] Review private 24-hour minimum-notice and 60-day booking-window defaults in admin settings.
- [ ] Confirm cancellation, late-arrival, missed-session, and refund rules.
- [ ] Supply/approve full articles before enabling the public **Journal** (currently `DRAFT`; hidden until approved).
- [ ] Confirm usage rights/consent for `dorcas-marangu-portrait.webp` and `therapy-room.webp` if not already documented.

### Counsel, privacy & legal sign-off (HARD BLOCKER before public forms go live)
- [ ] Confirm and approve **Privacy Notice** (`privacy` is currently `DRAFT`; note that `ContactForm` and `BookingFlow` link to `/privacy`, which returns 404 when draft preview is off).
- [ ] Confirm and approve **Terms of Use** (`terms` is currently `DRAFT`).
- [ ] Record Dorcas’s answers to the 5 legal items:
  1. Retention periods for appointment requests, enquiries, audit logs, and backups.
  2. Live website host, database provider, and email provider.
  3. Exact cancellation, late-arrival, missed-session, and refund policy.
  4. ODPC registration status (Kenya Data Protection Act, 2019).
  5. Dated written approval ("Approved") to switch `privacy` and `terms` from `DRAFT` to `APPROVED`.
- [ ] Remove `noindex` from `privacy/page.tsx` and `terms/page.tsx` once approved.

### Operational readiness & live testing
- [ ] Set production domain (`NEXT_PUBLIC_SITE_URL`, `WEB_ORIGIN`, `NEXT_PUBLIC_API_URL`, `API_URL_INTERNAL`) and set `DEPLOYMENT_ENV=production`, `CONTENT_PREVIEW_DRAFTS=false`, `SESSION_COOKIE_SECURE=true`.
- [ ] Provision private `DATABASE_URL`, `SESSION_SECRET` (32+ random chars), `ADMIN_EMAIL`, and `ADMIN_PASSWORD` via the host secret manager.
- [ ] Configure production HTTPS, database access controls, automated backups, and restore testing.
- [ ] Decide how new requests are monitored while no outbound email/SMS provider is configured.
- [ ] Run against a live PostgreSQL instance before launch:
  - `pnpm db:verify`
  - `pnpm test:integration` (currently skipped in container without Postgres)
  - `pnpm build`
  - `pnpm test:e2e` (Playwright browser journey with real admin env values)
- [ ] Run a final Lighthouse / Core Web Vitals pass and manual keyboard/screen-reader check on the live URL.
