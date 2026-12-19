import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ServiceCard } from "@/components/service-card";
import { Reveal } from "@/components/reveal";
import { apiGet } from "@/lib/api";
import { canPreviewDrafts, publicLinks, visibleServicesExist } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { siteContent, visibleServiceSlugs } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Therapy & Counselling Sessions in Nairobi",
  description:
    "Explore private individual therapy, couples therapy, and online therapy in Kenya with Dorcas Marangu at Shebawells Therapies in Nairobi.",
  path: "/services",
});

function fallbackServices(): PublicService[] {
  return siteContent.services
    .filter((item) => item.status === "APPROVED")
    .map((item) => ({
      id: item.value.slug,
      name: item.value.name,
      slug: item.value.slug,
      summary: item.value.summary,
      description: item.value.description,
      durationMinutes: item.value.durationMinutes,
    }));
}

export default async function ServicesPage() {
  if (!visibleServicesExist()) notFound();
  const links = publicLinks();
  let services: PublicService[];
  let usedFallback = false;

  try {
    const available = await apiGet<PublicService[]>("/services");
    const visibleSlugs = new Set(visibleServiceSlugs(canPreviewDrafts()));
    services = available.filter((service) => visibleSlugs.has(service.slug));
    if (services.length === 0) {
      services = fallbackServices();
      usedFallback = true;
    }
  } catch {
    services = fallbackServices();
    usedFallback = true;
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Sessions &amp; fees</span>
          <h1>Take a look, at your own pace.</h1>
          <p>
            Confidential counselling and therapy in {siteContent.identity.location.value},
            in person or online across Kenya, in {siteContent.identity.languages.value.join(" or ")}.
          </p>
          <p>{siteContent.serviceFeeNotice.value}</p>
        </div>
      </section>
      <section className="content-section">
        <div className="container">
          <Reveal>
            <div className="services-grid">
              {services.map((service, index) => (
                <ServiceCard key={service.id} service={service} index={index} />
              ))}
            </div>
            {usedFallback && (
              <p className="form-hint" style={{ marginTop: 22 }}>
                Showing published session details. Live booking availability connects once the practice server is running.
              </p>
            )}
            <p className="form-hint" style={{ marginTop: 18 }}>
              Everything you share is held in strict confidence. {siteContent.identity.faithApproach.value}.
            </p>
          </Reveal>
        </div>
      </section>
      <section className="section section-paper">
        <div className="container">
          <Reveal className="cta-band cta-band-forest">
            <div>
              <span className="eyebrow">{siteContent.identity.tagline.value}</span>
              <h2>Ready to talk through which session fits?</h2>
            </div>
            <div className="cta-actions">
              {links.booking && (
                <Link className="button button-gold" href="/booking">
                  Request a session <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
              <Link className="button cta-secondary" href="/contact">
                Contact us <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
