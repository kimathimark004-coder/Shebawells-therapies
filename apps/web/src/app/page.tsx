import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { DraftNote } from "@/components/content-status-note";
import { UrgentSupport } from "@/components/urgent-support";
import { canPreviewDrafts, isVisible, publicLinks, visibleServicesExist } from "@/lib/content";
import { apiGet } from "@/lib/api";
import { siteContent, visibleServiceSlugs } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

export default async function HomePage() {
  const preview = canPreviewDrafts();
  const links = publicLinks();
  const showWelcomeDraft = isVisible(siteContent.home.welcome.status);
  const approved = siteContent.home.approvedIntroduction.value;
  const welcome = siteContent.home.welcome.value;
  const servicesAllowed = visibleServicesExist();
  let services: PublicService[] = [];
  let servicesUnavailable = false;
  if (servicesAllowed) {
    try {
      const available = await apiGet<PublicService[]>("/services");
      const visibleSlugs = new Set(visibleServiceSlugs(preview));
      services = available.filter((service) => visibleSlugs.has(service.slug));
    } catch {
      servicesUnavailable = true;
    }
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            {showWelcomeDraft ? (
              <>
                <DraftNote status={siteContent.home.welcome.status} />
                <span className="eyebrow">{approved.eyebrow}</span>
                <h1>{welcome.heading}</h1>
                <p>{welcome.description}</p>
              </>
            ) : (
              <>
                <span className="eyebrow">{approved.eyebrow}</span>
                <h1>{approved.heading}</h1>
                <p>{approved.description}</p>
              </>
            )}
            <div className="hero-actions">
              <Link className="button button-dark" href="/contact">
                Get in touch <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              {servicesAllowed ? (
                <Link className="text-link" href="/services">
                  Explore sessions <ArrowDownRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <Link className="text-link" href="/about">
                  Our approach <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-shape hero-shape-outer" />
            <div className="hero-shape hero-shape-inner" />
            <div className="hero-emblem">
              <Image
                src={siteContent.brandAssets.logoMark.value}
                width={108}
                height={96}
                alt=""
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section section-paper">
        <div className="container intro-grid">
          <SectionHeading eyebrow="The practice" title="Care with clarity.">
            <p>
              {siteContent.identity.practitioner.value},{" "}
              {siteContent.identity.title.value}
            </p>
          </SectionHeading>
          <div className="intro-body">
            <p>{siteContent.approach.publicDescription.value}</p>
            <p>
              {siteContent.identity.sessionLengthMinutes.value}-minute sessions
              are available{" "}
              {siteContent.identity.sessionFormats.value
                .map((format) => format.toLowerCase())
                .join(" and ")}{" "}
              in {siteContent.identity.location.value}.
            </p>
            <Link className="text-link" href="/about">
              Meet the practice <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {servicesAllowed && (services.length > 0 || servicesUnavailable) && (
        <section className="section">
          <div className="container">
            <SectionHeading eyebrow="Sessions" title="Ways to begin." />
            {servicesUnavailable ? (
              <div className="empty-panel" role="alert">
                <p>Session details are temporarily unavailable. Please try again later or reach out directly.</p>
              </div>
            ) : (
              <div className="services-grid">
                {services.slice(0, 3).map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    index={index}
                  />
                ))}
              </div>
            )}
            <div className="section-link">
              <Link className="text-link" href="/services">
                View all sessions <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {!servicesAllowed && (
        <section className="section">
          <div className="container">
            <SectionHeading eyebrow="Areas of support" title="You can bring what is on your mind.">
              <p>{siteContent.serviceFeeNotice.value}</p>
            </SectionHeading>
            <ul className="concern-list">
              {siteContent.concerns.support.value.map((concern) => (
                <li key={concern}>{concern}</li>
              ))}
            </ul>
            <div className="section-link">
              <Link className="text-link" href="/contact">
                Enquire about fees and availability <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {isVisible(siteContent.whatToExpect.status) && (
        <section className="section section-sage">
          <div className="container">
            <DraftNote status={siteContent.whatToExpect.status} />
            <SectionHeading eyebrow="What to expect" title="A first step, at your pace.">
              <p>There is room to ask questions and take things slowly.</p>
            </SectionHeading>
            <div className="process-grid">
              {siteContent.whatToExpect.value.map((step, index) => (
                <article className="process-step" key={step}>
                  <span>0{index + 1}</span>
                  <p>{step}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section section-paper">
        <div className="container">
          <div className="care-panel">
            <div className="care-notice-card">
              <span className="eyebrow">A note about care</span>
              <p>{siteContent.careNotice.value}</p>
            </div>
            <UrgentSupport />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="eyebrow">When you’re ready</span>
              <h2>Start with a simple conversation.</h2>
            </div>
            <div className="cta-actions">
              {links.booking && (
                <Link className="button" href="/booking">
                  Request a session <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
              <Link className={links.booking ? "button cta-secondary" : "button"} href="/contact">
                Contact the practice <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
