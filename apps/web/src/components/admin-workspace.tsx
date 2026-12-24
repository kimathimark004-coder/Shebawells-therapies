"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGetClient, apiRequest, formatDateTime } from "@/lib/api";
import { estimateReadMinutes, extractYoutubeVideoId, siteContent } from "@sheba/shared";

type Section =
  | "overview"
  | "bookings"
  | "availability"
  | "services"
  | "journal"
  | "reviews"
  | "settings";

type Booking = {
  id: string;
  reference: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  logisticalNote: string | null;
  adminNotes: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  status: string;
  service: { name: string; durationMinutes: number };
};

type Service = {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  durationMinutes: number;
  bufferMinutes: number;
  isPublic: boolean;
  isActive: boolean;
};

type JournalPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: { blocks: Array<{ type: "paragraph" | "heading"; text: string }> };
  status: "DRAFT" | "PUBLISHED";
  authorDisplayName: string | null;
  category: string | null;
  coverImageUrl: string | null;
  youtubeUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  updatedAt?: string;
};

type ReviewItem = {
  id: string;
  rating: number;
  content: string;
  displayMode: "FIRST_NAME" | "ANONYMOUS";
  displayName: string;
  consentToPublish: boolean;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  approvedAt: string | null;
  createdAt: string;
  booking: { reference: string; service: { name: string } };
};

type Rule = { weekday: number; startTime: string; endTime: string; active: boolean };
type Exception = {
  id: string;
  date: string;
  isAvailable: boolean;
  reason: string | null;
  startTime: string | null;
  endTime: string | null;
};

type Settings = {
  bookingTimezone: string;
  minimumNoticeHours: number;
  bookingWindowDays: number;
  whatsappNumber: string;
  mpesaNumber: string;
  paymentConfirmed: boolean;
  practiceAddress: string;
  practiceMapUrl: string;
  cancellationPolicy: string;
  cancellationConfirmed: boolean;
  responseTimeText: string;
  responseTimeConfirmed: boolean;
  groupDuration: string;
  builderName: string;
  builderTagline: string;
  builderUrl: string;
  privacyLawfulBasis: string;
  privacyProviders: string;
  privacyRetention: string;
  privacyOdpcStatus: string;
  privacyApproved: boolean;
  privacyMissing: string[];
  termsPaymentTerms: string;
  termsCancellationRules: string;
  termsDisputeWording: string;
  termsApproved: boolean;
  termsMissing: string[];
  bookingLegalReady: boolean;
};

type Audit = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
  actor: { email: string };
};

function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiGetClient<T>(path, { signal });
}

function Status({ status }: { status: string }) {
  return <span className={`status-tag status-${status.toLowerCase()}`}>{status.toLowerCase()}</span>;
}

function Message({ text, error = false }: { text: string; error?: boolean }) {
  return text ? (
    <p className={`admin-message ${error ? "error" : ""}`} role={error ? "alert" : "status"}>
      {text}
    </p>
  ) : null;
}

function toSlug(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);
}

