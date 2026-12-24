import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteMessage } from "@/components/site-message";
import { getPublicSettings } from "@/lib/settings";
import { isProductionIndexing } from "@/lib/seo";
import { siteContent } from "@sheba/shared";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const allowIndex = settings.termsApproved && isProductionIndexing();
  return {
    title: "Terms of use",
    description: "Terms for using the Shebawells Therapies website and requesting appointments.",
    robots: { index: allowIndex, follow: allowIndex },
  };
}

export default async function TermsPage() {
  const settings = await getPublicSettings();
  const email = siteContent.contact.publicDetails.value.email;
  const approved = settings.termsApproved && settings.termsPolicy !== null;

  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Terms</span>
          <h1>Terms of use</h1>
          <p>
            {approved
              ? "Terms for using the Shebawells Therapies website and requesting sessions."
              : "These terms are currently being finalised prior to full online booking launch."}
          </p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow legal-draft">
          {!approved && (
            <SiteMessage variant="caution">
              <p>
                <strong>Being finalised:</strong> Our complete Terms of Use are not yet
                approved for publication, so online booking is temporarily paused. You can
                still contact the practice directly to ask about sessions.
              </p>
            </SiteMessage>
          )}

          <h2>Who we are</h2>
          <p>
            {siteContent.identity.legalName.value} offers 60-minute individual therapy and
            2-hour couples counselling sessions in person in Nairobi and online across Kenya.
            Contact: <a href={`mailto:${email}`}>{email}</a>.
          </p>

          <h2>Appointment requests and published fees</h2>
          <p>
            Submitting a request through this website does not automatically confirm a
            session. Requests remain pending until the practice replies directly to confirm.
            Current published fees: {siteContent.serviceFeeNotice.value}
          </p>

          {approved && settings.termsPolicy ? (
            <>
              <h2>Payment timing and accepted methods</h2>
              <p>{settings.termsPolicy.paymentTerms}</p>

              <h2>Cancellations, rescheduling, and missed sessions</h2>
              <p>{settings.termsPolicy.cancellationRules}</p>

              <h2>Governing law and dispute resolution</h2>
              <p>{settings.termsPolicy.disputeWording}</p>
            </>
          ) : (
            <>
              <h2>Further terms being finalised</h2>
              <p>
                Final payment timing, accepted payment methods, late-arrival and missed-session
                rules, refund wording, and dispute-resolution terms will be published here once
                approved by the practice. Nothing on this page constitutes an active contract
                before final approval.
              </p>
            </>
          )}

          <h2>Not an emergency service</h2>
          <p>
            {siteContent.careNotice.value} {siteContent.urgentSupport.message}
          </p>

          <div className="button-row" style={{ marginTop: 28, justifyContent: "flex-start" }}>
            <Link className="button button-forest" href="/contact">
              Contact the practice <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link className="button button-outline" href="/privacy">
              Privacy notice
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
