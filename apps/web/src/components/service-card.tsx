import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicService } from "@sheba/shared";
import { DELIVERY_COPY, siteContent } from "@sheba/shared";

export function ServiceCard({
  service,
  index = 0,
  groupDuration,
}: {
  service: PublicService;
  index?: number;
  groupDuration?: string | null;
}) {
  const content = siteContent.services.find((item) => item.value.slug === service.slug);
  if (!content) return null;

  const isGroup = service.slug === "group-sessions";
  const durationDisplay = isGroup
    ? groupDuration?.trim() || "Duration to be confirmed"
    : content.value.durationLabel;
  const feeDisplay = content.value.feeLabel ?? "Contact us for dates and fees";

  return (
    <article className={`service-card tone-${index % 3}`}>
      <div className="service-card-top">
        <span className="service-index">0{index + 1}</span>
        <span className="service-card-type">
          {content.value.bookableOnline ? "Online booking" : "By enquiry"}
        </span>
      </div>
      <h3>
        <Link href={`/services/${service.slug}`}>{service.name}</Link>
      </h3>
      <p className="service-card-summary">{content.value.summary}</p>
      <dl className="service-rows">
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
          <dd>{feeDisplay}</dd>
        </div>
      </dl>
      <div className="service-card-actions">
        {content.value.bookableOnline ? (
          <Link
            className="button button-forest"
            href={`/booking?service=${encodeURIComponent(service.slug)}`}
          >
            Request a session <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <Link
            className="button button-forest"
            href={`/contact?service=${encodeURIComponent(service.slug)}`}
          >
            Enquire <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}
        <div className="service-card-links">
          <Link className="text-link" href={`/services/${service.slug}`}>
            Session details <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <Link
            className="text-link"
            href={`/contact?service=${encodeURIComponent(service.slug)}`}
          >
            Ask a question <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
