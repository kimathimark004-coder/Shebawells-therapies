import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicService } from "@sheba/shared";
import { siteContent } from "@sheba/shared";
import { DraftNote } from "@/components/content-status-note";

export function ServiceCard({ service, index = 0 }: { service: PublicService; index?: number }) {
  const content = siteContent.services.find((item) => item.value.slug === service.slug);
  if (!content) return null;
  return (
    <article className={`service-card tone-${index % 3}`}>
      <div className="service-card-top">
        <span className="service-index">0{index + 1}</span>
        <ArrowUpRight size={19} aria-hidden="true" />
      </div>
      <DraftNote status={content.status} />
      <h3>
        <Link href={`/services/${service.slug}`}>{service.name}</Link>
      </h3>
      <p>{content.value.summary}</p>
      <div className="service-meta">
        <span>{content.value.durationMinutes} minutes</span>
        {content.value.formats && <span>{content.value.formats.join(" · ")}</span>}
      </div>
      <p className="service-fee">{siteContent.serviceFeeNotice.value}</p>
      <div className="service-card-actions">
        <Link className="text-link" href={`/services/${service.slug}`}>
          Session details <span aria-hidden="true">↗</span>
        </Link>
        <Link className="text-link" href="/contact">
          Request a quote <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
