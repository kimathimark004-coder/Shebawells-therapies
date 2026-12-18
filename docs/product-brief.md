# Product brief

## Purpose and audience

Shebawells Therapies is the public information and appointment-request site for one therapy practice in Nairobi, Kenya. The site uses warm, plain language and avoids pressure or promised outcomes.

## Confirmed public facts

- Practitioner: Dorcas Marangu, Founder and Therapist.
- Location: Nairobi, Kenya; no street address or venue.
- Sessions: 60 minutes, in person or online.
- Approach: integrative, including cognitive behavioural therapy (CBT); the site uses only the supplied plain-language CBT description and makes no certificate claim.
- Public contact: the owner-provided telephone numbers, email and YouTube account in the central content configuration.
- Requests remain pending until an administrator confirms them.

## Roles and routes

- Visitor: public pages, approved service information, appointment requests when available, and general enquiries when approved.
- Administrator: one authenticated `ADMIN` role; manage bookings, weekly hours, blocked dates, services, journal drafts, private booking controls and audit records.
- No client accounts, payments, chat or multi-practitioner calendar.

Public routes include `/`, `/about`, `/services`, `/services/[slug]`, `/booking`, `/booking/confirmation`, `/contact`, `/privacy` and `/terms`. Journal routes are hidden until an article is approved. Admin routes live below `/admin`.

## Content and design

The status configuration at `packages/shared/src/content-config.ts` is authoritative. Production renders approved content only. Draft content can be previewed only in a non-production environment or explicitly enabled staging. Pending items are never public.

The interface uses a typographic editorial style, soft color, the approved logo mark, light/dark mode, restrained motion, keyboard focus and reduced-motion support. No unapproved photographs, credentials, outcomes or fee amounts appear.
