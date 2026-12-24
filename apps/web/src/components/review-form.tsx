"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { apiGetClient, apiRequest } from "@/lib/api";

type InviteState =
  | { state: "loading" }
  | { state: "valid"; serviceName: string }
  | { state: "invalid"; reason: "invalid" | "used" | "expired" }
  | { state: "error"; message: string };

export function ReviewForm({ token }: { token: string }) {
  const [invite, setInvite] = useState<InviteState>({ state: "loading" });
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [displayMode, setDisplayMode] = useState<"FIRST_NAME" | "ANONYMOUS">("ANONYMOUS");
  const [firstName, setFirstName] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    apiGetClient<{ valid: boolean; reason?: "invalid" | "used" | "expired"; serviceName?: string }>(
      `/reviews/invite/${encodeURIComponent(token)}`,
      { credentials: "omit" },
    )
      .then((res) => {
        if (!active) return;
        if (res.valid) {
          setInvite({ state: "valid", serviceName: res.serviceName || "your session" });
        } else {
          setInvite({ state: "invalid", reason: res.reason || "invalid" });
        }
      })
      .catch(() => {
        if (!active) return;
        setInvite({ state: "error", message: "Could not verify this review link right now. Please try again later." });
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await apiRequest(`/reviews/invite/${encodeURIComponent(token)}`, "POST", {
        rating,
        content,
        displayMode,
        ...(displayMode === "FIRST_NAME" ? { firstName } : {}),
        consentToPublish: consent,
      });
      setSubmitted(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not submit your reflection. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <div className="success-panel" role="status">
        <span className="success-icon" aria-hidden="true">✓</span>
        <h2>Thank you for sharing your reflection.</h2>
        <p>
          Your words have been saved privately for review before anything is published on the website.
        </p>
        <Link className="button button-forest" href="/">
          Return home
        </Link>
      </div>
    );
  }

  if (invite.state === "loading") {
    return <p className="muted" role="status">Checking your review link…</p>;
  }

  if (invite.state === "error") {
    return <div className="empty-panel" role="alert"><p>{invite.message}</p></div>;
  }

  if (invite.state === "invalid") {
    const messages = {
      used: "This one-time review link has already been used. Thank you for taking the time.",
      expired: "This review link has expired. If you would like a new one, please reach out to Shebawells.",
      invalid: "This review link could not be found. Please check the link or contact Shebawells.",
    };
    return (
      <div className="empty-panel" role="status">
        <h2>Link unavailable</h2>
        <p>{messages[invite.reason]}</p>
        <Link className="text-link" href="/">Return home</Link>
      </div>
    );
  }

  return (
    <form className="form-stack review-form" onSubmit={onSubmit}>
      <p className="form-hint">
        Sharing a reflection about <strong>{invite.serviceName}</strong> is completely optional.
        Please do <strong>not</strong> include names, phone numbers, or personal details about anyone else.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}

      <fieldset className="rating-fieldset">
        <legend>Your rating</legend>
        <div className="rating-picker" role="radiogroup" aria-label="Rating out of 5 stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className={`rating-star-btn ${value <= rating ? "is-active" : ""}`}
              aria-checked={rating === value}
              role="radio"
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              onClick={() => setRating(value)}
            >
              <Star size={24} aria-hidden="true" fill={value <= rating ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      </fieldset>

      <label>
        Your experience
        <textarea
          rows={5}
          minLength={10}
          maxLength={2000}
          required
          placeholder="What felt helpful or supportive about your session?"
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
      </label>

      <fieldset className="display-mode-fieldset">
        <legend>How should your name appear if published?</legend>
        <label className="checkbox-row">
          <input
            type="radio"
            name="displayMode"
            checked={displayMode === "ANONYMOUS"}
            onChange={() => setDisplayMode("ANONYMOUS")}
          />
          <span>Anonymous</span>
        </label>
        <label className="checkbox-row">
          <input
            type="radio"
            name="displayMode"
            checked={displayMode === "FIRST_NAME"}
            onChange={() => setDisplayMode("FIRST_NAME")}
          />
          <span>First name only</span>
        </label>
      </fieldset>

      {displayMode === "FIRST_NAME" && (
        <label>
          First name
          <input
            type="text"
            minLength={2}
            maxLength={40}
            required
            placeholder="e.g. Amina"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
        </label>
      )}

      <label className="checkbox-row">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />
        <span>
          I consent to Shebawells publishing this reflection (pending review by the therapist).
          I confirm I have not included other people’s personal details.
        </span>
      </label>

      <button type="submit" className="button button-forest" disabled={busy}>
        {busy ? "Sending…" : "Submit reflection"}
      </button>
    </form>
  );
}
