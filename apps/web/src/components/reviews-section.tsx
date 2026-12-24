import { Star } from "lucide-react";
import type { PublicReviewsResponse } from "@sheba/shared";
import { SectionHeading } from "@/components/section-heading";
import { Reveal } from "@/components/reveal";

export function ReviewsSection({ reviews }: { reviews: PublicReviewsResponse }) {
  if (!reviews || reviews.count === 0 || reviews.items.length === 0) {
    return null;
  }

  return (
    <section className="section section-paper" aria-labelledby="reviews-heading">
      <div className="container">
        <Reveal>
          <SectionHeading
            eyebrow="Client reflections"
            id="reviews-heading"
            title="Shared in their own words."
          >
            {reviews.averageRating !== null && (
              <p className="reviews-summary">
                Average {reviews.averageRating.toFixed(1)} out of 5 across {reviews.count}{" "}
                {reviews.count === 1 ? "published reflection" : "published reflections"}.
              </p>
            )}
          </SectionHeading>
          <div className="reviews-grid">
            {reviews.items.map((review) => (
              <article className="review-card" key={review.id}>
                <div
                  className="review-stars"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      size={16}
                      aria-hidden="true"
                      fill={value <= review.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>
                <p className="review-content">“{review.content}”</p>
                <p className="review-author">— {review.displayName}</p>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
