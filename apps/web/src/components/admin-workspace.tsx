"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiGetClient, apiRequest } from "@/lib/api";
import Link from "next/link";

type Section = "overview" | "bookings" | "availability" | "services" | "journal" | "settings";
type Booking = { id: string; reference: string; clientName: string; clientEmail: string; clientPhone: string | null; logisticalNote: string | null; adminNotes: string | null; startAt: string; endAt: string; timezone: string; status: string; service: { name: string; durationMinutes: number } };
type Service = { id: string; name: string; slug: string; summary: string; description: string; durationMinutes: number; bufferMinutes: number; isPublic: boolean; isActive: boolean };
type JournalPost = { id: string; title: string; slug: string; excerpt: string; body: { blocks: Array<{ type: "paragraph" | "heading"; text: string }> }; status: "DRAFT" | "PUBLISHED"; authorDisplayName: string | null; seoTitle: string | null; seoDescription: string | null };
type Rule = { weekday: number; startTime: string; endTime: string; active: boolean };
type Exception = { id: string; date: string; isAvailable: boolean; reason: string | null; startTime: string | null; endTime: string | null };
type Settings = { bookingTimezone: string; minimumNoticeHours: number; bookingWindowDays: number };
type Audit = { id: string; action: string; targetType: string; targetId: string; createdAt: string; actor: { email: string } };

function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiGetClient<T>(path, { signal });
}

function Status({ status }: { status: string }) {
  return <span className={`status-tag status-${status.toLowerCase()}`}>{status.toLowerCase()}</span>;
}

function Message({ text, error = false }: { text: string; error?: boolean }) {
  return text ? <p className={`admin-message ${error ? "error" : ""}`} role={error ? "alert" : "status"}>{text}</p> : null;
}

export function AdminWorkspace({ section }: { section: Section }) {
  if (section === "overview") return <Overview />;
  if (section === "bookings") return <Bookings />;
  if (section === "availability") return <Availability />;
  if (section === "services") return <Services />;
  if (section === "journal") return <Journal />;
  return <SettingsPage />;
}

function Overview() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [overview, result] = await Promise.all([
        get<Record<string, number>>("/admin/overview"),
        get<{ items: Booking[] }>("/admin/bookings?page=1&pageSize=8&sort=asc"),
      ]);
      setStats(overview); setBookings(result.items); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load dashboard."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <>
    <Message text={error} error />
    <div className="admin-cards">{[
      ["Upcoming", stats?.upcoming], ["Pending", stats?.pending], ["Confirmed", stats?.confirmed], ["Completed", stats?.completed], ["Cancelled", stats?.cancelled],
    ].map(([label, value]) => <div className="admin-stat" key={label as string}><span>{label}</span><strong>{value ?? "—"}</strong></div>)}</div>
    <section className="admin-panel"><h2>Recent appointment requests</h2>{bookings.length ? <BookingTable items={bookings} onChanged={refresh} /> : <p className="muted">{error ? "The appointment list could not be loaded." : "No appointment requests yet."}</p>}</section>
  </>;
}

function BookingTable({ items, onChanged }: { items: Booking[]; onChanged: () => void }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  async function change(booking: Booking, status: string) {
    if (busyId) return;
    setMessage(""); setError(""); setBusyId(booking.id);
    try {
      await apiRequest(`/admin/bookings/${booking.id}`, "PATCH", { status, adminNotes: booking.adminNotes || undefined });
      setConfirmCancelId(null);
      setMessage(`Request ${booking.reference} updated.`);
      onChanged();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update appointment."); }
    finally { setBusyId(null); }
  }
  return <>
    <Message text={message} /><Message text={error} error />
    <div className="table-wrap"><table><thead><tr><th>Date & time</th><th>Client</th><th>Service</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {items.map((booking) => <tr key={booking.id}>
        <td>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: booking.timezone }).format(new Date(booking.startAt))}<br /><span className="muted">{booking.reference}</span></td>
        <td><Link className="text-link" href={`/admin/bookings/${booking.id}`}>{booking.clientName}</Link><br /><a href={`mailto:${booking.clientEmail}`}>{booking.clientEmail}</a>{booking.clientPhone && <><br />{booking.clientPhone}</>}{booking.logisticalNote && <p className="muted">{booking.logisticalNote}</p>}</td>
        <td>{booking.service.name}<br /><span className="muted">{booking.service.durationMinutes} min</span></td>
        <td><Status status={booking.status} /></td>
        <td>{(booking.status === "PENDING" || booking.status === "CONFIRMED") && <div className="admin-toolbar">{booking.status === "PENDING" && <button type="button" className="button button-outline" disabled={busyId === booking.id} onClick={() => void change(booking, "CONFIRMED")}>Confirm</button>}{booking.status === "CONFIRMED" && <button type="button" className="button button-outline" disabled={busyId === booking.id} onClick={() => void change(booking, "COMPLETED")}>Complete</button>}{confirmCancelId === booking.id ? <><button type="button" className="button button-dark" disabled={busyId === booking.id} onClick={() => void change(booking, "CANCELLED")}>Yes, cancel</button><button type="button" className="button button-outline" disabled={busyId === booking.id} onClick={() => setConfirmCancelId(null)}>Keep</button></> : <button type="button" className="button button-outline" disabled={busyId === booking.id} onClick={() => setConfirmCancelId(booking.id)}>Cancel</button>}</div>}</td>
      </tr>)}
    </tbody></table></div>
  </>;
}

