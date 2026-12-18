import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/forms";
import { apiGet } from "@/lib/api";
import type { PublicService } from "@sheba/shared";
import { siteContent, visibleServiceSlugs } from "@sheba/shared";
import { canPreviewDrafts, isVisible, publicLinks } from "@/lib/content";
import { DraftNote } from "@/components/content-status-note";

export const metadata: Metadata = {
  title: "Request a session",
  description: "Request a 60-minute therapy session in Nairobi or online.",
};

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  if (!publicLinks().booking) notFound();
  const params = await searchParams;
  let services: PublicService[] = [];
  let serviceUnavailable = false;
  try {
    const available = await apiGet<PublicService[]>("/services");
    const visibleSlugs = new Set(visibleServiceSlugs(canPreviewDrafts()));
    services = available.filter((service) => visibleSlugs.has(service.slug));
  } catch { serviceUnavailable = true; }
  if (!serviceUnavailable && services.length === 0) notFound();
  const showResponseDraft = isVisible(siteContent.booking.requestResponse.status);
  const showCancellationDraft = isVisible(siteContent.booking.cancellation.status);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Session request</span>
          <h1>Choose a time to talk.</h1>
          <p>
            Sessions are {siteContent.identity.sessionLengthMinutes.value} minutes, in person or online, in {siteContent.identity.location.value}.
          </p>
          <p>Times are shown in {siteContent.booking.timezone.value}.</p>
        </div>
      </section>
      <BookingFlow
        services={services}
        initialSlug={params.service}
        serviceUnavailable={serviceUnavailable}
        initialTimezone={siteContent.booking.timezone.value}
      />
      {(showResponseDraft || showCancellationDraft) && (
        <section className="container booking-policy-preview" aria-label="Draft booking notes">
          {showResponseDraft && (
            <div className="draft-copy">
              <DraftNote status={siteContent.booking.requestResponse.status} />
              <p>{siteContent.booking.requestResponse.value}</p>
            </div>
          )}
          {showCancellationDraft && (
            <div className="draft-copy">
              <DraftNote status={siteContent.booking.cancellation.status} />
              <p>{siteContent.booking.cancellation.value}</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
