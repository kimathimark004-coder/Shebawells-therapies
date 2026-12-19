"use client";

import Link from "next/link";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="content-section">
      <div className="container content-narrow">
        <div className="empty-panel" role="alert">
          <h1>We’re having a brief moment.</h1>
          <p>
            This page couldn’t load just now. You are welcome to try again, head back home,
            or call or email us directly if you need to reach Dorcas right away.
          </p>
          <div className="hero-actions" style={{ marginTop: 20 }}>
            <button type="button" className="button button-dark" onClick={reset}>
              Try again
            </button>
            <Link className="text-link" href="/">
              Return home <span aria-hidden="true">↗</span>
            </Link>
            <Link className="text-link" href="/contact">
              Contact the practice <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
