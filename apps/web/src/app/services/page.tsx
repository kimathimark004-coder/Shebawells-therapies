import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceCard } from "@/components/service-card";
import { DraftNote } from "@/components/content-status-note";
import { apiGet } from "@/lib/api";
import { canPreviewDrafts, visibleServicesExist } from "@/lib/content";
import { siteContent, visibleServiceSlugs } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Sessions",
  description: "Explore 60-minute therapy sessions in Nairobi and online.",
};

export default async function ServicesPage() {
  if (!visibleServicesExist()) notFound();

  let services: PublicService[] = [];
  let unavailable = false;
  try {
    const available = await apiGet<PublicService[]>("/services");
    const visibleSlugs = new Set(visibleServiceSlugs(canPreviewDrafts()));
    services = available.filter((service) => visibleSlugs.has(service.slug));
  } catch {
    unavailable = true;
  }
  if (!unavailable && services.length === 0) notFound();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Sessions</span>
          <h1>Take a look, at your pace.</h1>
          <p>
            60-minute sessions in person or online in{" "}
            {siteContent.identity.location.value}.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className="container">
          {unavailable ? (
            <div className="empty-panel" role="alert">
              <p>Session details are temporarily unavailable. Please try again later or reach out directly.</p>
            </div>
          ) : services.length ? (
            <>
              {services.some((service) => {
                const configured = siteContent.services.find((item) => item.value.slug === service.slug);
                return configured?.status === "DRAFT";
              }) && <DraftNote status="DRAFT" />}
              <div className="services-grid">
                {services.map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    index={index}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}
