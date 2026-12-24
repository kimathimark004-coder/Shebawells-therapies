import type { FaqEntry } from "@sheba/shared";

export function FaqSection({
  items,
  eyebrow = "Common questions",
  heading = "Frequently asked questions",
  headingId = "faq-heading",
  openFirst = true,
}: {
  items: ReadonlyArray<FaqEntry>;
  eyebrow?: string;
  heading?: string;
  headingId?: string;
  openFirst?: boolean;
}) {
  return (
    <div className="faq-block">
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={headingId} className="section-title">
        {heading}
      </h2>
      <div className="faq-grid">
        {items.map((item, index) => (
          <details
            className="faq-item"
            key={item.id}
            open={openFirst && index === 0 ? true : undefined}
          >
            <summary>{item.question}</summary>
            <div className="faq-answer">
              <p>{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
