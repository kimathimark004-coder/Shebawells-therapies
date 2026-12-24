import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteMessage } from "@/components/site-message";
import { getPublicSettings } from "@/lib/settings";
import { isProductionIndexing } from "@/lib/seo";
import { siteContent } from "@sheba/shared";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const allowIndex = settings.privacyApproved && isProductionIndexing();
  return {
    title: "Privacy notice",
    description:
      "How Shebawells Therapies collects, uses, and protects your personal information.",
    robots: { index: allowIndex, follow: allowIndex },
  };
}

export default async function PrivacyPage() {
  const settings = await getPublicSettings();
  const email = siteContent.contact.publicDetails.value.email;
  const approved = settings.privacyApproved && settings.privacyPolicy !== null;

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Privacy</span>
          <h1>Privacy notice</h1>
          <p>
            {approved
              ? "How Shebawells Therapies collects, uses, and protects information shared through this website."
              : "This notice is currently being finalised prior to full online booking launch."}
          </p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow legal-draft">
          {!approved && (
            <SiteMessage variant="caution">
              <p>
                <strong>Being finalised:</strong> Our complete Privacy Notice is not yet
                approved for publication, so online booking is temporarily paused. You are
                still welcome to reach out directly by email, WhatsApp, or phone.
              </p>
            </SiteMessage>
          )}

          <h2>Who we are</h2>
          <p>
            {siteContent.identity.legalName.value}, a private therapy practice led by{" "}
            {siteContent.identity.practitioner.value} in {siteContent.identity.location.value}.
            For privacy questions or data requests, email{" "}
            <a href={`mailto:${email}`}>{email}</a>.
          </p>

          <h2>Information collected through this website</h2>
          <p>
            A general enquiry collects your name, email address, and message. When online
            booking is active, an appointment request collects your name, email address,
            chosen session, preferred date and time, optional phone number, and an optional
            short practical note. Please do not send detailed health or clinical information
            through website forms — we discuss that together in private.
          </p>

          <h2>Cookies and similar storage</h2>
          <p>{siteContent.legal.cookieStatement.value}</p>

          {approved && settings.privacyPolicy ? (
            <>
              <h2>Why information is used and lawful basis</h2>
              <p>{settings.privacyPolicy.lawfulBasis}</p>

              <h2>Hosting, database, and service providers</h2>
              <p>{settings.privacyPolicy.providers}</p>

              <h2>How long information is kept</h2>
              <p>{settings.privacyPolicy.retention}</p>

              <h2>Your rights and ODPC status</h2>
              <p>{settings.privacyPolicy.odpcStatus}</p>
            </>
          ) : (
            <>
              <h2>Your privacy rights</h2>
              <p>
                You may contact <a href={`mailto:${email}`}>{email}</a> to ask about,
                correct, or request deletion of information you have shared. Complete
                lawful-basis, service-provider, retention, and regulatory details will be
                published here once approved by the practice.
              </p>
            </>
          )}

          <div className="button-row" style={{ marginTop: 28, justifyContent: "flex-start" }}>
            <Link className="button button-forest" href="/contact">
              Contact the practice <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link className="button button-outline" href="/terms">
              Terms of use
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
