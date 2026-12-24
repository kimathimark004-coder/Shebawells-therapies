import { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  children,
  centered = false,
  id,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  centered?: boolean;
  id?: string;
}) {
  return (
    <div className={`section-heading ${centered ? "centered" : ""}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={id}>{title}</h2>
      {children && <div className="section-intro">{children}</div>}
    </div>
  );
}
