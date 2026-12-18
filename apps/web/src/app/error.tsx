"use client";

import Link from "next/link";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="content-section">
      <div className="container content-narrow">
        <div className="empty-panel" role="alert">
          <h1>This page is temporarily unavailable.</h1>
          <p>We couldn’t load this information right now. Please try again, or return to the home page.</p>
          <div className="hero-actions" style={{ marginTop: 20 }}>
            <button type="button" className="button button-dark" onClick={reset}>
              Try again
            </button>
            <Link className="text-link" href="/">
              Return home <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
