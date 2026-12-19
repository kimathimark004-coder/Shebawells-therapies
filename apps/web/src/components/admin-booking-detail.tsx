"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiGetClient, apiRequest, formatDateTime } from "@/lib/api";

type Detail = {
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
  history: Array<{ action: string; metadata: { from?: string; to?: string } | null; createdAt: string; actor: { email: string } }>;
};

export function AdminBookingDetail({ id }: { id: string }) {
  const [booking, setBooking] = useState<Detail | null>(null);
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGetClient<Detail>(`/admin/bookings/${encodeURIComponent(id)}`);
      setBooking(data);
      setNotes(data.adminNotes || "");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load appointment.");
    }
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function saveNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await apiRequest(`/admin/bookings/${id}/notes`, "PATCH", { adminNotes: notes });
      setMessage("Private notes saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save private notes.");
    } finally {
      setBusy(false);
    }
  }

  async function transition(status: string) {
    if (busy) return;
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await apiRequest(`/admin/bookings/${id}`, "PATCH", { status });
      setConfirmCancel(false);
      setMessage(`Appointment ${status.toLowerCase()}.`);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <Link className="text-link" href="/admin/bookings">← Back to appointments</Link>
      {error && <p className="admin-message error" role="alert">{error}</p>}
      {message && <p className="admin-message" role="status">{message}</p>}
      {!booking && !error ? (
        <p className="muted" role="status">Loading appointment…</p>
      ) : booking && (
        <>
          <div className="admin-row">
            <div>
              <span className="eyebrow">{booking.reference}</span>
              <h2>{booking.clientName}</h2>
            </div>
            <span className={`status-tag status-${booking.status.toLowerCase()}`}>{booking.status}</span>
          </div>
          <div className="process-grid">
            <div>
              <span className="eyebrow">Appointment</span>
              <p>{formatDateTime(booking.startAt, booking.timezone)}<br />{booking.service.name} · {booking.service.durationMinutes} minutes</p>
            </div>
            <div>
              <span className="eyebrow">Contact</span>
              <p>
                <a href={`mailto:${booking.clientEmail}`}>{booking.clientEmail}</a>
                {booking.clientPhone && <><br /><a href={`tel:${booking.clientPhone.replace(/\s/g, "")}`}>{booking.clientPhone}</a></>}
              </p>
            </div>
            <div>
              <span className="eyebrow">Practical note</span>
              <p>{booking.logisticalNote || "No practical note provided."}</p>
            </div>
          </div>
          {(booking.status === "PENDING" || booking.status === "CONFIRMED") && (
            <div className="admin-toolbar">
              {booking.status === "PENDING" && (
                <button type="button" className="button button-dark" disabled={busy} onClick={() => void transition("CONFIRMED")}>
                  {busy ? "Updating…" : "Confirm request"}
                </button>
              )}
              {booking.status === "CONFIRMED" && (
                <button type="button" className="button button-dark" disabled={busy} onClick={() => void transition("COMPLETED")}>
                  {busy ? "Updating…" : "Mark completed"}
                </button>
              )}
              {confirmCancel ? (
                <>
                  <button type="button" className="button button-dark" disabled={busy} onClick={() => void transition("CANCELLED")}>
                    {busy ? "Cancelling…" : "Yes, cancel appointment"}
                  </button>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => setConfirmCancel(false)}>
                    Keep appointment
                  </button>
                </>
              ) : (
                <button type="button" className="button button-outline" disabled={busy} onClick={() => setConfirmCancel(true)}>
                  {booking.status === "PENDING" ? "Cancel request" : "Cancel appointment"}
                </button>
              )}
            </div>
          )}
          <h3>Private administrator notes</h3>
          <form className="form-stack" onSubmit={saveNotes}>
            <label>
              Visible to administrators only
              <textarea rows={4} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <button type="submit" className="button button-outline" disabled={busy} style={{ alignSelf: "start" }}>
              {busy ? "Saving…" : "Save private notes"}
            </button>
          </form>
          <h3>Status history</h3>
          {booking.history.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>When</th><th>Changed by</th><th>Event</th></tr>
                </thead>
                <tbody>
                  {booking.history.map((item, index) => (
                    <tr key={`${item.createdAt}-${index}`}>
                      <td>{formatDateTime(item.createdAt, booking.timezone)}</td>
                      <td>{item.actor.email}</td>
                      <td>{item.metadata?.from && item.metadata?.to ? `${item.metadata.from.toLowerCase()} → ${item.metadata.to.toLowerCase()}` : item.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">No administrator status changes recorded.</p>
          )}
        </>
      )}
    </section>
  );
}