export function AdminWorkspace({ section }: { section: Section }) {
  if (section === "overview") return <Overview />;
  if (section === "bookings") return <Bookings />;
  if (section === "availability") return <Availability />;
  if (section === "services") return <Services />;
  if (section === "journal") return <Journal />;
  if (section === "reviews") return <Reviews />;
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
      setStats(overview);
      setBookings(result.items);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load dashboard.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <>
      <Message text={error} error />
      <div className="admin-cards">
        {[
          ["Upcoming", stats?.upcoming],
          ["Pending", stats?.pending],
          ["Confirmed", stats?.confirmed],
          ["Completed", stats?.completed],
          ["Cancelled", stats?.cancelled],
        ].map(([label, value]) => (
          <div className="admin-stat" key={label as string}>
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
          </div>
        ))}
      </div>
      <section className="admin-panel">
        <div className="admin-row">
          <h2>Recent appointment requests</h2>
          <Link className="text-link" href="/admin/bookings">
            Manage all appointments →
          </Link>
        </div>
        {bookings.length ? (
          <BookingTable items={bookings} onChanged={refresh} />
        ) : (
          <div className="admin-empty-state">
            <p className="admin-empty-title">No appointment requests yet.</p>
            <p className="muted">
              New requests submitted from the public booking page will appear here as{" "}
              <strong>pending</strong>. Open any request to confirm, mark completed, or cancel it.
            </p>
            <p className="muted">
              <strong>Important:</strong> this app does not send automatic email or SMS
              notifications to clients. After confirming or declining a request, please contact the
              client directly by phone, WhatsApp, or email using the details on their booking.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

function BookingTable({ items, onChanged }: { items: Booking[]; onChanged: () => void }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  async function change(booking: Booking, status: string) {
    if (busyId) return;
    setError("");
    setMessage("");
    setBusyId(booking.id);
    try {
      await apiRequest(`/admin/bookings/${booking.id}`, "PATCH", { status });
      setConfirmCancelId(null);
      setMessage(`${booking.reference} marked ${status.toLowerCase()}.`);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Message text={message} />
      <Message text={error} error />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Service</th>
              <th>Appointment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <Link href={`/admin/bookings/${booking.id}`}>
                    <strong>{booking.clientName}</strong>
                  </Link>
                  <br />
                  <span className="muted">{booking.reference}</span>
                </td>
                <td>{booking.service.name}</td>
                <td>{formatDateTime(booking.startAt, booking.timezone)}</td>
                <td>
                  <Status status={booking.status} />
                </td>
                <td>
                  <div className="admin-toolbar">
                    <Link className="button button-outline" href={`/admin/bookings/${booking.id}`}>
                      Open
                    </Link>
                    {booking.status === "PENDING" && (
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={busyId === booking.id}
                        onClick={() => void change(booking, "CONFIRMED")}
                      >
                        {busyId === booking.id ? "Saving…" : "Confirm"}
                      </button>
                    )}
                    {booking.status === "CONFIRMED" && (
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={busyId === booking.id}
                        onClick={() => void change(booking, "COMPLETED")}
                      >
                        {busyId === booking.id ? "Saving…" : "Complete"}
                      </button>
                    )}
                    {(booking.status === "PENDING" || booking.status === "CONFIRMED") &&
                      (confirmCancelId === booking.id ? (
                        <>
                          <button
                            type="button"
                            className="button button-dark"
                            disabled={busyId === booking.id}
                            onClick={() => void change(booking, "CANCELLED")}
                          >
                            Yes, cancel
                          </button>
                          <button
                            type="button"
                            className="button button-outline"
                            disabled={busyId === booking.id}
                            onClick={() => setConfirmCancelId(null)}
                          >
                            Keep
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="button button-outline"
                          disabled={busyId === booking.id}
                          onClick={() => setConfirmCancelId(booking.id)}
                        >
                          Cancel
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function BookingAgenda({ items, onChanged }: { items: Booking[]; onChanged: () => void }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const grouped = items.reduce<Record<string, Booking[]>>((groups, booking) => {
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone: booking.timezone || "Africa/Nairobi",
    }).format(new Date(booking.startAt));
    groups[day] = [...(groups[day] || []), booking];
    return groups;
  }, {});

  async function change(booking: Booking, status: string) {
    if (busyId) return;
    setMessage("");
    setError("");
    setBusyId(booking.id);
    try {
      await apiRequest(`/admin/bookings/${booking.id}`, "PATCH", { status });
      setMessage(`${booking.reference} marked ${status.toLowerCase()}.`);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Message text={message} />
      <Message text={error} error />
      {Object.entries(grouped).map(([day, list]) => (
        <section className="agenda-day" key={day}>
          <h3>{day}</h3>
          {list.map((booking) => (
            <div className="agenda-item" key={booking.id}>
              <div>
                <strong>{formatDateTime(booking.startAt, booking.timezone)}</strong> ·{" "}
                <Link href={`/admin/bookings/${booking.id}`}>{booking.clientName}</Link>
                <br />
                <span className="muted">
                  {booking.service.name} · {booking.reference}
                </span>
              </div>
              <div className="admin-toolbar">
                <Status status={booking.status} />
                <Link className="button button-outline" href={`/admin/bookings/${booking.id}`}>
                  Open
                </Link>
                {booking.status === "PENDING" && (
                  <button
                    type="button"
                    className="button button-dark"
                    disabled={busyId === booking.id}
                    onClick={() => void change(booking, "CONFIRMED")}
                  >
                    Confirm
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}
    </>
  );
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "15",
        sort: view === "agenda" ? "asc" : sort,
      });
      if (status) params.set("status", status);
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (date) params.set("date", date);
      try {
        const result = await get<{ items: Booking[]; totalPages: number }>(
          `/admin/bookings?${params}`,
          signal,
        );
        setItems(result.items);
        setPages(result.totalPages || 1);
        setError("");
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Could not load bookings.");
      }
    },
    [page, status, debouncedQuery, date, sort, view],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  return (
    <section className="admin-panel">
      <div className="admin-row">
        <h2>Appointment requests</h2>
        <div className="admin-toolbar">
          <button
            type="button"
            className={`button ${view === "table" ? "button-dark" : "button-outline"}`}
            onClick={() => setView("table")}
          >
            Table
          </button>
          <button
            type="button"
            className={`button ${view === "agenda" ? "button-dark" : "button-outline"}`}
            onClick={() => setView("agenda")}
          >
            Agenda
          </button>
        </div>
      </div>
      <div className="admin-filter-row">
        <label className="sr-only" htmlFor="booking-search">
          Search bookings
        </label>
        <input
          id="booking-search"
          type="search"
          placeholder="Search client, email, or reference"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <label className="sr-only" htmlFor="booking-status">
          Filter by status
        </label>
        <select
          id="booking-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <label className="sr-only" htmlFor="booking-date">
          Filter by date
        </label>
        <input
          id="booking-date"
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            setPage(1);
          }}
        />
        {view === "table" && (
          <label className="sr-only" htmlFor="booking-sort">
            Sort appointments
          </label>
        )}
        {view === "table" && (
          <select
            id="booking-sort"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as "asc" | "desc");
              setPage(1);
            }}
          >
            <option value="desc">Latest first</option>
            <option value="asc">Soonest first</option>
          </select>
        )}
      </div>
      <Message text={error} error />
      {items.length ? (
        view === "agenda" ? (
          <BookingAgenda items={items} onChanged={() => void refresh()} />
        ) : (
          <BookingTable items={items} onChanged={() => void refresh()} />
        )
      ) : (
        <p className="muted">No bookings match those filters.</p>
      )}
      {pages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="button button-outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className="button button-outline"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

const emptyService = {
  name: "",
  slug: "",
  summary: "",
  description: "",
  durationMinutes: 60,
  bufferMinutes: 15,
  isPublic: true,
  isActive: true,
};

function Services() {
  const [services, setServices] = useState<Service[]>([]);
  const [current, setCurrent] = useState<Service | null>(null);
  const [form, setForm] = useState(emptyService);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setServices(await get<Service[]>("/admin/services"));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load services.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function edit(service: Service | null) {
    setCurrent(service);
    setForm(
      service
        ? {
            name: service.name,
            slug: service.slug,
            summary: service.summary,
            description: service.description,
            durationMinutes: service.durationMinutes,
            bufferMinutes: service.bufferMinutes,
            isPublic: service.isPublic,
            isActive: service.isActive,
          }
        : emptyService,
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest(
        current ? `/admin/services/${current.id}` : "/admin/services",
        current ? "PATCH" : "POST",
        form,
      );
      setMessage(current ? "Service updated." : "Service created.");
      edit(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save service.");
    }
  }

  async function archive(service: Service) {
    try {
      await apiRequest(`/admin/services/${service.id}`, "DELETE");
      setConfirmArchiveId(null);
      setMessage("Service archived.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not archive service.");
    }
  }

  return (
    <>
      <section className="admin-panel">
        <h2>Services</h2>
        <Message text={message} />
        <Message text={error} error />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Duration</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td>
                    <strong>{service.name}</strong>
                    <br />
                    <span className="muted">/{service.slug}</span>
                  </td>
                  <td>
                    {service.durationMinutes} min · {service.bufferMinutes} min buffer
                  </td>
                  <td>{service.isActive && service.isPublic ? "Public" : "Hidden / archived"}</td>
                  <td>
                    <div className="admin-toolbar">
                      <button
                        type="button"
                        className="button button-outline"
                        onClick={() => edit(service)}
                      >
                        Edit
                      </button>
                      {service.isActive &&
                        (confirmArchiveId === service.id ? (
                          <>
                            <button
                              type="button"
                              className="button button-dark"
                              onClick={() => void archive(service)}
                            >
                              Yes, archive
                            </button>
                            <button
                              type="button"
                              className="button button-outline"
                              onClick={() => setConfirmArchiveId(null)}
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => setConfirmArchiveId(service.id)}
                          >
                            Archive
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-panel">
        <h2>{current ? "Edit service" : "Add service"}</h2>
        <form className="admin-form" onSubmit={submit}>
          <label>
            Name
            <input
              required
              minLength={3}
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label>
            URL slug
            <input
              required
              maxLength={120}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
            />
          </label>
          <label>
            Duration (minutes)
            <input
              type="number"
              min={15}
              max={240}
              value={form.durationMinutes}
              onChange={(event) =>
                setForm({ ...form, durationMinutes: Number(event.target.value) })
              }
            />
          </label>
          <label>
            Buffer between sessions (minutes)
            <input
              type="number"
              min={0}
              max={120}
              value={form.bufferMinutes}
              onChange={(event) => setForm({ ...form, bufferMinutes: Number(event.target.value) })}
            />
          </label>
          <label className="full">
            Short summary
            <input
              required
              minLength={10}
              maxLength={280}
              value={form.summary}
              onChange={(event) => setForm({ ...form, summary: event.target.value })}
            />
          </label>
          <label className="full">
            Description
            <textarea
              rows={4}
              required
              minLength={20}
              maxLength={3000}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(event) => setForm({ ...form, isPublic: event.target.checked })}
            />
            <span>Visible on the public site</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
            />
            <span>Active for scheduling</span>
          </label>
          <div className="admin-form-actions">
            <button className="button button-dark">
              {current ? "Save service" : "Create service"}
            </button>
            {current && (
              <button type="button" className="button button-outline" onClick={() => edit(null)}>
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>
    </>
  );
}

const emptyPost = {
  title: "",
  slug: "",
  excerpt: "",
  bodyText: "",
  status: "DRAFT" as "DRAFT" | "PUBLISHED",
  authorDisplayName: siteContent.identity.practitioner.value as string,
  category: "",
  coverImageUrl: "",
  youtubeUrl: "",
  seoTitle: "",
  seoDescription: "",
};

function parseJournalBlocks(bodyText: string) {
  return bodyText
    .split(/\n{2,}/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) =>
      text.startsWith("# ")
        ? { type: "heading" as const, text: text.slice(2).trim() }
        : { type: "paragraph" as const, text },
    );
}

function Journal() {
  const [posts, setPosts] = useState<JournalPost[]>([]);
  const [current, setCurrent] = useState<JournalPost | null>(null);
  const [form, setForm] = useState(emptyPost);
  const [slugEdited, setSlugEdited] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setPosts(await get<JournalPost[]>("/admin/journal"));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load journal.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function edit(post: JournalPost | null) {
    setPreview(false);
    setCurrent(post);
    setSlugEdited(Boolean(post));
    setForm(
      post
        ? {
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt,
            bodyText: post.body.blocks
              .map((block) => `${block.type === "heading" ? "# " : ""}${block.text}`)
              .join("\n\n"),
            status: post.status,
            authorDisplayName: post.authorDisplayName || "",
            category: post.category || "",
            coverImageUrl: post.coverImageUrl || "",
            youtubeUrl: post.youtubeUrl || "",
            seoTitle: post.seoTitle || "",
            seoDescription: post.seoDescription || "",
          }
        : emptyPost,
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    const blocks = parseJournalBlocks(form.bodyText);
    try {
      await apiRequest(
        current ? `/admin/journal/${current.id}` : "/admin/journal",
        current ? "PATCH" : "POST",
        {
          title: form.title,
          slug: form.slug,
          excerpt: form.excerpt,
          body: { blocks },
          status: form.status,
          authorDisplayName: form.authorDisplayName || null,
          category: form.category || null,
          coverImageUrl: form.coverImageUrl || null,
          youtubeUrl: form.youtubeUrl || null,
          seoTitle: form.seoTitle || null,
          seoDescription: form.seoDescription || null,
        },
      );
      setMessage(form.status === "PUBLISHED" ? "Journal article published." : "Draft saved.");
      edit(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save article.");
    }
  }

  async function remove(post: JournalPost) {
    try {
      await apiRequest(`/admin/journal/${post.id}`, "DELETE");
      setConfirmDeleteId(null);
      if (current?.id === post.id) edit(null);
      setMessage("Article deleted.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete article.");
    }
  }

  const previewBlocks = parseJournalBlocks(form.bodyText);
  const previewReadMinutes = estimateReadMinutes(previewBlocks);
  const previewVideoId = extractYoutubeVideoId(form.youtubeUrl);

  return (
    <>
      <section className="admin-panel">
        <h2>Journal</h2>
        <p className="muted">
          Articles are <strong>never</strong> published automatically. Only posts you explicitly set
          to <strong>Published</strong> appear on the public Journal page.
        </p>
        <Message text={message} />
        <Message text={error} error />
        {posts.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <strong>{post.title}</strong>
                      <br />
                      <span className="muted">/{post.slug}</span>
                    </td>
                    <td>{post.category || "—"}</td>
                    <td>
                      <Status status={post.status} />
                    </td>
                    <td>
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString("en-KE", {
                            timeZone: "Africa/Nairobi",
                          })
                        : "Draft"}
                    </td>
                    <td>
                      <div className="admin-toolbar">
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() => edit(post)}
                        >
                          Edit
                        </button>
                        {confirmDeleteId === post.id ? (
                          <>
                            <button
                              type="button"
                              className="button button-dark"
                              onClick={() => void remove(post)}
                            >
                              Yes, delete
                            </button>
                            <button
                              type="button"
                              className="button button-outline"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => setConfirmDeleteId(post.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No journal articles yet.</p>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-row">
          <h2>{current ? "Edit article" : "New article"}</h2>
          <span className="form-hint">Estimated read time: {previewReadMinutes} min</span>
        </div>
        <form className="admin-form" onSubmit={submit}>
          <label>
            Title
            <input
              required
              minLength={3}
              maxLength={180}
              value={form.title}
              onChange={(event) => {
                const title = event.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: slugEdited ? prev.slug : toSlug(title),
                }));
              }}
            />
          </label>
          <label>
            URL slug
            <input
              required
              maxLength={180}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={form.slug}
              onChange={(event) => {
                setSlugEdited(true);
                setForm({ ...form, slug: event.target.value });
              }}
            />
          </label>
          <label>
            Category <span className="muted">(optional)</span>
            <input
              maxLength={80}
              placeholder="e.g. Anxiety, Relationships, Grief"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
            />
          </label>
          <label>
            Publishing status
            <select
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value as "DRAFT" | "PUBLISHED" })
              }
            >
              <option value="DRAFT">Draft (private)</option>
              <option value="PUBLISHED">Published (public)</option>
            </select>
          </label>
          <label className="full">
            Short excerpt
            <input
              required
              minLength={10}
              maxLength={400}
              value={form.excerpt}
              onChange={(event) => setForm({ ...form, excerpt: event.target.value })}
            />
          </label>
          <label className="full">
            Article body{" "}
            <span className="form-hint">
              Separate paragraphs with a blank line. Start a heading with “# ”. HTML is not accepted.
            </span>
            <textarea
              rows={12}
              required
              value={form.bodyText}
              onChange={(event) => setForm({ ...form, bodyText: event.target.value })}
            />
          </label>
          <label>
            Cover image URL <span className="muted">(optional)</span>
            <input
              maxLength={500}
              placeholder="https://... or /images/..."
              value={form.coverImageUrl}
              onChange={(event) => setForm({ ...form, coverImageUrl: event.target.value })}
            />
          </label>
          <label>
            YouTube video link <span className="muted">(optional)</span>
            <input
              maxLength={500}
              placeholder="https://www.youtube.com/watch?v=..."
              value={form.youtubeUrl}
              onChange={(event) => setForm({ ...form, youtubeUrl: event.target.value })}
            />
          </label>
          <label>
            Author display name <span className="muted">(optional)</span>
            <input
              maxLength={100}
              value={form.authorDisplayName}
              onChange={(event) => setForm({ ...form, authorDisplayName: event.target.value })}
            />
          </label>
          <label>
            SEO title <span className="muted">(optional)</span>
            <input
              maxLength={180}
              value={form.seoTitle}
              onChange={(event) => setForm({ ...form, seoTitle: event.target.value })}
            />
          </label>
          <label className="full">
            SEO description <span className="muted">(optional)</span>
            <input
              maxLength={300}
              value={form.seoDescription}
              onChange={(event) => setForm({ ...form, seoDescription: event.target.value })}
            />
          </label>
          <div className="admin-form-actions">
            <button
              className="button button-outline"
              type="button"
              onClick={() => setPreview(!preview)}
            >
              {preview ? "Close preview" : "Preview article"}
            </button>
            <button className="button button-dark">
              {form.status === "PUBLISHED" ? "Publish article" : "Save draft"}
            </button>
            {current && (
              <button type="button" className="button button-outline" onClick={() => edit(null)}>
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      {preview && (
        <article className="admin-panel journal-preview">
          <span className="eyebrow">
            {[form.category || "Preview", `${previewReadMinutes} min read`, "Not yet saved"]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <h2>{form.title || "Untitled article"}</h2>
          <p>{form.excerpt}</p>
          {previewVideoId && (
            <div className="journal-video-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${previewVideoId}`}
                title="Video preview"
                loading="lazy"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
          {previewBlocks.map((block, index) =>
            block.type === "heading" ? (
              <h3 key={index}>{block.text}</h3>
            ) : (
              <p key={index}>{block.text}</p>
            ),
          )}
        </article>
      )}
    </>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setReviews(await get<ReviewItem[]>("/admin/reviews"));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load reviews.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function setStatus(id: string, status: "APPROVED" | "HIDDEN") {
    if (busyId) return;
    setMessage("");
    setError("");
    setBusyId(id);
    try {
      await apiRequest(`/admin/reviews/${id}`, "PATCH", { status });
      setMessage(status === "APPROVED" ? "Reflection approved and now visible publicly." : "Reflection hidden from the public site.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update reflection.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (busyId) return;
    setMessage("");
    setError("");
    setBusyId(id);
    try {
      await apiRequest(`/admin/reviews/${id}`, "DELETE");
      setConfirmDeleteId(null);
      setMessage("Reflection deleted.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete reflection.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-panel">
      <h2>Client reflections (reviews)</h2>
      <p className="muted">
        Reflections only come from clients using a one-time link generated from a{" "}
        <strong>Completed</strong> booking. Nothing appears on the public home page until you
        approve it here.
      </p>
      <Message text={message} />
      <Message text={error} error />
      {reviews.length ? (
        <div className="admin-review-list">
          {reviews.map((review) => (
            <article className="admin-review-card" key={review.id}>
              <div className="admin-row">
                <div>
                  <strong>{review.displayName}</strong> · {review.rating}/5 stars ·{" "}
                  <span className="muted">
                    {review.booking.service.name} ({review.booking.reference})
                  </span>
                </div>
                <Status status={review.status} />
              </div>
              <p className="admin-review-body">“{review.content}”</p>
              <p className="form-hint">
                Submitted {formatDateTime(review.createdAt, "Africa/Nairobi")} · Consent to publish:{" "}
                {review.consentToPublish ? "Yes" : "No"}
              </p>
              <div className="admin-toolbar">
                {review.status !== "APPROVED" && (
                  <button
                    type="button"
                    className="button button-dark"
                    disabled={busyId === review.id || !review.consentToPublish}
                    onClick={() => void setStatus(review.id, "APPROVED")}
                  >
                    Approve &amp; publish
                  </button>
                )}
                {review.status === "APPROVED" && (
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={busyId === review.id}
                    onClick={() => void setStatus(review.id, "HIDDEN")}
                  >
                    Hide
                  </button>
                )}
                {confirmDeleteId === review.id ? (
                  <>
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={busyId === review.id}
                      onClick={() => void remove(review.id)}
                    >
                      Yes, delete
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busyId === review.id}
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={busyId === review.id}
                    onClick={() => setConfirmDeleteId(review.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-empty-state">
          <p className="admin-empty-title">No client reflections yet.</p>
          <p className="muted">
            The public Reviews section on the home page stays completely hidden until at least one
            real reflection is submitted and approved here.
          </p>
          <p className="muted">
            To invite a client, open any <strong>Completed</strong> appointment in Bookings and click{" "}
            <strong>Create one-time review link</strong>.
          </p>
        </div>
      )}
    </section>
  );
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
      const data = await get<{ rules: Rule[]; exceptions: Exception[] }>("/admin/availability");
      setRules(data.rules);
      setExceptions(data.exceptions);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load availability.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function dayRule(weekday: number) {
    return rules.find((rule) => rule.weekday === weekday) || {
      weekday,
      startTime: "09:00",
      endTime: "17:00",
      active: false,
    };
  }

  function updateRule(weekday: number, patch: Partial<Rule>) {
    setRules((current) => {
      const existing = current.find((rule) => rule.weekday === weekday);
      return existing
        ? current.map((rule) => (rule.weekday === weekday ? { ...rule, ...patch } : rule))
        : [...current, { ...dayRule(weekday), ...patch }];
    });
  }

  async function saveRules(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/admin/availability/rules", "PUT", {
        rules: weekdays.map((_, weekday) => dayRule(weekday)),
      });
      setMessage("Weekly hours saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save weekly hours.");
    }
  }

  async function blockDay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/admin/availability/exceptions", "POST", {
        date,
        isAvailable: false,
        reason: reason || null,
      });
      setDate("");
      setReason("");
      setMessage("Date blocked.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not block date.");
    }
  }

  async function removeException(exception: Exception) {
    try {
      await apiRequest(`/admin/availability/exceptions/${exception.id}`, "DELETE");
      setMessage("Date exception removed.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove exception.");
    }
  }

  return (
    <>
      <section className="admin-panel">
        <h2>Weekly availability</h2>
        <p className="muted">
          Opening periods are expressed in the configured practice timezone. Requests within these
          periods remain pending until confirmed.
        </p>
        <Message text={message} />
        <Message text={error} error />
        <form onSubmit={saveRules}>
          {weekdays.map((name, weekday) => {
            const rule = dayRule(weekday);
            return (
              <div className="admin-row" key={name}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={rule.active}
                    onChange={(event) => updateRule(weekday, { active: event.target.checked })}
                  />
                  <span>{name}</span>
                </label>
                <div className="admin-toolbar">
                  <label className="sr-only" htmlFor={`start-${weekday}`}>
                    {name} starts
                  </label>
                  <input
                    id={`start-${weekday}`}
                    type="time"
                    value={rule.startTime}
                    onChange={(event) => updateRule(weekday, { startTime: event.target.value })}
                    disabled={!rule.active}
                  />
                  <label className="sr-only" htmlFor={`end-${weekday}`}>
                    {name} ends
                  </label>
                  <input
                    id={`end-${weekday}`}
                    type="time"
                    value={rule.endTime}
                    onChange={(event) => updateRule(weekday, { endTime: event.target.value })}
                    disabled={!rule.active}
                  />
                </div>
              </div>
            );
          })}
          <button className="button button-dark" style={{ marginTop: 18 }}>
            Save weekly hours
          </button>
        </form>
      </section>
      <section className="admin-panel">
        <h2>Blocked dates</h2>
        <form className="admin-form" onSubmit={blockDay}>
          <label>
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
          <label>
            Private reason <span className="muted">(optional)</span>
            <input
              maxLength={200}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <div className="admin-form-actions">
            <button className="button button-outline">Block date</button>
          </div>
        </form>
        {exceptions.length ? (
          exceptions.map((exception) => (
            <div className="admin-row" key={exception.id}>
              <span>
                {String(exception.date).slice(0, 10)} —{" "}
                {exception.isAvailable ? "Additional hours" : "Blocked"}
                {exception.reason && <span className="muted"> · {exception.reason}</span>}
              </span>
              <button
                type="button"
                className="button button-outline"
                onClick={() => void removeException(exception)}
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <p className="muted" style={{ marginTop: 20 }}>
            No dates blocked.
          </p>
        )}
      </section>
    </>
  );
}

function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    bookingTimezone: "Africa/Nairobi",
    minimumNoticeHours: 24,
    bookingWindowDays: 60,
    whatsappNumber: siteContent.whatsapp.number,
    mpesaNumber: "",
    paymentConfirmed: false,
    practiceAddress: "",
    practiceMapUrl: "",
    cancellationPolicy: "",
    cancellationConfirmed: false,
    responseTimeText: "",
    responseTimeConfirmed: false,
    groupDuration: "",
    builderName: "",
    builderTagline: "",
    builderUrl: "",
    privacyLawfulBasis: "",
    privacyProviders: "",
    privacyRetention: "",
    privacyOdpcStatus: "",
    privacyApproved: false,
    privacyMissing: [],
    termsPaymentTerms: "",
    termsCancellationRules: "",
    termsDisputeWording: "",
    termsApproved: false,
    termsMissing: [],
    bookingLegalReady: false,
  });
  const [audit, setAudit] = useState<Audit[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [data, events] = await Promise.all([
        get<Settings>("/admin/settings"),
        get<Audit[]>("/admin/audit"),
      ]);
      setSettings((current) => ({ ...current, ...data }));
      setAudit(events);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load settings.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/admin/settings", "PUT", {
        minimumNoticeHours: settings.minimumNoticeHours,
        bookingWindowDays: settings.bookingWindowDays,
        whatsappNumber: settings.whatsappNumber,
        mpesaNumber: settings.mpesaNumber,
        paymentConfirmed: settings.paymentConfirmed,
        practiceAddress: settings.practiceAddress,
        practiceMapUrl: settings.practiceMapUrl,
        cancellationPolicy: settings.cancellationPolicy,
        cancellationConfirmed: settings.cancellationConfirmed,
        responseTimeText: settings.responseTimeText,
        responseTimeConfirmed: settings.responseTimeConfirmed,
        groupDuration: settings.groupDuration,
        builderName: settings.builderName,
        builderTagline: settings.builderTagline,
        builderUrl: settings.builderUrl,
        privacyLawfulBasis: settings.privacyLawfulBasis,
        privacyProviders: settings.privacyProviders,
        privacyRetention: settings.privacyRetention,
        privacyOdpcStatus: settings.privacyOdpcStatus,
        privacyApproved: settings.privacyApproved,
        termsPaymentTerms: settings.termsPaymentTerms,
        termsCancellationRules: settings.termsCancellationRules,
        termsDisputeWording: settings.termsDisputeWording,
        termsApproved: settings.termsApproved,
      });
      setMessage("Practice settings saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save settings.");
    }
  }

  return (
    <>
      <section className="admin-panel">
        <h2>Practice &amp; booking settings</h2>
        <p className="muted">
          Unconfirmed details stay completely hidden from the public website until you tick their
          confirmation checkbox and save.
        </p>
        <Message text={message} />
        <Message text={error} error />
        <form className="admin-form" onSubmit={save}>
          <label>
            Practice timezone
            <input value={settings.bookingTimezone} readOnly aria-readonly="true" />
          </label>
          <label>
            Minimum notice (hours)
            <input
              type="number"
              min={0}
              max={8760}
              step={1}
              value={settings.minimumNoticeHours}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  minimumNoticeHours: Number(event.target.value),
                }))
              }
            />
          </label>
          <label>
            Booking window (days)
            <input
              type="number"
              min={1}
              max={366}
              step={1}
              value={settings.bookingWindowDays}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  bookingWindowDays: Number(event.target.value),
                }))
              }
            />
          </label>
          <label>
            WhatsApp / mobile bar number
            <input
              maxLength={30}
              value={settings.whatsappNumber}
              onChange={(event) =>
                setSettings((current) => ({ ...current, whatsappNumber: event.target.value }))
              }
            />
          </label>
          <label className="full">
            Group Sessions duration <span className="muted">(blank = “Duration to be confirmed”)</span>
            <input
              maxLength={80}
              value={settings.groupDuration}
              onChange={(event) =>
                setSettings((current) => ({ ...current, groupDuration: event.target.value }))
              }
            />
          </label>

          <label className="full">
            <span>
              M-Pesa number (Send Money){" "}
              <span
                className={`admin-status-pill ${settings.paymentConfirmed ? "admin-status-confirmed" : "admin-status-pending"}`}
              >
                {settings.paymentConfirmed ? "Confirmed · Public" : "Pending · Hidden publicly"}
              </span>
            </span>
            <input
              maxLength={30}
              placeholder="Enter verified M-Pesa number before confirming"
              value={settings.mpesaNumber}
              onChange={(event) =>
                setSettings((current) => ({ ...current, mpesaNumber: event.target.value }))
              }
            />
          </label>
          <label className="checkbox-row full">
            <input
              type="checkbox"
              checked={settings.paymentConfirmed}
              onChange={(event) =>
                setSettings((current) => ({ ...current, paymentConfirmed: event.target.checked }))
              }
            />
            <span>
              Therapist has confirmed this M-Pesa number (shows “How to pay” on the Sessions page)
            </span>
          </label>

          <label className="full">
            In-person address <span className="muted">(optional — hidden until filled)</span>
            <input
              maxLength={240}
              value={settings.practiceAddress}
              onChange={(event) =>
                setSettings((current) => ({ ...current, practiceAddress: event.target.value }))
              }
            />
          </label>
          <label className="full">
            Map link (https://) <span className="muted">(optional)</span>
            <input
              maxLength={500}
              value={settings.practiceMapUrl}
              onChange={(event) =>
                setSettings((current) => ({ ...current, practiceMapUrl: event.target.value }))
              }
            />
          </label>

          <label className="full">
            Response time wording <span className="muted">(hidden until confirmed)</span>
            <input
              maxLength={200}
              value={settings.responseTimeText}
              onChange={(event) =>
                setSettings((current) => ({ ...current, responseTimeText: event.target.value }))
              }
            />
          </label>
          <label className="checkbox-row full">
            <input
              type="checkbox"
              checked={settings.responseTimeConfirmed}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  responseTimeConfirmed: event.target.checked,
                }))
              }
            />
            <span>Therapist has confirmed response time wording (show publicly)</span>
          </label>

          <label className="full">
            Cancellation / rescheduling policy <span className="muted">(hidden until confirmed)</span>
            <textarea
              rows={3}
              maxLength={600}
              value={settings.cancellationPolicy}
              onChange={(event) =>
                setSettings((current) => ({ ...current, cancellationPolicy: event.target.value }))
              }
            />
          </label>
          <label className="checkbox-row full">
            <input
              type="checkbox"
              checked={settings.cancellationConfirmed}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  cancellationConfirmed: event.target.checked,
                }))
              }
            />
            <span>Therapist has confirmed cancellation policy (show on booking page)</span>
          </label>

          <label>
            Builder credit name <span className="muted">(hidden if blank)</span>
            <input
              maxLength={80}
              value={settings.builderName}
              onChange={(event) =>
                setSettings((current) => ({ ...current, builderName: event.target.value }))
              }
            />
          </label>
          <label>
            Builder credit tagline <span className="muted">(optional)</span>
            <input
              maxLength={160}
              value={settings.builderTagline}
              onChange={(event) =>
                setSettings((current) => ({ ...current, builderTagline: event.target.value }))
              }
            />
          </label>
          <label className="full">
            Builder credit URL (https://) <span className="muted">(optional)</span>
            <input
              maxLength={300}
              value={settings.builderUrl}
              onChange={(event) =>
                setSettings((current) => ({ ...current, builderUrl: event.target.value }))
              }
            />
          </label>

          <div className="full admin-policy-section">
            <h3>
              Privacy Notice{" "}
              <span
                className={`admin-status-pill ${settings.privacyApproved ? "admin-status-confirmed" : "admin-status-pending"}`}
              >
                {settings.privacyApproved ? "Approved · Live" : "Pending confirmation"}
              </span>
            </h3>
            <p className="muted">
              Complete all 4 confirmations without placeholders before approving. Online booking
              stays paused until both Privacy Notice and Terms of Use are approved.
            </p>
            {!settings.privacyApproved && settings.privacyMissing.length > 0 && (
              <p className="form-hint">
                Still needed: {settings.privacyMissing.join(" · ")}
              </p>
            )}
          </div>
          <label className="full">
            1. Final lawful-basis wording (Kenya Data Protection Act, 2019)
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.privacyLawfulBasis}
              onChange={(event) =>
                setSettings((current) => ({ ...current, privacyLawfulBasis: event.target.value }))
              }
            />
          </label>
          <label className="full">
            2. Website host, database provider, and email service
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.privacyProviders}
              onChange={(event) =>
                setSettings((current) => ({ ...current, privacyProviders: event.target.value }))
              }
            />
          </label>
          <label className="full">
            3. Retention periods (bookings, enquiries, audit logs, backups)
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.privacyRetention}
              onChange={(event) =>
                setSettings((current) => ({ ...current, privacyRetention: event.target.value }))
              }
            />
          </label>
          <label className="full">
            4. ODPC registration status or applicable exemption
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.privacyOdpcStatus}
              onChange={(event) =>
                setSettings((current) => ({ ...current, privacyOdpcStatus: event.target.value }))
              }
            />
          </label>
          <label className="checkbox-row full">
            <input
              type="checkbox"
              checked={settings.privacyApproved}
              onChange={(event) =>
                setSettings((current) => ({ ...current, privacyApproved: event.target.checked }))
              }
            />
            <span>Approve and publish the Privacy Notice</span>
          </label>

          <div className="full admin-policy-section">
            <h3>
              Terms of Use{" "}
              <span
                className={`admin-status-pill ${settings.termsApproved ? "admin-status-confirmed" : "admin-status-pending"}`}
              >
                {settings.termsApproved ? "Approved · Live" : "Pending confirmation"}
              </span>
            </h3>
            <p className="muted">
              Complete all 3 confirmations without placeholders before approving.
            </p>
            {!settings.termsApproved && settings.termsMissing.length > 0 && (
              <p className="form-hint">
                Still needed: {settings.termsMissing.join(" · ")}
              </p>
            )}
          </div>
          <label className="full">
            1. Payment timing and accepted methods
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.termsPaymentTerms}
              onChange={(event) =>
                setSettings((current) => ({ ...current, termsPaymentTerms: event.target.value }))
              }
            />
          </label>
          <label className="full">
            2. Late-arrival, missed-session, and refund rules
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.termsCancellationRules}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  termsCancellationRules: event.target.value,
                }))
              }
            />
          </label>
          <label className="full">
            3. Dispute-resolution wording
            <textarea
              rows={2}
              maxLength={1500}
              value={settings.termsDisputeWording}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  termsDisputeWording: event.target.value,
                }))
              }
            />
          </label>
          <label className="checkbox-row full">
            <input
              type="checkbox"
              checked={settings.termsApproved}
              onChange={(event) =>
                setSettings((current) => ({ ...current, termsApproved: event.target.checked }))
              }
            />
            <span>Approve and publish the Terms of Use</span>
          </label>

          <div className="full admin-policy-section">
            <h3>Other pending items (hidden from public until confirmed)</h3>
            <ul className="muted" style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              <li>Professional registration details (not shown publicly)</li>
              <li>Group Sessions schedule, size, topic &amp; duration</li>
              <li>Holiday / closure dates (manage under Availability)</li>
              <li>Minimum notice ({settings.minimumNoticeHours} hrs) &amp; booking window ({settings.bookingWindowDays} days)</li>
              <li>Cancellation policy &amp; response time wording</li>
              <li>Self-hosted font files (optional)</li>
              <li>Draft journal article: “Understanding anxiety” (manage under Journal)</li>
            </ul>
          </div>

          <div className="admin-form-actions">
            <button className="button button-dark">Save settings</button>
          </div>
        </form>
      </section>
      <section className="admin-panel">
        <h2>Recent audit events</h2>
        {audit.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Administrator</th>
                  <th>Action</th>
                  <th>Record</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((event) => (
                  <tr key={event.id}>
                    <td>{new Date(event.createdAt).toLocaleString()}</td>
                    <td>{event.actor.email}</td>
                    <td>{event.action}</td>
                    <td>
                      {event.targetType} · {event.targetId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No admin changes recorded yet.</p>
        )}
      </section>
    </>
  );
}
