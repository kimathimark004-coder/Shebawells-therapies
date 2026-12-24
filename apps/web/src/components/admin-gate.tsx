"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { apiGetClient, apiRequest } from "@/lib/api";
import { siteContent } from "@sheba/shared";

const adminLinks = [
  ["/admin", "Overview"],
  ["/admin/bookings", "Bookings"],
  ["/admin/availability", "Availability"],
  ["/admin/services", "Services"],
  ["/admin/journal", "Journal"],
  ["/admin/reviews", "Reviews"],
  ["/admin/settings", "Settings"],
] as const;

export function AdminGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState<{ email: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();

  async function checkSession() {
    try {
      const session = await apiGetClient<{ email: string }>("/auth/session");
      setAdmin(session);
    } catch {
      setAdmin(null);
    }
    setReady(true);
  }

  useEffect(() => {
    void checkSession();
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const session = await apiRequest<{ email: string }>("/auth/login", "POST", {
        email: form.get("email"),
        password: form.get("password"),
      });
      setAdmin(session);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed. Please check your details.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      await apiRequest("/auth/logout", "POST");
    } catch {
      // Clear local workspace view even if the server session has already expired
    } finally {
      setAdmin(null);
      setSigningOut(false);
    }
  }

  if (!ready) {
    return (
      <div className="login-panel" role="status">
        Checking administrator access…
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="login-panel">
        <span className="eyebrow">Administrator access</span>
        <h1>Welcome back.</h1>
        <p className="muted">Sign in to manage appointment requests and practice content.</p>
        <form className="form-stack" onSubmit={login}>
          <label>
            Email address
            <input name="email" type="email" autoComplete="username" required maxLength={254} aria-invalid={error ? true : undefined} />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" minLength={12} required aria-invalid={error ? true : undefined} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={busy}>
            {busy ? "Signing in…" : "Sign in securely"} <span aria-hidden="true">↗</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-wrap">
      <div className="container">
        <header className="admin-top">
          <div>
            <span className="eyebrow">Shebawells Therapies · Practice workspace</span>
            <h1>Good to see you.</h1>
          </div>
          <div className="admin-toolbar">
            <div className="admin-profile"><span className="admin-avatar" aria-hidden="true">DM</span><span className="admin-name">{siteContent.identity.practitioner.value}</span></div>
            <button
              type="button"
              className="button button-outline admin-logout"
              onClick={() => void logout()}
              disabled={signingOut}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </header>
        <nav className="admin-menu" aria-label="Administrator sections">
          {adminLinks.map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