function BookingAgenda({ items, onChanged }: { items: Booking[]; onChanged: () => void }) {
  const days = new Map<string, Booking[]>();
  for (const booking of items) {
    const label = new Intl.DateTimeFormat("en", { dateStyle: "full", timeZone: booking.timezone }).format(new Date(booking.startAt));
    days.set(label, [...(days.get(label) || []), booking]);
  }
  return <div className="agenda-view" role="region" aria-label="Appointment agenda">
    {[...days.entries()].map(([date, bookings]) => <section className="admin-panel" key={date}>
      <h3>{date}</h3><BookingTable items={bookings} onChanged={onChanged} />
    </section>)}
  </div>;
}

function Bookings() {
  const [items, setItems] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("desc");
  const [view, setView] = useState<"table" | "agenda">("table");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { const timer = window.setTimeout(() => setDebouncedQuery(query), 250); return () => window.clearTimeout(timer); }, [query]);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), pageSize: "20", sort });
    if (status) params.set("status", status);
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (date) params.set("date", date);
    try {
      const result = await get<{ items: Booking[]; totalPages: number }>(`/admin/bookings?${params}`, signal);
      setItems(result.items); setPages(result.totalPages); setError("");
    } catch (reason) { if (signal?.aborted) return; setError(reason instanceof Error ? reason.message : "Could not load requests."); }
  }, [page, status, debouncedQuery, date, sort]);
  useEffect(() => { const controller = new AbortController(); void refresh(controller.signal); return () => controller.abort(); }, [refresh]);
  return <section className="admin-panel">
    <h2>Appointments</h2><p className="muted">Search and filter the full booking list. Pending requests have not been confirmed.</p>
    <div className="admin-toolbar">
      <label className="sr-only" htmlFor="booking-search">Search appointments by name, email or reference</label><input id="booking-search" placeholder="Search name, email or reference" value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} />
      <label className="sr-only" htmlFor="booking-status">Filter by status</label><select id="booking-status" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}><option value="">All statuses</option>{["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((item) => <option key={item}>{item}</option>)}</select>
      <label className="sr-only" htmlFor="booking-date">Filter by date</label><input id="booking-date" type="date" value={date} onChange={(event) => { setPage(1); setDate(event.target.value); }} />
      <label className="sr-only" htmlFor="booking-sort">Sort appointments</label><select id="booking-sort" value={sort} onChange={(event) => { setPage(1); setSort(event.target.value as "asc" | "desc"); }}><option value="desc">Newest first</option><option value="asc">Oldest first</option></select>
    </div>
    <div className="admin-toolbar" role="group" aria-label="Appointment display">
      <button className="button button-outline" type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table view</button>
      <button className="button button-outline" type="button" aria-pressed={view === "agenda"} onClick={() => setView("agenda")}>Agenda view</button>
    </div>
    <Message text={error} error />
    {items.length ? view === "agenda" ? <BookingAgenda items={items} onChanged={() => void refresh()} /> : <BookingTable items={items} onChanged={() => void refresh()} /> : <p className="muted">{error ? "Requests could not be loaded." : "No appointments match these filters."}</p>}
    <div className="pagination"><button className="button button-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button><span className="article-meta">Page {page} of {Math.max(1, pages)}</span><button className="button button-outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button></div>
  </section>;
}

const emptyService = { name: "", slug: "", summary: "", description: "", durationMinutes: 60, bufferMinutes: 15, isPublic: false };
function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [current, setCurrent] = useState<Service | null>(null);
  const [form, setForm] = useState(emptyService);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try { setServices(await get<Service[]>("/admin/services")); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load services."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  function edit(service: Service | null) {
    setCurrent(service);
    setForm(service ? {
      name: service.name, slug: service.slug, summary: service.summary, description: service.description,
      durationMinutes: service.durationMinutes, bufferMinutes: service.bufferMinutes,
      isPublic: service.isPublic,
    } : emptyService);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    const body = form;
    try {
      await apiRequest(current ? `/admin/services/${current.id}` : "/admin/services", current ? "PATCH" : "POST", body);
      setMessage(current ? "Service updated." : "Service created.");
      edit(null); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save service."); }
  }
  async function archive(service: Service) {
    if (!window.confirm(`Archive “${service.name}”? Existing bookings remain unchanged.`)) return;
    try { await apiRequest(`/admin/services/${service.id}/archive`, "POST", {}); setMessage("Service archived."); await refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not archive service."); }
  }
  return <>
    <section className="admin-panel"><h2>Services</h2><p className="muted">Draft or publish accurate service details. A service may be hidden without deleting its booking history.</p><Message text={message} /><Message text={error} error />
      {services.length ? <div className="table-wrap"><table><thead><tr><th>Service</th><th>Duration</th><th>Visibility</th><th>Actions</th></tr></thead><tbody>{services.map((service) => <tr key={service.id}><td>{service.name}<br /><span className="muted">/{service.slug}</span></td><td>{service.durationMinutes} min + {service.bufferMinutes} min buffer</td><td>{service.isActive ? (service.isPublic ? "Public" : "Draft") : "Archived"}</td><td><button className="button button-outline" onClick={() => edit(service)}>Edit</button>{service.isActive && <button className="button button-outline" style={{ marginLeft: 8 }} onClick={() => void archive(service)}>Archive</button>}</td></tr>)}</tbody></table></div> : <p className="muted">No services created yet.</p>}
    </section>
    <section className="admin-panel"><h2>{current ? "Edit service" : "Add a service"}</h2><form className="admin-form" onSubmit={submit}>
      <label>Service name<input value={form.name} required minLength={2} maxLength={100} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
      <label>Public URL slug<input value={form.slug} required maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
      <label className="full">Short description<input value={form.summary} required minLength={10} maxLength={300} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></label>
      <label className="full">Full description<textarea rows={4} value={form.description} required minLength={10} maxLength={5000} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      <label>Session duration (minutes)<input type="number" min={15} max={240} step={5} value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: Number(event.target.value) })} /></label>
      <label>Booking buffer (minutes)<input type="number" min={0} max={120} step={5} value={form.bufferMinutes} onChange={(event) => setForm({ ...form, bufferMinutes: Number(event.target.value) })} /></label>
      <label className="checkbox-row full"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} /><span>Publish publicly. Confirm all details are accurate and owner-approved.</span></label>
      <div className="admin-form-actions"><button className="button button-dark">{current ? "Save changes" : "Create service"}</button>{current && <button type="button" className="button button-outline" onClick={() => edit(null)}>Cancel edit</button>}</div>
    </form></section>
  </>;
}

