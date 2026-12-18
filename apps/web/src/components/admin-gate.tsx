"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { apiRequest } from "@/lib/api";

const adminLinks = [
  ["/admin", "Overview"],
  ["/admin/bookings", "Bookings"],
  ["/admin/availability", "Availability"],
  ["/admin/services", "Services"],
  ["/admin/journal", "Journal"],
  ["/admin/settings", "Settings"],
] as const;

export function AdminGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState<{ email: string } | null>(null);
  const [error, setError] = useState("");
  const pathname = usePathname();

  async function checkSession() {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/auth/session`, { credentials: "include", cache: "no-store" });
      if (response.ok) setAdmin(await response.json());
      else setAdmin(null);
    } catch { setAdmin(null); }
    setReady(true);
  }
  useEffect(() => { void checkSession(); }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const session = await apiRequest<{ email: string }>("/auth/login", "POST", { email: form.get("email"), password: form.get("password") });
      setAdmin(session);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Sign-in failed."); }
  }
  async function logout() {
    await apiRequest("/auth/logout", "POST");
    setAdmin(null);
  }

  if (!ready) return <div className="login-panel" role="status">Checking administrator access…</div>;
  if (!admin) return <div className="login-panel">
    <span className="eyebrow">Administrator access</span><h1>Welcome back.</h1><p className="muted">Sign in to manage appointment requests and practice content.</p>
    <form className="form-stack" onSubmit={login}>
      <label>Email address<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" minLength={12} required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark">Sign in securely <span aria-hidden="true">↗</span></button>
    </form>
  </div>;

  return <div className="admin-wrap"><div className="container">
    <header className="admin-top"><div><span className="eyebrow">Practice workspace</span><h1>Good to see you.</h1></div><div className="admin-toolbar"><span className="article-meta">{admin.email}</span><button className="button button-outline admin-logout" onClick={logout}>Sign out</button></div></header>
    <nav className="admin-menu" aria-label="Administrator sections">{adminLinks.map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</nav>
    <div className="admin-content">{children}</div>
  </div></div>;
}
