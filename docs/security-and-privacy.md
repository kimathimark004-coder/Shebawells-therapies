# Security and privacy

## Application controls

- Every admin API route checks a live server-side session and an active `ADMIN` record.
- Passwords use Argon2id. Login regenerates the session ID; logout revokes it. Session cookies are HttpOnly and SameSite Strict; production requires Secure cookies and a private session secret.
- The API restricts CORS to the configured web origin, validates request origin and a custom request header on writes, rejects unknown DTO fields, limits JSON size, uses Helmet and sends no-store responses.
- Authentication, availability, booking and contact endpoints use shared PostgreSQL rate-limit counters.
- The API recomputes availability at submission. A database exclusion constraint prevents overlapping pending/confirmed reservations, including concurrent submissions. Idempotency keys make retries safe.
- Public service and journal projections allowlist configured slugs and public fields. Contact forms require explicit privacy consent at the API boundary. Admin notes and enquiries require admin access.
- Journal bodies are structured plain text. The web renders them as text rather than injecting markup.
- The application has no analytics or marketing trackers, payment code, client accounts, chat or third-party notification provider.

## Personal information

The booking form collects a name and email and permits a phone number and short practical note. The enquiry form collects a name, email and message. Each form discourages detailed health information and requires consent before submission.

No retention interval for bookings, enquiries, audit records or backups has been supplied. Enquiry expiration is therefore unset and the application does not delete enquiries on an assumed schedule. This must be resolved with the owner and counsel before enabling public forms in production. The draft Privacy Notice identifies the missing periods as counsel-confirmation items.

## Production requirements

The legal pages are DRAFT and hidden in production. Do not launch until counsel approves the Privacy Notice, Terms, lawful basis, processors, retention, rights-request process, and any required local notices. The owner must approve all remaining items in the [launch checklist](launch-checklist.md).

Use managed secret storage, HTTPS, a restricted database role, encrypted backups and tested restoration. Configure private administrator values only in environment secrets. No real admin values or client records are part of the repository.
