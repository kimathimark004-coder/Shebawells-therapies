import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/forms";
import { apiGet } from "@/lib/api";
import type { PublicService } from "@sheba/shared";
import { siteContent, visibleServiceSlugs } from "@sheba/shared";
import { canPreviewDrafts, isVisible, publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { UrgentSupport } from "@/components/urgent-support";

export const metadata = buildPageMetadata({
  title: "Request a Therapy Session",
  description:
    "Request a confidential individual (60 minutes, KSH 3,000) or couples (2 hours, KSH 6,000) therapy session in Nairobi or online.",
  path: "/booking",
});

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  if (!publicLinks().booking) notFound();
  const params = await searchParams;
  let services: PublicService[] = [];
  let serviceUnavailable = false;
  try {
    const available = await apiGet<PublicService[]>("/services");
    const visibleSlugs = new Set(visibleServiceSlugs(canPreviewDrafts()));
    services = available.filter((service) => visibleSlugs.has(service.slug));
  } catch {
    serviceUnavailable = true;
  }
  if (!serviceUnavailable && services.length === 0) notFound();
  const showResponse = isVisible(siteContent.booking.requestResponse.status);
  const showCancellation = isVisible(siteContent.booking.cancellation.status);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Session request</span>
          <h1>Choose a time that feels manageable.</h1>
          <p>
            Individual sessions are 60 minutes (KSH 3,000) and couples sessions are 2 hours (KSH 6,000),
            in person or online in {siteContent.identity.location.value}.
          </p>
          <p>
            Times are shown in {siteContent.booking.timezone.value}. There is no pressure — your request
            remains pending until we confirm it with you directly.
          </p>
        </div>
      </section>
      <BookingFlow
        services={services}
        initialSlug={params.service}
        serviceUnavailable={serviceUnavailable}
        initialTimezone={siteContent.booking.timezone.value}
      />
      <section className="container booking-policy-preview" aria-label="Booking information">
        {showResponse && (
          <div className="notice-box">
            <p style={{ margin: 0 }}>{siteContent.booking.requestResponse.value}</p>
          </div>
        )}
        {showCancellation && (
          <div className="draft-copy">
            <p>{siteContent.booking.cancellation.value}</p>
          </div>
        )}
        <UrgentSupport />
      </section>
    </>
  );
}
