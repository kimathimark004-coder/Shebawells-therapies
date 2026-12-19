import { ContactForm } from "@/components/forms";
import { UrgentSupport } from "@/components/urgent-support";
import { Reveal } from "@/components/reveal";
import { canPreviewDrafts, isVisible, publicLinks } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { siteContent } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Contact Shebawells Therapies in Nairobi",
  description:
    "Reach Dorcas Marangu at Shebawells Therapies in Nairobi by phone, email, or a private enquiry. Confidential individual and couples counselling.",
  path: "/contact",
});

export default function ContactPage() {
  const links = publicLinks();
  const contact = siteContent.contact.publicDetails.value;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1>We’re here whenever you’re ready.</h1>
          <p>
            Reaching out can feel like the hardest step. You don’t need the right words
            or everything figured out before you write or call — a simple hello is enough.
          </p>
        </div>
      </section>
      <section className="content-section">
        <Reveal className={`container contact-grid ${links.contactForm ? "" : "contact-grid-single"}`}>
          <aside className="contact-aside">
            <span className="eyebrow">Reach the practice</span>
            <h2>Start a gentle conversation.</h2>
            <p>
              {siteContent.identity.location.value} · Individual (60 min) &amp; Couples (2 hr)
              sessions, in person or online, in {siteContent.identity.languages.value.join(" and ")}.
            </p>
            <div className="contact-methods">
              <div className="contact-method-item">
                <span className="eyebrow">Email</span>
                <a className="text-link" href={`mailto:${contact.email}`}>{contact.email}</a>
              </div>
              <div className="contact-method-item">
                <span className="eyebrow">Telephone</span>
                <div className="contact-phone-list">
                  {contact.phones.map((phone) => (
                    <a className="text-link" key={phone} href={`tel:${phone.replace(/\s/g, "")}`}>
                      {phone}
                    </a>
                  ))}
                </div>
              </div>
              <div className="contact-method-item">
                <span className="eyebrow">Video resources</span>
                <a className="text-link" href={contact.youtube} target="_blank" rel="noopener noreferrer">
                  Shebawells on YouTube <span className="sr-only">(opens in a new tab)</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <p className="contact-fee-note">{siteContent.serviceFeeNotice.value}</p>
            <p className="contact-care-note">
              Your message is kept strictly confidential. {siteContent.careNotice.value}
            </p>
            <UrgentSupport />
          </aside>
          {links.contactForm && (
            <div className="contact-form-panel">
              {isVisible(siteContent.contact.responseTime.status) && (
                <p className="contact-response-note">{siteContent.contact.responseTime.value}</p>
              )}
              <ContactForm privacyDraft={canPreviewDrafts()} />
            </div>
          )}
        </Reveal>
      </section>
    </>
  );
}
