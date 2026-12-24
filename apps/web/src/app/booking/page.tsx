import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/forms";
import { UrgentSupport } from "@/components/urgent-support";
import { SiteMessage } from "@/components/site-message";
import { apiGet, logApiError } from "@/lib/api";
import { getPublicSettings } from "@/lib/settings";
import { bookableServiceSlugs, siteContent, DELIVERY_COPY, type PublicService } from "@sheba/shared";
import { canPreviewDrafts, publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Request a Session",
  description:
    "Request a confidential individual or couples therapy session with Shebawells Therapies. In-person sessions in Nairobi, online sessions available across Kenya.",
  path: "/booking",
});

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  if (!publicLinks().booking) notFound();
  const params = await searchParams;
  const settings = await getPublicSettings();

  let services: PublicService[] = [];
  let serviceUnavailable = false;
  try {
    const available = await apiGet<PublicService[]>("/services");
    const allowedSlugs = new Set(bookableServiceSlugs(canPreviewDrafts()));
    services = available.filter((service) => allowedSlugs.has(service.slug));
  } catch (error) {
    logApiError("[booking] Failed to fetch bookable services", error);
    serviceUnavailable = true;
  }

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Session request</span>
          <h1>Choose a time that feels manageable.</h1>
          <p>
            {DELIVERY_COPY}. Times are shown in {siteContent.booking.timezone.value}. Your request
            stays pending until confirmed directly with you.
          </p>
        </div>
      </section>

      <section className="content-section booking-section">
        <div className="container">
          <BookingFlow
            services={services}
            initialSlug={params.service}
            serviceUnavailable={serviceUnavailable}
            initialTimezone={siteContent.booking.timezone.value}
            whatsappNumber={settings.whatsappNumber}
            bookingLegalReady={settings.bookingLegalReady}
            privacyApproved={settings.privacyApproved}
            termsApproved={settings.termsApproved}
          />
          <div className="booking-policy-stack">
            {settings.responseTimeConfirmed && settings.responseTimeText && (
              <SiteMessage variant="info">
                <p>{settings.responseTimeText}</p>
              </SiteMessage>
            )}
            {settings.cancellationConfirmed && settings.cancellationPolicy && (
              <SiteMessage variant="caution">
                <p>{settings.cancellationPolicy}</p>
              </SiteMessage>
            )}
            <UrgentSupport />
          </div>
        </div>
      </section>
    </>
  );
}
