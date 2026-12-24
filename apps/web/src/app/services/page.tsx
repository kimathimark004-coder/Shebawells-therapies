import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Smartphone } from "lucide-react";
import { ServiceCard } from "@/components/service-card";
import { FaqSection } from "@/components/faq-section";
import { Reveal } from "@/components/reveal";
import { apiGet, logApiError } from "@/lib/api";
import { canPreviewDrafts, publicLinks, visibleServicesExist } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";
import { buildFaqJsonLd, buildPageMetadata } from "@/lib/seo";
import { DELIVERY_COPY, siteContent, visibleServiceSlugs } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Sessions & Fees",
  description:
    "Individual therapy, couples counselling, and group sessions with Shebawells Therapies. In-person sessions in Nairobi, online sessions available across Kenya.",
  path: "/services",
});

function configuredServices(): PublicService[] {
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
  const settings = await getPublicSettings();

  let apiServices: PublicService[];
  try {
    const available = await apiGet<PublicService[]>("/services");
    const visibleSlugs = new Set(visibleServiceSlugs(canPreviewDrafts()));
    apiServices = available.filter((service) => visibleSlugs.has(service.slug));
  } catch (error) {
    logApiError("[services] Failed to fetch live services", error);
    apiServices = [];
  }

  // Always show all three approved cards (Individual, Couples, Group) with live IDs where bookable.
  const baseServices = configuredServices();
  const apiBySlug = new Map(apiServices.map((s) => [s.slug, s]));
  const services: PublicService[] = baseServices.map((item) => apiBySlug.get(item.slug) ?? item);

  const faqJsonLd = buildFaqJsonLd(siteContent.faq);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Sessions &amp; fees</span>
          <h1>Take a look, at your own pace.</h1>
          <p>
            {DELIVERY_COPY}, in {siteContent.identity.languages.value.join(" or ")}.
          </p>
        </div>
      </section>

      <section className="content-section">
        <div className="container">
          <Reveal>
            <div className="services-grid">
              {services.map((service, index) => (
                <ServiceCard
                  key={service.slug}
                  service={service}
                  index={index}
                  groupDuration={settings.groupDuration}
                />
              ))}
            </div>
            <p className="form-hint" style={{ marginTop: 22 }}>
              Everything you share is held in strict confidence.{" "}
              {siteContent.identity.faithApproach.value}.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Hidden completely until the therapist confirms the real M-Pesa number in Admin Settings. */}
      {settings.paymentConfirmed && settings.mpesaNumber && (
        <section className="section section-paper" aria-labelledby="how-to-pay-heading">
          <div className="container">
            <Reveal>
              <div className="payment-card">
                <div className="payment-card-icon" aria-hidden="true">
                  <Smartphone size={22} />
                </div>
                <div>
                  <span className="eyebrow">How to pay</span>
                  <h2 id="how-to-pay-heading">M-Pesa (Send Money)</h2>
                  <p>
                    Payment is made by <strong>M-Pesa (Send Money)</strong> to{" "}
                    <a
                      className="payment-number"
                      href={`tel:${settings.mpesaNumber.replace(/\s/g, "")}`}
                    >
                      {settings.mpesaNumber}
                    </a>
                    .
                  </p>
                  <p className="form-hint">
                    Please confirm your session time with the practice before sending payment.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <section
        className={`section ${settings.paymentConfirmed && settings.mpesaNumber ? "section-cream" : "section-paper"}`}
        aria-labelledby="faq-heading"
      >
        <div className="container">
          <Reveal>
            <FaqSection items={siteContent.faq} openFirst />
          </Reveal>
        </div>
      </section>

      <section className="section section-cream">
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
