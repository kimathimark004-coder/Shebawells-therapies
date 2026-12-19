import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftNote } from "@/components/content-status-note";
import { isVisible } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Terms for using the Shebawells Therapies website and requesting appointments.",
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  const legal = siteContent.legal.terms;
  if (!isVisible(legal.status)) notFound();
  const email = siteContent.contact.publicDetails.value.email;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <DraftNote status={legal.status} />
          <span className="eyebrow">Terms</span>
          <h1>Terms of use</h1>
          <p>{legal.notice}</p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow legal-draft">
          <p className="notice-box">
            Draft for review by Dorcas Marangu and legal counsel before final publication.
          </p>
          <h2>Who we are</h2>
          <p>
            {siteContent.identity.legalName.value} offers 60-minute individual therapy and 2-hour couples counselling
            sessions in person and online in {siteContent.identity.location.value}.
            Contact: <a href={`mailto:${email}`}>{email}</a>.
          </p>
          <h2>Appointment requests and fees</h2>
          <p>
            Submitting a request through this website does not automatically confirm a
            session. Requests remain pending until the practice replies to confirm. Current
            published fees: {siteContent.serviceFeeNotice.value} Payment timing and accepted
            methods: {legal.unknown}.
          </p>
          <h2>Cancellations, rescheduling, and missed sessions</h2>
          <p>{siteContent.booking.cancellation.value}</p>
          <p>
            Confirm final late-arrival, missed-session, and refund rules: {legal.unknown}.
          </p>
          <h2>Not an emergency service</h2>
          <p>
            {siteContent.careNotice.value} {siteContent.urgentSupport.message}
          </p>
          <h2>Governing law</h2>
          <p>
            These terms are intended to be governed by the laws of{" "}
            {siteContent.legal.jurisdiction.value}. Confirm final dispute-resolution wording:{" "}
            {legal.unknown}.
          </p>
        </article>
      </section>
    </>
  );
}
