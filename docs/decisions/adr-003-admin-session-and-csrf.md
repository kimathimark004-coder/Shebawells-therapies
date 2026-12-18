# ADR 003: Opaque admin session, not browser bearer tokens

- **Status:** Accepted
- **Decision:** Use server-side PostgreSQL sessions, Argon2id password hashes, HttpOnly/SameSite cookies, per-request active-admin lookup, exact-origin CORS and origin/custom-header checks for mutations.
- **Reason:** Avoid exposing privileged bearer tokens to browser storage; make authorization explicit and revocable.
- **Trade-off:** Session storage depends on PostgreSQL availability. Production requires HTTPS and secure cookies.
