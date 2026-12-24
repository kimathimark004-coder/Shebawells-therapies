import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { isVisible, publicLinks } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";
import { buildPageMetadata } from "@/lib/seo";
import { DELIVERY_COPY, siteContent } from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };

function configuredService(slug: string) {
  return siteContent.services.find((item) => item.value.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) return { title: "Sessions & Fees" };
  return buildPageMetadata({
    title: configured.value.name,
    description: `${configured.value.summary} ${DELIVERY_COPY}.`,
    path: `/services/${configured.value.slug}`,
  });
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) notFound();
  const links = publicLinks();
  const settings = await getPublicSettings();
  const isGroup = configured.value.slug === "group-sessions";
  const durationDisplay = isGroup
    ? settings.groupDuration?.trim() || "Duration to be confirmed"
    : configured.value.durationLabel;

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Session</span>
          <h1>{configured.value.name}</h1>
          <p>{configured.value.summary}</p>
        </div>
      </section>
      <section className="content-section">
        <div className="container content-narrow">
          <article className="service-detail">
            <h2>About this session</h2>
            <p>{configured.value.description}</p>
            <dl className="service-rows service-rows-detail">
              <div className="service-row">
                <dt>Duration</dt>
                <dd>{durationDisplay}</dd>
              </div>
              <div className="service-row">
                <dt>Delivery</dt>
                <dd>{DELIVERY_COPY}</dd>
              </div>
              <div className="service-row service-row-fee">
                <dt>Fee</dt>
                <dd>{configured.value.feeLabel ?? "Contact us for dates and fees"}</dd>
              </div>
            </dl>
            <div className="service-detail-footer">
              <div className="hero-actions">
                {configured.value.bookableOnline && links.booking && (
                  <Link
                    className="button button-forest"
                    href={`/booking?service=${encodeURIComponent(configured.value.slug)}`}
                  >
                    Request this session <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                )}
                <Link
                  className={configured.value.bookableOnline ? "text-link" : "button button-forest"}
                  href={`/contact?service=${encodeURIComponent(configured.value.slug)}`}
                >
                  Ask a question <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
          <div style={{ marginTop: 28 }}>
            <Link className="text-link" href="/services">
              <ArrowLeft size={15} aria-hidden="true" /> Back to all sessions
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
