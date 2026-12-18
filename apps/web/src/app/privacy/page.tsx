import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftNote } from "@/components/content-status-note";
import { isVisible } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Privacy notice",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  const legal = siteContent.legal.privacy;
  if (!isVisible(legal.status)) notFound();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <DraftNote status={legal.status} />
          <span className="eyebrow">Privacy</span>
          <h1>Privacy notice</h1>
          <p>{legal.notice}</p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow legal-draft">
          <p className="notice-box">
            This draft is for review before publication. It is not final legal
            text.
          </p>
          <h2>Who we are</h2>
          <p>
            Shebawells Therapies, based in Nairobi, Kenya. Privacy requests:
            {" "}<a href={`mailto:${siteContent.contact.publicDetails.value.email}`}>
              {siteContent.contact.publicDetails.value.email}
            </a>.
          </p>
          <h2>Why information is used</h2>
          <p>
            Appointment and enquiry details are used to receive, review and
            respond to requests. The lawful basis for each use is{" "}
            {legal.unknown}.
          </p>
          <h2>Information collected</h2>
          <p>
            An appointment request asks for a name, email, service, preferred
            time, optional phone number and optional short practical note. A
            general enquiry asks for a name, email and message. Please do not
            send detailed health information through a website form.
          </p>
          <h2>Hosting and service providers</h2>
          <p>{legal.unknown}</p>
          <h2>How long information is kept</h2>
          <p>
            Retention periods for appointment records, enquiries, administrator
            audit records and backups are {legal.unknown}.
          </p>
          <h2>Your rights and requests</h2>
          <p>
            Your rights and how to exercise them under the laws that apply are
            {` ${legal.unknown}.`} Please contact us using the email above.
          </p>
          <h2>Cookies and similar storage</h2>
          {isVisible(siteContent.legal.cookieStatement.status) && (
            <p>{siteContent.legal.cookieStatement.value}</p>
          )}
          <p>{legal.unknown}</p>
          <p>
            This draft is being prepared with reference to the Data Protection
            Act, 2019. Counsel should confirm the final wording and any required
            details before publication.
          </p>
        </article>
      </section>
    </>
  );
}
