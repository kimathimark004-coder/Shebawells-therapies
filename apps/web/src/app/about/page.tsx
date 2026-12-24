import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SafeImage } from "@/components/safe-image";
import { UrgentSupport } from "@/components/urgent-support";
import { publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { siteContent } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "About",
  description:
    "Meet Dorcas Marangu at Shebawells Therapies — Counseling Psychologist and Marriage & Family Therapist with 9 years of experience in Nairobi and online across Kenya.",
  path: "/about",
});

export default function AboutPage() {
  const approach = siteContent.approach;
  const links = publicLinks();
  const verification = siteContent.identity.verification.value;
  const approvedServices = siteContent.services.filter(
    (s) => s.status === "APPROVED" && s.value.feeLabel,
  );

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">The practice</span>
          <h1>Meet {siteContent.identity.practitioner.value}.</h1>
          <p>
            {siteContent.identity.title.value} · {siteContent.identity.experienceYears.value} years’
            experience in {siteContent.identity.location.value}.
          </p>
        </div>
      </section>

      <section className="content-section">
        <div className="container about-grid">
          <div className="about-portrait-wrap">
            <div className="about-circle-stage">
              <div className="about-circle-ring" aria-hidden="true" />
              <div className="about-circle-frame">
                <SafeImage
                  className="about-circle-img"
                  src={siteContent.brandAssets.portrait.value}
                  alt="Portrait of Dorcas Marangu, Counseling Psychologist and Marriage & Family Therapist at Shebawells Therapies"
                  fallbackLabel="Dorcas Marangu"
                  fallbackMonogram="DM"
                  width={1200}
                  height={989}
                  sizes="(max-width: 680px) 78vw, 340px"
                  priority
                />
              </div>
            </div>
            <div className="about-quick-facts">
              <p>
                <strong>Languages:</strong> {siteContent.identity.languages.value.join(", ")}
              </p>
              <p>
                <strong>Formats:</strong> {siteContent.identity.sessionFormats.value.join(" & ")}
              </p>
              <p>
                <strong>Sessions:</strong>{" "}
                {approvedServices
                  .map((s) => `${s.value.name} (${s.value.feeLabel?.replace(/KSH/i, "KSh")})`)
                  .join(" · ")}
              </p>
              <p>
                <strong>Faith option:</strong> {siteContent.identity.faithApproach.value}
              </p>
              <a
                className="trust-link"
                href={verification.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ShieldCheck size={15} aria-hidden="true" />
                {verification.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>

          <Reveal className="about-text">
            <h2>Background &amp; experience.</h2>
            <p>{approach.practitionerWords.value}</p>
            <h2>An integrative, practical approach.</h2>
            <p>{approach.publicDescription.value}</p>
            <p>
              <strong>Who Dorcas works with:</strong> {approach.whoWeSupport.value}
            </p>
            <p>
              Sessions are offered{" "}
              {siteContent.identity.sessionFormats.value
                .map((format) => format.toLowerCase())
                .join(" and ")}{" "}
              in {siteContent.identity.location.value} and across Kenya, in{" "}
              {siteContent.identity.languages.value.join(" or ")}.{" "}
              {siteContent.identity.faithApproach.value}.
            </p>
            <div className="hero-actions" style={{ marginTop: 28 }}>
              <Link className="button button-forest" href="/contact">
                Get in touch <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              {links.services && (
                <Link className="text-link" href="/services">
                  Explore sessions <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-paper">
        <div className="container">
          <Reveal>
            <span className="eyebrow">Areas of support</span>
            <h2 className="section-title">You can bring what is on your mind.</h2>
            <ul className="concern-pills" aria-label="Areas of support">
              {siteContent.concerns.support.value.map((concern) => (
                <li key={concern}>{concern}</li>
              ))}
            </ul>
            <div style={{ marginTop: 32 }}>
              <p className="form-hint" style={{ marginBottom: 16 }}>
                {siteContent.careNotice.value}
              </p>
              <UrgentSupport />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