const emptyPost = { title: "", slug: "", excerpt: "", bodyText: "", status: "DRAFT" as "DRAFT" | "PUBLISHED", authorDisplayName: "", seoTitle: "", seoDescription: "" };
function parseJournalBlocks(bodyText: string) {
  return bodyText.split(/\n{2,}/).filter(Boolean).map((text) => text.startsWith("# ")
    ? { type: "heading" as const, text: text.slice(2) }
    : { type: "paragraph" as const, text });
}

function Journal() {
  const [posts, setPosts] = useState<JournalPost[]>([]);
  const [current, setCurrent] = useState<JournalPost | null>(null);
  const [form, setForm] = useState(emptyPost);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const refresh = useCallback(async () => {
    try { setPosts(await get<JournalPost[]>("/admin/journal")); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load journal."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  function edit(post: JournalPost | null) {
    setPreview(false);
    setCurrent(post);
    setForm(post ? {
      title: post.title, slug: post.slug, excerpt: post.excerpt,
      bodyText: post.body.blocks.map((block) => `${block.type === "heading" ? "# " : ""}${block.text}`).join("\n\n"),
      status: post.status, authorDisplayName: post.authorDisplayName || "", seoTitle: post.seoTitle || "", seoDescription: post.seoDescription || "",
    } : emptyPost);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    const blocks = parseJournalBlocks(form.bodyText);
    try {
      await apiRequest(current ? `/admin/journal/${current.id}` : "/admin/journal", current ? "PATCH" : "POST", {
        title: form.title, slug: form.slug, excerpt: form.excerpt,
        body: { blocks }, status: form.status,
        authorDisplayName: form.authorDisplayName || null,
        seoTitle: form.seoTitle || null, seoDescription: form.seoDescription || null,
      });
      setMessage(form.status === "PUBLISHED" ? "Journal article published." : "Draft saved.");
      edit(null); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save article."); }
  }
  async function remove(post: JournalPost) {
    if (!window.confirm(`Permanently delete “${post.title}”?`)) return;
    try { await apiRequest(`/admin/journal/${post.id}`, "DELETE"); setMessage("Article deleted."); await refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete article."); }
  }
  return <>
    <section className="admin-panel"><h2>Journal</h2><p className="muted">Only published articles are visible publicly. Content is stored as plain structured text; HTML is not accepted.</p><Message text={message} /><Message text={error} error />
      {posts.length ? <div className="table-wrap"><table><thead><tr><th>Title</th><th>Slug</th><th>Status</th><th>Actions</th></tr></thead><tbody>{posts.map((post) => <tr key={post.id}><td>{post.title}</td><td>/{post.slug}</td><td><Status status={post.status} /></td><td><button className="button button-outline" onClick={() => edit(post)}>Edit</button><button className="button button-outline" style={{ marginLeft: 8 }} onClick={() => void remove(post)}>Delete</button></td></tr>)}</tbody></table></div> : <p className="muted">No journal articles yet.</p>}
    </section>
    <section className="admin-panel"><h2>{current ? "Edit article" : "New article"}</h2><form className="admin-form" onSubmit={submit}>
      <label>Title<input required minLength={3} maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
      <label>Stable URL slug<input required maxLength={180} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
      <label className="full">Excerpt<input required minLength={10} maxLength={400} value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} /></label>
      <label className="full">Article body <span className="form-hint">Separate paragraphs with a blank line. Start a heading with “# ”.</span><textarea rows={12} required value={form.bodyText} onChange={(event) => setForm({ ...form, bodyText: event.target.value })} /></label>
      <label>Author display name <span className="muted">(optional)</span><input maxLength={100} value={form.authorDisplayName} onChange={(event) => setForm({ ...form, authorDisplayName: event.target.value })} /></label>
      <label>Publishing status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as "DRAFT" | "PUBLISHED" })}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label>
      <label>SEO title <span className="muted">(optional)</span><input maxLength={180} value={form.seoTitle} onChange={(event) => setForm({ ...form, seoTitle: event.target.value })} /></label>
      <label>SEO description <span className="muted">(optional)</span><input maxLength={300} value={form.seoDescription} onChange={(event) => setForm({ ...form, seoDescription: event.target.value })} /></label>
      <div className="admin-form-actions"><button className="button button-outline" type="button" onClick={() => setPreview(!preview)}>{preview ? "Close preview" : "Preview article"}</button><button className="button button-dark">{form.status === "PUBLISHED" ? "Publish article" : "Save draft"}</button>{current && <button type="button" className="button button-outline" onClick={() => edit(null)}>Cancel edit</button>}</div>
    </form></section>
    {preview && <article className="admin-panel journal-preview"><span className="eyebrow">Preview only · not published</span><h2>{form.title || "Untitled article"}</h2><p>{form.excerpt}</p>{parseJournalBlocks(form.bodyText).map((block, index) => block.type === "heading" ? <h3 key={index}>{block.text}</h3> : <p key={index}>{block.text}</p>)}</article>}
  </>;
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function Availability() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [nextRules, nextExceptions] = await Promise.all([
        get<Rule[]>("/admin/availability/rules"), get<Exception[]>("/admin/availability/exceptions"),
      ]);
      setRules(nextRules); setExceptions(nextExceptions); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load availability."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  function dayRule(weekday: number) {
    return rules.find((rule) => rule.weekday === weekday) || { weekday, startTime: "09:00", endTime: "17:00", active: false };
  }
  function updateRule(weekday: number, patch: Partial<Rule>) {
    const next = dayRule(weekday);
    const other = rules.filter((item) => item.weekday !== weekday);
    setRules([...other, { ...next, ...patch }].sort((a, b) => a.weekday - b.weekday));
  }
  async function saveRules(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    try {
      const activeRules = rules.filter((rule) => rule.active);
      await apiRequest("/admin/availability/rules", "PUT", { rules: activeRules });
      setMessage("Weekly opening hours saved."); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save hours."); }
  }
  async function blockDay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    try {
      await apiRequest("/admin/availability/exceptions", "POST", { date, isAvailable: false, reason });
      setDate(""); setReason(""); setMessage("Date blocked."); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not block date."); }
  }
  async function removeException(exception: Exception) {
    try { await apiRequest(`/admin/availability/exceptions/${exception.id}`, "DELETE"); setMessage("Availability exception removed."); await refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not remove exception."); }
  }
  return <>
    <section className="admin-panel"><h2>Weekly availability</h2><p className="muted">Opening periods are expressed in the configured practice timezone. Requests within these periods remain pending until confirmed.</p><Message text={message} /><Message text={error} error />
      <form onSubmit={saveRules}>{weekdays.map((name, weekday) => { const rule = dayRule(weekday); return <div className="admin-row" key={name}>
        <label className="checkbox-row"><input type="checkbox" checked={rule.active} onChange={(event) => updateRule(weekday, { active: event.target.checked })} /><span>{name}</span></label>
        <div className="admin-toolbar"><label className="sr-only" htmlFor={`start-${weekday}`}>{name} starts</label><input id={`start-${weekday}`} type="time" value={rule.startTime} onChange={(event) => updateRule(weekday, { startTime: event.target.value })} disabled={!rule.active} /><label className="sr-only" htmlFor={`end-${weekday}`}>{name} ends</label><input id={`end-${weekday}`} type="time" value={rule.endTime} onChange={(event) => updateRule(weekday, { endTime: event.target.value })} disabled={!rule.active} /></div>
      </div>;})}<button className="button button-dark" style={{ marginTop: 18 }}>Save weekly hours</button></form>
    </section>
    <section className="admin-panel"><h2>Blocked dates</h2><form className="admin-form" onSubmit={blockDay}><label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><label>Private reason <span className="muted">(optional)</span><input maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} /></label><div className="admin-form-actions"><button className="button button-outline">Block date</button></div></form>
      {exceptions.length ? exceptions.map((exception) => <div className="admin-row" key={exception.id}><span>{String(exception.date).slice(0, 10)} — {exception.isAvailable ? "Additional hours" : "Blocked"}{exception.reason && <span className="muted"> · {exception.reason}</span>}</span><button className="button button-outline" onClick={() => void removeException(exception)}>Remove</button></div>) : <p className="muted" style={{ marginTop: 20 }}>No dates blocked.</p>}
    </section>
  </>;
}

