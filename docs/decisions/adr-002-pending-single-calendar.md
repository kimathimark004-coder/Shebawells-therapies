# ADR 002: Pending requests reserve one calendar slot

- **Status:** Accepted pending owner policy confirmation
- **Decision:** Start with one calendar resource; a public booking reserves the slot as `PENDING` until an administrator confirms. Pending and confirmed requests both block overlapping availability.
- **Reason:** Avoid falsely promising confirmation and avoid overbooking while a request waits for review.
- **Trade-off:** An unreviewed request temporarily blocks a slot; cancellation releases capacity. Confirm this workflow and response-time policy with the business.
