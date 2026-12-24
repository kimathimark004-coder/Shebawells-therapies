import Image from "next/image";
import Link from "next/link";
import { siteContent } from "@sheba/shared";

type VisibleLinks = {
  services: boolean;
  journal: boolean;
  booking: boolean;
  privacy: boolean;
  terms: boolean;
};

type BuilderCredit = {
  name: string | null;
  tagline: string | null;
  url: string | null;
};

export function Footer({
  displayName,
  links,
  builder,
}: {
  displayName: string;
  links: VisibleLinks;
  builder?: BuilderCredit;
}) {
  const { phones, email, youtube } = siteContent.contact.publicDetails.value;
  const hasInfoLinks = links.privacy || links.terms;
  const showBuilder = Boolean(builder?.name?.trim());

  return (
    <footer className="site-footer">
      <div className={`container footer-main ${hasInfoLinks ? "" : "footer-main-compact"}`}>
        <div>
          <Link className="wordmark footer-mark" href="/">
            <span className="wordmark-badge" aria-hidden="true">
              <Image
                className="wordmark-symbol"
                src={siteContent.brandAssets.logoMark.value}
                width={45}
                height={40}
                alt=""
              />
            </span>
            <span>{displayName}</span>
          </Link>
          <p className="footer-note">{siteContent.identity.delivery.value}.</p>
        </div>
        <div>
          <p className="footer-label">Explore</p>
          <Link href="/about">Our approach</Link>
          {links.services && <Link href="/services">Sessions &amp; fees</Link>}
          {links.journal && <Link href="/journal">Journal</Link>}
        </div>
        <div>
          <p className="footer-label">Get in touch</p>
          <Link href="/contact">Contact</Link>
          {links.booking && <Link href="/booking">Request a session</Link>}
          <a href={`mailto:${email}`}>{email}</a>
          {phones.map((phone) => (
            <a key={phone} href={`tel:${phone.replace(/\s/g, "")}`}>
              Call us
            </a>
          ))}
          <a href={youtube} target="_blank" rel="noopener noreferrer">
            YouTube <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
        {hasInfoLinks && (
          <div>
            <p className="footer-label">Information</p>
            {links.privacy && <Link href="/privacy">Privacy notice</Link>}
            {links.terms && <Link href="/terms">Terms</Link>}
          </div>
        )}
      </div>
      <div className="container footer-bottom">
        <div className="footer-bottom-left">
          <span>
            © {new Date().getFullYear()} {displayName}
          </span>
          {showBuilder && builder && (
            <span className="footer-credit">
              Website designed &amp; built by{" "}
              {builder.url ? (
                <a
                  href={builder.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {builder.name}
                </a>
              ) : (
                <strong>{builder.name}</strong>
              )}
              {builder.tagline ? ` · ${builder.tagline}` : ""}
            </span>
          )}
        </div>
        <span>
          In immediate danger? Call <a href="tel:999">999</a> or <a href="tel:112">112</a> ·{" "}
          {siteContent.identity.location.value}
        </span>
      </div>
    </footer>
  );
}
