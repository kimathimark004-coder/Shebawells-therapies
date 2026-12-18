import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-hero">
      <div className="container">
        <span className="eyebrow">Not found</span>
        <h1>This page isn’t here.</h1>
        <p>The page may have moved or is not currently published.</p>
        <div className="hero-actions" style={{ marginTop: 24 }}>
          <Link className="button button-dark" href="/">
            Return home <span aria-hidden="true">↗</span>
          </Link>
          <Link className="text-link" href="/contact">
            Contact the practice <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
