import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicLinks } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Request received",
  robots: { index: false, follow: false },
};

export default async function BookingConfirmationPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  if (!publicLinks().booking) notFound();
  const { reference } = await searchParams;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Thank you</span>
          <h1>We’ve received your request.</h1>
          <p>You did a brave thing by reaching out. Your slot is held as pending until we reply to confirm.</p>
        </div>
      </section>
      <section className="content-section">
        <div className="success-panel" role="status">
          <span className="success-icon" aria-hidden="true">✓</span>
          <h2>Thank you for trusting us with this step.</h2>
          <p>{siteContent.booking.requestResponse.value}</p>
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
