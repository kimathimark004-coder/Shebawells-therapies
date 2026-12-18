import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { DraftNote } from "@/components/content-status-note";
import { isVisible, publicLinks } from "@/lib/content";
import { apiGet } from "@/lib/api";
import { siteContent } from "@sheba/shared";
import type { PublicService } from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };

function configuredService(slug: string) {
  return siteContent.services.find((item) => item.value.slug === slug);
}

async function getService(slug: string): Promise<PublicService | null> {
  return apiGet<PublicService | null>(
    `/services/${encodeURIComponent(slug)}`,
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) return { title: "Sessions" };
  return {
    title: configured.value.name,
    description: configured.value.summary,
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const configured = configuredService(slug);
  if (!configured || !isVisible(configured.status)) notFound();
  const links = publicLinks();

  let service: PublicService | null;
  try {
    service = await getService(slug);
  } catch {
    return (
      <section className="content-section">
        <div className="container content-narrow">
          <div className="empty-panel" role="alert">
            <h1>Session details are temporarily unavailable.</h1>
            <p>Please try again later, or contact the practice directly.</p>
            <div className="hero-actions" style={{ marginTop: 20 }}>
              <Link className="text-link" href="/services">
                <ArrowLeft size={15} aria-hidden="true" /> Back to sessions
              </Link>
              <Link className="text-link" href="/contact">
                Contact the practice <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }
  if (!service) notFound();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <DraftNote status={configured.status} />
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
                <strong>{configured.value.durationMinutes} minutes</strong>
                {configured.value.formats && (
                  <span> · {configured.value.formats.join(" · ")}</span>
                )}
              </div>
              <div className="hero-actions">
                {links.booking && (
                  <Link
                    className="button button-dark"
                    href={`/booking?service=${encodeURIComponent(configured.value.slug)}`}
                  >
                    Request this session <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                )}
                <Link className="text-link" href="/contact">
                  Request a quote <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <p className="service-fee">{siteContent.serviceFeeNotice.value}</p>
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
