import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftNote } from "@/components/content-status-note";
import { isVisible } from "@/lib/content";
import { siteContent } from "@sheba/shared";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How Shebawells Therapies collects, uses, and protects your personal information.",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  const legal = siteContent.legal.privacy;
  if (!isVisible(legal.status)) notFound();
  const email = siteContent.contact.publicDetails.value.email;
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
            Draft for review by Dorcas Marangu and legal counsel before final publication.
          </p>
          <h2>Who we are</h2>
          <p>
            {siteContent.identity.legalName.value}, a private therapy practice led by{" "}
            {siteContent.identity.practitioner.value} in {siteContent.identity.location.value}.
            For privacy questions or data requests, email{" "}
            <a href={`mailto:${email}`}>{email}</a>.
          </p>
          <h2>Information collected through this website</h2>
          <p>
            An appointment request collects your name, email address, chosen service,
            preferred date and time, optional phone number, and an optional short practical
            note. A general enquiry collects your name, email address, and message. Please
            do not send detailed health or clinical information through website forms — we
            discuss that together in private.
          </p>
          <h2>Why information is used</h2>
          <p>
            Your details are used solely to receive, review, respond to, and manage
            appointment requests or enquiries. They are never sold or shared for marketing.
            Confirm final lawful basis wording under the Data Protection Act, 2019:{" "}
            {legal.unknown}.
          </p>
          <h2>Hosting, email, and service providers</h2>
          <p>
            List the live website host, database provider, and email service used to receive
            messages: {legal.unknown}.
          </p>
          <h2>How long information is kept</h2>
          <p>
            Retention periods for appointment records, general enquiries, administrator
            audit records, and backups: {legal.unknown}.
          </p>
          <h2>Cookies and similar storage</h2>
          <p>{siteContent.legal.cookieStatement.value}</p>
          <h2>Your rights and ODPC registration</h2>
          <p>
            Under Kenya’s Data Protection Act, 2019, you may request access to, correction
            of, or deletion of your personal data by emailing{" "}
            <a href={`mailto:${email}`}>{email}</a>. Confirm ODPC registration status and
            any applicable exemptions: {legal.unknown}.
          </p>
        </article>
      </section>
    </>
  );
}
