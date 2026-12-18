import type { Metadata } from "next";
import { ContactForm } from "@/components/forms";
import { DraftNote } from "@/components/content-status-note";
import { UrgentSupport } from "@/components/urgent-support";
import { canPreviewDrafts, isVisible, publicLinks } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Shebawells Therapies in Nairobi by phone or email.",
};

export default function ContactPage() {
  const links = publicLinks();
  const contact = siteContent.contact.publicDetails.value;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1>Get in touch.</h1>
          <p>
            Reach {siteContent.identity.name.value} in {siteContent.identity.location.value}.
            There is no pressure to have everything figured out before you write or call.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className={`container contact-grid ${links.contactForm ? "" : "contact-grid-single"}`}>
          <aside className="contact-aside">
            <span className="eyebrow">Contact details</span>
            <h2>Whenever you are ready.</h2>
            <p>
              {siteContent.identity.location.value} ·{" "}
              {siteContent.identity.sessionLengthMinutes.value}-minute sessions (
              {siteContent.identity.sessionFormats.value
                .map((format) => format.toLowerCase())
                .join(" and ")})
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
                <span className="eyebrow">Video</span>
                <a className="text-link" href={contact.youtube} target="_blank" rel="noopener noreferrer">
                  YouTube <span className="sr-only">(opens in a new tab)</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>
            <p className="contact-fee-note">{siteContent.serviceFeeNotice.value}</p>
            <p className="contact-care-note">{siteContent.careNotice.value}</p>
            <UrgentSupport />
          </aside>
          {links.contactForm && (
            <div className="contact-form-panel">
              <DraftNote status={siteContent.contact.enquiryForm.status} />
              {isDraftResponseTimeVisible() && (
                <p className="contact-response-note">{siteContent.contact.responseTime.value}</p>
              )}
              <ContactForm privacyDraft={canPreviewDrafts()} />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function isDraftResponseTimeVisible() {
  return isVisible(siteContent.contact.responseTime.status);
}
