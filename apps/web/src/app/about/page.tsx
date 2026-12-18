import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DraftNote } from "@/components/content-status-note";
import { isVisible, publicLinks } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Our approach",
  description: "Meet Dorcas Marangu and learn about the approach at Shebawells Therapies.",
};

export default function AboutPage() {
  const approach = siteContent.approach;
  const links = publicLinks();
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">The practice</span>
          <h1>Meet {siteContent.identity.practitioner.value}.</h1>
          <p>
            {siteContent.identity.title.value} at {siteContent.identity.name.value}, in{" "}
            {siteContent.identity.location.value}.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className="container about-grid">
          <div className="about-art" aria-hidden="true">
            <div className="about-emblem">
              <Image
                src={siteContent.brandAssets.logoMark.value}
                width={90}
                height={80}
                alt=""
              />
            </div>
          </div>
          <div className="about-text">
            <span className="eyebrow">Registration</span>
            <p className="registration-line">{siteContent.identity.registration.value}</p>
            <h2>An integrative approach.</h2>
            <p>{approach.publicDescription.value}</p>
            <p>
              Sessions are {siteContent.identity.sessionLengthMinutes.value} minutes, offered{" "}
              {siteContent.identity.sessionFormats.value
                .map((format) => format.toLowerCase())
                .join(" and ")}{" "}
              in {siteContent.identity.location.value}.
            </p>
            {isVisible(approach.practitionerWords.status) && (
              <div className="draft-copy">
                <DraftNote status={approach.practitionerWords.status} />
                <p>{approach.practitionerWords.value}</p>
              </div>
            )}
            <div className="hero-actions" style={{ marginTop: 28 }}>
              <Link className="button button-dark" href="/contact">
                Get in touch <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              {links.services && (
                <Link className="text-link" href="/services">
                  Explore sessions <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="section section-paper">
        <div className="container">
          <span className="eyebrow">Areas of support</span>
          <h2 className="section-title">You can bring what is on your mind.</h2>
          <ul className="concern-list">
            {siteContent.concerns.support.value.map((concern) => (
              <li key={concern}>{concern}</li>
            ))}
          </ul>
          <p className="form-hint" style={{ marginTop: 28 }}>
            {siteContent.careNotice.value}
          </p>
        </div>
      </section>
    </>
  );
}