function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({ bookingTimezone: "Africa/Nairobi", minimumNoticeHours: 24, bookingWindowDays: 60 });
  const [audit, setAudit] = useState<Audit[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [data, events] = await Promise.all([get<Settings>("/admin/settings"), get<Audit[]>("/admin/audit")]);
      setSettings((current) => ({ ...current, ...data })); setAudit(events); setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load settings."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    try {
      await apiRequest("/admin/settings", "PUT", {
        minimumNoticeHours: settings.minimumNoticeHours,
        bookingWindowDays: settings.bookingWindowDays,
      });
      setMessage("Booking settings saved."); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save settings."); }
  }
  return <>
    <section className="admin-panel"><h2>Booking settings</h2><p className="muted">These values are internal scheduling controls and are not displayed to visitors.</p><Message text={message} /><Message text={error} error />
      <form className="admin-form" onSubmit={save}>
        <label>Practice timezone<input value={settings.bookingTimezone} readOnly aria-readonly="true" /></label>
        <label>Minimum notice (hours)<input type="number" min={0} max={8760} step={1} value={settings.minimumNoticeHours} onChange={(event) => setSettings((current) => ({ ...current, minimumNoticeHours: Number(event.target.value) }))} /></label>
        <label>Booking window (days)<input type="number" min={1} max={366} step={1} value={settings.bookingWindowDays} onChange={(event) => setSettings((current) => ({ ...current, bookingWindowDays: Number(event.target.value) }))} /></label>
        <div className="admin-form-actions"><button className="button button-dark">Save settings</button></div>
      </form>
    </section>
    <section className="admin-panel"><h2>Recent audit events</h2>{audit.length ? <div className="table-wrap"><table><thead><tr><th>When</th><th>Administrator</th><th>Action</th><th>Record</th></tr></thead><tbody>{audit.map((event) => <tr key={event.id}><td>{new Date(event.createdAt).toLocaleString()}</td><td>{event.actor.email}</td><td>{event.action}</td><td>{event.targetType} · {event.targetId}</td></tr>)}</tbody></table></div> : <p className="muted">No admin changes recorded yet.</p>}</section>
  </>;
}
