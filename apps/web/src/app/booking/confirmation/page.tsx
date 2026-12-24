import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicLinks } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Request Received",
  robots: { index: false, follow: false },
};

export default async function BookingConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  if (!publicLinks().booking) notFound();
  const { reference } = await searchParams;
  const settings = await getPublicSettings();

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Thank you</span>
          <h1>We’ve received your request.</h1>
          <p>Your slot is held as pending until the practice confirms it directly with you.</p>
        </div>
      </section>
      <section className="content-section">
        <div className="container">
          <div className="success-panel" role="status" aria-live="polite">
            <span className="success-icon" aria-hidden="true">✓</span>
            <h2>Thank you for taking this step.</h2>
            <p>
              {settings.responseTimeConfirmed && settings.responseTimeText
                ? settings.responseTimeText
                : "We will follow up using the contact details you shared to confirm your session."}
            </p>
            {reference && (
              <p className="booking-summary">
                <strong>Reference:</strong> {reference}
              </p>
            )}
            <div style={{ marginTop: 24 }}>
              <Link className="button button-forest" href="/">
                Return home <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
