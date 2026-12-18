# Final repository audit

Audit date: 2026-12-17

## Public content status

- Production content gate passed in Playwright.
- Production hides unapproved services, journal articles, draft legal pages and the enquiry form.
- Staging may display DRAFT copy only behind the staging preview setting.
- No PENDING urgent-support contact is published. Its contacts and contacts list remain disabled.
- No portrait or other owner photography is used. The supplied local folder contains a practitioner portrait and six stock-image files; consent and usage rights are not yet confirmed, so none have been copied or used. The approved symbol mark remains the only visual asset.
- No font files were supplied. The implementation uses system-safe fonts and has no external font request.
- Motion uses short opacity and 6px entrance transitions, staggered cards, subtle hover lift and brief control transitions. Reduced-motion mode disables entrance animations and transforms.

## Required term audit

Searched the repository source, tests and documentation, including hidden project files, excluding dependency and generated build output. Environment files were not inspected. All required prohibited-term categories were checked and returned zero matches.

A separate search of generated Prisma runtime output found upstream generated dependency comments. Those files are generated dependencies and are excluded from source control. They are not application content or repository source.
Generated-only matches are located in `packages/database/generated/client/runtime/library.d.ts:1006, 2404, 2608, 2786, 2796, 2935, 2937, 2978` and the minified upstream runtime `packages/database/generated/client/runtime/wasm-compiler-edge.js:59`. No generated files were changed.

## Claims and price audit

- No public price, currency or “from” amount renders.
- No service or fee notice renders in production because all configured service copy is DRAFT and hidden; staging preview cards show the supplied fee wording with a visible draft label.
- Public claims use the approved identity and contact facts in `packages/shared/src/content-config.ts`.
- The registration line is reproduced exactly:
  > Registered with the Counsellors and Psychologists Board. Reg. No. C&P/P/3207/2025. Authorised from 31 January 2025.
- The public name is consistently “Shebawells Therapies”.
- The practitioner title is “Founder and Therapist”.
- No outcome claims, ratings, fabricated endorsements, credentials, awards or statistics are present.

## Privacy and tracking

- No analytics, ad pixels, marketing cookies or third-party trackers were found in application source.
- Privacy and Terms remain DRAFT and are not available in production.
- Booking and enquiry forms require explicit privacy consent.
- Secrets and private setup values are environment-only. No `.env` or legacy booking/admin/client records were inspected or migrated.

## Verification

- Fresh PostgreSQL migrations: all 3 migrations applied successfully.
- API suite: 15 passed, 0 failed.
- API lint and TypeScript checks passed.
- Web lint and TypeScript checks passed.
- Next.js production build passed.
- Staging Playwright: visitor/admin journey and accessibility smoke test passed.
- Production Playwright content gate: passed.
- Accessibility smoke test passed for representative keyboard skip-link focus, 4.5:1 text contrast, 3:1 control/focus contrast and labelled forms in both themes.
- The final accessibility smoke also checked 16px form controls and supporting copy, 44px mobile header controls, horizontal overflow at 390px and 768px, reduced-motion opt-out, and text/border contrast in public forms, administrator sign-in and administrator navigation.
- Initial contrast checks identified low-contrast dark-mode field and navigation colors; both were corrected and the final accessibility run passed.
- This is an automated sample, not a full WCAG 2.2 conformance audit or screen-reader certification.
- Desktop and mobile screenshots were recaptured during the successful staging browser run.

## Remaining launch blockers

Production launch remains blocked until the owner and counsel approve the items in `docs/launch-checklist.md`, especially service copy, legal text, journal approval, urgent-support verification and operational secrets/domain settings.
