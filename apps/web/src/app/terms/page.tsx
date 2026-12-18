import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftNote } from "@/components/content-status-note";
import { canPreviewDrafts, isVisible } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Terms",
  robots: { index: false, follow: false },
};

export default function TermsPage() {
  const legal = siteContent.legal.terms;
  if (!isVisible(legal.status)) notFound();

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
          {canPreviewDrafts() && (
            <p className="notice-box">For counsel review. Not final legal text.</p>
          )}
          <h2>Who we are</h2>
          <p>
            Shebawells Therapies provides therapy sessions in Nairobi, Kenya.
            Contact:{" "}
            <a href={`mailto:${siteContent.contact.publicDetails.value.email}`}>
              {siteContent.contact.publicDetails.value.email}
            </a>
            .
          </p>
          <h2>Appointment requests</h2>
          <p>
            A request is pending until the practice replies to confirm it.
            Booking terms and any related fee rules are {legal.unknown}.
          </p>
          {isVisible(siteContent.booking.cancellation.status) && (
            <>
              <DraftNote status={siteContent.booking.cancellation.status} />
              <h2>Cancellations and changes</h2>
              <p>{siteContent.booking.cancellation.value}</p>
            </>
          )}
          <p>Late arrival, missed appointments and refund terms are {legal.unknown}.</p>
          <h2>Using this website</h2>
          <p>{legal.unknown}</p>
          <h2>Governing law</h2>
          <p>
            This draft is intended for use in {siteContent.legal.jurisdiction.value}.
            Applicable law and dispute terms are {legal.unknown}.
          </p>
        </article>
      </section>
    </>
  );
}
