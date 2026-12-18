# Launch checklist

Production remains blocked until the items below are resolved. Edit the statuses in `packages/shared/src/content-config.ts` only after the owner or counsel has approved the corresponding content.

## Owner review

- [ ] Approve the first-person description of Dorcas's approach, or keep it unpublished.
- [ ] Provide CBT certificate body, title and year only if the practice wants a certificate claim.
- [ ] Approve the Individual Therapy, Couples Counselling and Group Sessions copy. Group topic, size, schedule and format are not set.
- [ ] Decide whether to approve the trauma-related wording; it is currently omitted.
- [ ] Approve the “What to expect” section.
- [ ] Confirm holiday/closure dates and review the 15-minute booking buffer.
- [ ] Review the private 24-hour minimum-notice and 60-day booking-window defaults. Set intended values in admin controls; do not describe them publicly without approval.
- [ ] Approve booking request-response wording and the cancellation sentence. Late-arrival, missed-session and refund rules remain unset.
- [ ] Approve enabling the contact form and its response-time wording.
- [ ] Verify each urgent-support contact and approve the accompanying wording before enabling the block.
- [ ] Review each of the six journal topics and supply/approve complete article content individually. The public Journal remains hidden until at least one is approved.
- [ ] Confirm rights and subject consent for any portrait, logo variant or photography before adding it. The current symbol-only logo mark is the only approved visual asset.
- [ ] Review the supplied `C:\Users\ADMIN\OneDrive\Pictures\Therapy Images` folder. The practitioner portrait and six stock-image files are not used; confirm portrait consent and stock-photo usage rights before approving any of them.
- [ ] Supply any intended font files and confirm their usage rights. The current build uses system-safe fallbacks.

## Counsel and privacy review

- [ ] Replace the draft Privacy Notice with approved final wording before enabling public forms.
- [ ] Replace the draft Terms with approved final wording.
- [ ] Confirm lawful bases, data-subject rights and request handling, hosting and subprocessors.
- [ ] Set retention periods and deletion procedures for bookings, enquiries, audit records and backups. No enquiry expiry is currently configured.
- [ ] Review the cookie statement and confirm the final governing-law wording.
- [ ] Confirm cancellation, late-arrival, missed-session and any fee/refund terms before publishing them.

## Operational readiness

- [ ] Set the production domain and exact web/API origins.
- [ ] Provision private database, session and admin values through the deployment secret manager; do not put them in source or public build variables.
- [ ] Configure production HTTPS, Secure session cookies, database access controls, backups and restoration checks.
- [ ] Decide how requests are monitored and answered while no outbound email/SMS provider is configured.
- [ ] Run the production content/status audit and the keyboard, label, contrast and reduced-motion checks on the final deployed build.
- [ ] Confirm no DRAFT or PENDING copy is visible with production environment settings.
