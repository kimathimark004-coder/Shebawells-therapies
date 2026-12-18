import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DraftNote } from "@/components/content-status-note";
import { isVisible, publicLinks } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = { title: "Request received", robots: { index: false, follow: false } };

export default async function BookingConfirmationPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  if (!publicLinks().booking) notFound();
  const { reference } = await searchParams;
  const showDraftResponse = isVisible(siteContent.booking.requestResponse.status);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <DraftNote status={siteContent.booking.requestResponse.status} />
          <span className="eyebrow">Thank you</span>
          <h1>Your request has been received.</h1>
          <p>It is not confirmed until the practice replies.</p>
        </div>
      </section>
      <section className="content-section">
        <div className="success-panel" role="status">
          <span className="success-icon" aria-hidden="true">✓</span>
          <h2>Thank you for reaching out.</h2>
          <p>
            {showDraftResponse
              ? siteContent.booking.requestResponse.value
              : "We have received your session request. It remains pending until the practice contacts you to confirm."}
          </p>
          {reference && (
            <p className="booking-summary">
              <strong>Reference:</strong> {reference}
            </p>
          )}
          <div style={{ marginTop: 24 }}>
            <Link className="button button-dark" href="/">
              Return home <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
