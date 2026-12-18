# Testing and verification

## Automated coverage

- `apps/api/src/availability/availability.logic.spec.ts`: unit tests for business-local slot creation, buffer overlap, blocked dates, horizon, date-only stability and DST transitions.
- `apps/web/tests/visitor-admin-journey.spec.ts`: Playwright E2E that rejects direct booking/contact API requests without consent, verifies public contact consent and booking consent controls, requests a seeded appointment, checks the response is pending and does not expose contact/admin fields, verifies the reserved slot disappears from availability, exercises unauthenticated admin denial, then signs in, reviews/confirms the request, exercises booking sorting/agenda and journal preview, publishes and removes a test article, and verifies saved public settings flow through the public pages before restoring the original settings.
- `apps/api/src/privacy-consent.spec.ts` and `apps/api/src/bookings/bookings.service.spec.ts`: focused checks for strict server-side consent validation and returning the existing idempotent booking after a concurrent database overlap conflict.
- `apps/api/src/services/public-settings.controller.spec.ts`: verifies the public settings allowlist and effective timezone fallback.
- `.github/workflows/ci.yml`: new PostgreSQL 16 service; fresh migration and demo seed; lint, type-check, unit tests, production build and Chromium E2E.
- `apps/api/src/bookings/postgres.integration.spec.ts`: PostgreSQL tests race same-slot requests and cover date-only exceptions. The Prisma exclusion constraint is the final booking concurrency guard.

## Commands

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm db:verify
pnpm build
pnpm --filter @sheba/web exec playwright install chromium
pnpm test:e2e
```

`pnpm test:e2e` builds the web app for production mode, then requires PostgreSQL at the configured URL, applied migrations, an admin from the seed, Chromium and the local API (Playwright starts both app processes). The API tests and web build do not contact PostgreSQL; the migration/seed and E2E checks do.

## Latest local verification

- The shell did not have `pnpm` on `PATH`; verification used the already-installed workspace binaries directly. No dependency installation was needed.
- A fresh PostgreSQL 16 database applied all three migrations; the seed completed, and `prisma migrate status` reported the schema up to date.
- API suite: 15 passed, 0 failed, 0 skipped (13 unit tests plus 2 PostgreSQL integration tests). Integration coverage includes overlapping appointment races and date-only exceptions east of UTC.
- API and web ESLint/type-check passed; API TypeScript compilation and the Next.js production build passed.
- Staging Playwright suite: 2 passed and the production-only gate was skipped; the visitor/admin journey covered consent, booking reservation, admin confirmation, journal draft handling and settings. The accessibility smoke test covered skip-link keyboard focus, reduced-motion opt-out, normal motion, light/dark text and form-control contrast, administrator navigation contrast, labels, 16px form controls, 44px mobile header controls and horizontal overflow at 390px and 768px.
- The production content-gate test passed separately. It verified that unapproved services, journal and legal pages remain unavailable, draft navigation and enquiry controls are hidden, and the urgent-support number is not shown.
- Desktop and mobile screenshots were recaptured during the successful staging journey.
- The sampled foreground/background pairs met WCAG AA thresholds: 4.5:1 for text and 3:1 for actual form-control borders and focus indicators in both themes, including the admin sign-in field and dark administrator navigation. An initial run exposed low-contrast dark-mode field and navigation colors; these were corrected before the passing run. This is a focused automated check, not a full WCAG conformance audit or screen-reader review.
- Motion is limited to short opacity/6px entrance transitions, staggered cards, 1–2px hover lift and concise control color transitions. Reduced-motion mode disables entrance animations and transforms.

The direct Windows PowerShell verification commands were:

```powershell
# packages/database; DATABASE_URL points to the isolated local PostgreSQL on port 55432
.\node_modules\.bin\prisma.cmd migrate deploy
.\node_modules\.bin\tsx.cmd prisma\seed.ts
.\node_modules\.bin\prisma.cmd migrate status

# apps/api; RUN_DB_INTEGRATION=true
.\node_modules\.bin\tsx.cmd --test src\availability\availability.logic.spec.ts src\auth\auth.service.spec.ts src\admin\booking-status.spec.ts src\privacy-consent.spec.ts src\services\public-settings.controller.spec.ts src\bookings\bookings.service.spec.ts src\bookings\postgres.integration.spec.ts
.\node_modules\.bin\tsc.cmd --noEmit -p tsconfig.json
.\node_modules\.bin\eslint.cmd src --max-warnings=0
.\node_modules\.bin\tsc.cmd -p tsconfig.json

# apps/web
.\node_modules\.bin\eslint.cmd src tests --max-warnings=0
.\node_modules\.bin\tsc.cmd --noEmit
.\node_modules\.bin\next.cmd build
$env:SAVE_PORTFOLIO_SCREENSHOTS = "true"
.\node_modules\.bin\playwright.cmd test
$env:DEPLOYMENT_ENV = "production"
$env:NODE_ENV = "production"
.\node_modules\.bin\playwright.cmd test --grep "production hides"
```

## Manual accessibility pass

The automated smoke test covers representative keyboard focus, reduced motion, field labels and contrast in both themes. A full screen-reader review, every-route keyboard pass, and Lighthouse measurement have not been performed. Do not claim Lighthouse scores until measured against a deployed build.

## Reporting

Record only commands that actually passed. No source-archive runtime test, Lighthouse score, penetration test or accessibility certification is claimed by this project.
