import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { isVisible, publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { siteContent } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };

function configuredService(slug: string) {
  return siteContent.services.find((item) => item.value.slug === slug);
}

async function getService(slug: string): Promise<PublicService | null> {
  try {
    return await apiGet<PublicService | null>(
      `/services/${encodeURIComponent(slug)}`,
    );
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) return { title: "Sessions" };
  return buildPageMetadata({
    title: `${configured.value.name} in Nairobi`,
    description: configured.value.summary,
    path: `/services/${configured.value.slug}`,
  });
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) notFound();
  const links = publicLinks();
  const service = await getService(slug);
  const usingFallback = !service;

  return (
    <>
      <section className="page-hero">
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
            <div className="service-detail-footer">
              <div className="detail-meta">
                <strong>
                  {configured.value.durationMinutes === 120
                    ? "2 hours"
                    : `${configured.value.durationMinutes} minutes`}
                </strong>
                {configured.value.formats && (
                  <span> · {configured.value.formats.join(" · ")}</span>
                )}
              </div>
              <div className="hero-actions">
                {links.booking && (
                  <Link
                    className="button button-forest"
                    href={`/booking?service=${encodeURIComponent(configured.value.slug)}`}
                  >
                    Request this session <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                )}
                <Link className="text-link" href="/contact">
                  Ask a question <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <p className="service-fee">
              {configured.value.feeLabel ?? "Contact us for upcoming group dates & fee details."}
            </p>
            {usingFallback && (
              <p className="form-hint" style={{ marginTop: 14 }}>
                Live booking slots require the practice API server to be running. You are welcome to reach out by phone or email anytime.
              </p>
            )}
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
