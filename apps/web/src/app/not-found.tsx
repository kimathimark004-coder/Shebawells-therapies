import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-hero">
      <div className="container">
        <span className="eyebrow">Page not found</span>
        <h1>We couldn’t find that page.</h1>
        <p>
          It may have moved or isn’t published right now. You’re welcome back on the home
          page, or reach out directly if you were looking for something specific.
        </p>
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
