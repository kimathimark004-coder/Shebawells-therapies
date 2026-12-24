import { ArrowUpRight } from "lucide-react";
import { ContactForm } from "@/components/forms";
import { UrgentSupport } from "@/components/urgent-support";
import { FaqSection } from "@/components/faq-section";
import { Reveal } from "@/components/reveal";
import { publicLinks } from "@/lib/content";
import { getPublicSettings } from "@/lib/settings";
import { buildPageMetadata } from "@/lib/seo";
import { DELIVERY_COPY, siteContent, toWhatsappDigits } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Reach Dorcas Marangu at Shebawells Therapies in Nairobi by phone, WhatsApp, email, or a private enquiry.",
  path: "/contact",
});

const CONTACT_FAQ_IDS = new Set(["confidentiality", "request", "emergency"]);

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const params = await searchParams;
  const links = publicLinks();
  const settings = await getPublicSettings();
  const contact = siteContent.contact.publicDetails.value;
  const waDigits = toWhatsappDigits(settings.whatsappNumber);
  const matchedService = siteContent.services.find((s) => s.value.slug === params.service);
  const initialTopic = matchedService ? matchedService.value.name : "";
  const shortFaq = siteContent.faq.filter((item) => CONTACT_FAQ_IDS.has(item.id));

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1>We’re here whenever you’re ready.</h1>
          <p>
            You don’t need everything figured out before reaching out — a simple hello is enough.
          </p>
        </div>
      </section>
      <section className="content-section">
        <Reveal
          className={`container contact-grid ${links.contactForm ? "" : "contact-grid-single"}`}
        >
          <aside className="contact-aside">
            <span className="eyebrow">Reach the practice</span>
            <h2>Start a gentle conversation.</h2>
            <p>
              {DELIVERY_COPY}, in {siteContent.identity.languages.value.join(" and ")}.
            </p>
            <div className="contact-methods">
              <div className="contact-method-item">
                <span className="eyebrow">Location</span>
                <p style={{ margin: "4px 0 0" }}>
                  <strong>{siteContent.identity.location.value}</strong>
                  {settings.practiceAddress ? (
                    <>
                      <br />
                      {settings.practiceAddress}
                    </>
                  ) : (
                    <>
                      <br />
                      <span className="form-hint">
                        The exact location is shared when a session is confirmed.
                      </span>
                    </>
                  )}
                  {settings.practiceMapUrl && (
                    <>
                      <br />
                      <a
                        className="text-link"
                        href={settings.practiceMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on map <ArrowUpRight size={14} aria-hidden="true" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </>
                  )}
                </p>
              </div>
              <div className="contact-method-item">
                <span className="eyebrow">Email</span>
                <a className="text-link" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </div>
              <div className="contact-method-item">
                <span className="eyebrow">Telephone</span>
                <div className="contact-phone-list">
                  {contact.phones.map((phone) => (
                    <a
                      className="text-link"
                      key={phone}
                      href={`tel:${phone.replace(/\s/g, "")}`}
                    >
                      Call the practice
                    </a>
                  ))}
                </div>
              </div>
              {waDigits && (
                <div className="contact-method-item">
                  <span className="eyebrow">WhatsApp</span>
                  <a
                    className="text-link"
                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                      "Hello, I would like to enquire about a therapy session with Shebawells Therapies.",
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Text me on WhatsApp{" "}
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              )}
              <div className="contact-method-item">
                <span className="eyebrow">Video resources</span>
                <a
                  className="text-link"
                  href={contact.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Shebawells Therapies on YouTube <ArrowUpRight size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
            <p className="contact-care-note">{siteContent.careNotice.value}</p>
            <UrgentSupport />
          </aside>
          {links.contactForm && (
            <div className="contact-form-panel contact-form-sticky">
              {settings.responseTimeConfirmed && settings.responseTimeText && (
                <p className="contact-response-note">{settings.responseTimeText}</p>
              )}
              <ContactForm
                privacyDraft={!settings.privacyApproved}
                initialTopic={initialTopic}
                responseTimeText={
                  settings.responseTimeConfirmed ? settings.responseTimeText : null
                }
              />
            </div>
          )}
        </Reveal>
      </section>

      <section className="section section-paper" aria-labelledby="contact-faq-heading">
        <div className="container">
          <Reveal>
            <FaqSection
              items={shortFaq}
              eyebrow="Quick answers"
              heading="Common questions"
              headingId="contact-faq-heading"
              openFirst
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
