import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Globe,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { SafeImage } from "@/components/safe-image";
import { UrgentSupport } from "@/components/urgent-support";
import { ReviewsSection } from "@/components/reviews-section";
import { Reveal } from "@/components/reveal";
import { getPublicReviews } from "@/lib/settings";
import { isVisible, publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { siteContent } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Shebawells Therapies | Counselling & Therapy in Nairobi",
  description:
    "Empathetic counselling and therapy in Nairobi with Dorcas Marangu, Counseling Psychologist and Marriage & Family Therapist. Individual and couples counselling, trauma, grief, adolescent counselling, and online therapy Kenya.",
  path: "/",
});

export default async function HomePage() {
  const links = publicLinks();
  const approved = siteContent.home.approvedIntroduction.value;
  const verification = siteContent.identity.verification.value;
  const pricedServices = siteContent.services.filter(
    (item) => item.status === "APPROVED" && item.value.feeLabel,
  );
  const groupService = siteContent.services.find(
    (item) => item.status === "APPROVED" && !item.value.feeLabel,
  );

  const reviews = await getPublicReviews();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy hero-stagger">
            <span className="eyebrow">In-person sessions in Nairobi · Online across Kenya</span>
            <h1>{approved.heading}</h1>
            <p>
              Warm, confidential counselling and therapy in Nairobi with{" "}
              <strong>{siteContent.identity.practitioner.value}</strong>,{" "}
              {siteContent.identity.title.value}. Support for anxiety, depression,
              relationships, trauma and grief counselling — in{" "}
              {siteContent.identity.languages.value.join(" and ")}.
            </p>
            <ul className="trust-badges" aria-label="Practice highlights">
              <li>
                <a
                  className="trust-badge trust-badge-link"
                  href={verification.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  {verification.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              <li className="trust-badge">
                <Clock size={14} aria-hidden="true" />
                {siteContent.identity.experienceYears.value} years’ experience
              </li>
              <li className="trust-badge">
                <Globe size={14} aria-hidden="true" />
                {siteContent.identity.languages.value.join(" & ")}
              </li>
              <li className="trust-badge">
                <Lock size={14} aria-hidden="true" />
                Confidential
              </li>
              <li className="trust-badge">
                <MapPin size={14} aria-hidden="true" />
                In person &amp; online
              </li>
            </ul>
            <div className="hero-actions">
              {links.booking ? (
                <Link className="button button-forest" href="/booking">
                  Request a session <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <Link className="button button-forest" href="/contact">
                  Get in touch <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              )}
              <Link className="text-link" href="/about">
                Meet Dorcas <ArrowDownRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="hero-portrait-stage">
            <div className="hero-ring-backdrop" aria-hidden="true" />
            <div className="hero-gold-ring" aria-hidden="true" />
            <div className="hero-portrait-circle">
              <SafeImage
                className="hero-portrait-img"
                src={siteContent.brandAssets.portrait.value}
                alt="Portrait of Dorcas Marangu, Counseling Psychologist and Marriage & Family Therapist"
                fallbackLabel="Dorcas Marangu"
                fallbackMonogram="DM"
                width={1200}
                height={989}
                sizes="(max-width: 680px) 78vw, (max-width: 900px) 46vw, 420px"
                priority
              />
            </div>
            <div className="hero-portrait-caption">
              <strong>{siteContent.identity.practitioner.value}</strong>
              <span>{siteContent.identity.title.value}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-paper">
        <div className="container">
          <Reveal className="intro-grid intro-grid-portrait">
            <div className="intro-room-wrap">
              <SafeImage
                className="intro-room-photo"
                src={siteContent.brandAssets.photography.value}
                alt="A calm, welcoming therapy room at Shebawells Therapies in Nairobi"
                fallbackLabel="Shebawells Therapies"
                fallbackMonogram="SW"
                width={1024}
                height={1536}
                sizes="(max-width: 680px) 100vw, 400px"
                loading="lazy"
              />
            </div>
            <div className="intro-body">
              <SectionHeading eyebrow="Meet your therapist" title="A steady place to begin.">
                <p>
                  {siteContent.identity.experienceYears.value} years supporting individuals,
                  couples, families, and young adults.
                </p>
              </SectionHeading>
              <p>{siteContent.approach.practitionerWords.value}</p>
              <p>{siteContent.approach.publicDescription.value}</p>
              <p className="intro-detail-line">
                {siteContent.identity.faithApproach.value} ·{" "}
                {siteContent.identity.languages.value.join(" & ")} ·{" "}
                {siteContent.identity.location.value}
              </p>
              <Link className="text-link" href="/about">
                Read more about our approach <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <Reveal>
            <SectionHeading eyebrow="Sessions & fees" title="Clear, unhurried support.">
              <p>{siteContent.serviceFeeNotice.value}</p>
            </SectionHeading>
          </Reveal>
          <Reveal delayMs={80}>
            <div className="price-cards-grid">
              {pricedServices.map((service, index) => {
                const isFeatured = index === 1;
                const durationLabel =
                  service.value.durationMinutes === 120
                    ? "2 hours"
                    : `${service.value.durationMinutes} minutes`;
                const feeText = service.value.feeLabel ?? "";
                const amountMatch = feeText.match(/KSH\s*[\d,]+/i);
                const amountDisplay = amountMatch
                  ? amountMatch[0].replace(/KSH/i, "KSh")
                  : feeText;
                const perDisplay =
                  feeText.replace(/KSH\s*[\d,]+/i, "").trim() || "per session";
                return (
                  <article
                    className={`price-card ${isFeatured ? "price-card-forest" : "price-card-cream"}`}
                    key={service.value.slug}
                  >
                    <div className="price-card-head">
                      <span className="eyebrow">
                        {durationLabel} · {service.value.formats?.join(" & ")}
                      </span>
                      <span className="price-index" aria-hidden="true">0{index + 1}</span>
                    </div>
                    <h3>
                      <Link href={`/services/${service.value.slug}`}>{service.value.name}</Link>
                    </h3>
                    <p className="price-card-copy">{service.value.summary}</p>
                    <div className="price-value-block">
                      <span className="price-amount">{amountDisplay}</span>
                      <span className="price-per">{perDisplay}</span>
                    </div>
                    <div className="price-card-actions">
                      {links.booking && (
                        <Link
                          className={isFeatured ? "button button-gold" : "button button-forest"}
                          href={`/booking?service=${encodeURIComponent(service.value.slug)}`}
                        >
                          Request this session <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                      )}
                      <Link className="text-link" href={`/services/${service.value.slug}`}>
                        Session details <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </Reveal>
          {groupService && (
            <Reveal delayMs={120}>
              <div className="group-sessions-note">
                <div>
                  <span className="eyebrow">Community support</span>
                  <h3>{groupService.value.name}</h3>
                  <p>{groupService.value.description}</p>
                  <p className="group-fee-line">Contact us for dates and fees</p>
                </div>
                <div className="group-sessions-actions">
                  <Link className="text-link" href={`/services/${groupService.value.slug}`}>
                    Session details <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                  <Link className="button button-outline" href="/contact">
                    Enquire about groups <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
          {links.services && (
            <div className="section-link">
              <Link className="text-link" href="/services">
                Explore all sessions &amp; FAQ <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section section-paper">
        <div className="container">
          <Reveal>
            <SectionHeading eyebrow="Areas of support" title="You can bring what is on your mind.">
              <p>{siteContent.approach.whoWeSupport.value}</p>
            </SectionHeading>
            <ul className="concern-pills" aria-label="Areas of support">
              {siteContent.concerns.support.value.map((concern) => (
                <li key={concern}>{concern}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {isVisible(siteContent.whatToExpect.status) && (
        <section className="section section-cream">
          <div className="container">
            <Reveal>
              <SectionHeading eyebrow="What to expect" title="A first step, at your pace.">
                <p>There is room to ask questions and take things slowly.</p>
              </SectionHeading>
              <div className="process-grid">
                {siteContent.whatToExpect.value.map((step, index) => (
                  <article className="process-step" key={step}>
                    <span className="process-num">0{index + 1}</span>
                    <p>{step}</p>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* Renders ONLY when real, approved reviews exist — completely hidden otherwise. */}
      <ReviewsSection reviews={reviews} />

      <section className="section section-paper">
        <div className="container">
          <Reveal className="care-panel">
            <div className="care-notice-card">
              <span className="eyebrow">A note about care</span>
              <p>{siteContent.careNotice.value}</p>
            </div>
            <UrgentSupport />
          </Reveal>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <Reveal className="cta-band cta-band-forest">
            <div>
              <span className="eyebrow">{siteContent.identity.tagline.value}</span>
              <h2>Book a session when you feel ready.</h2>
              <p className="cta-sub">
                Start with a quiet conversation — in-person sessions in Nairobi, online sessions available across Kenya.
              </p>
            </div>
            <div className="cta-actions">
              {links.booking && (
                <Link className="button button-gold" href="/booking">
                  Request a session <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
              <Link className="button cta-secondary" href="/contact">
                Contact the practice <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
