import type { Metadata } from "next";
import { ReviewForm } from "@/components/review-form";

export const metadata: Metadata = {
  title: "Share a reflection",
  description: "Submit a private, optional reflection following a completed Shebawells Therapies session.",
  robots: { index: false, follow: false },
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <>
      <section className="page-hero">
        <div className="container content-narrow">
          <span className="eyebrow">Optional reflection</span>
          <h1>Share your experience.</h1>
          <p>
            Nothing is published automatically — your therapist reviews every reflection privately first.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className="container content-narrow">
          <ReviewForm token={token} />
        </div>
      </section>
    </>
  );
}
