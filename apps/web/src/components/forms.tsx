"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, apiGetClient, apiRequest, formatDateOnly } from "@/lib/api";
import { siteContent } from "@sheba/shared";
export function ContactForm({ privacyDraft }: { privacyDraft: boolean }) {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await apiRequest("/contact", "POST", {
        name: form.get("name"),
        email: form.get("email"),
        message: form.get("message"),
        privacyAccepted: form.get("privacyAccepted") === "on",
      });
      setSent(true);
      formElement.reset();
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message && !reason.message.startsWith("Request failed")
          ? reason.message
          : "We could not send your message. Please check your details and try again, or call the practice.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="success-panel success-panel-inline" role="status" tabIndex={-1} ref={successRef}>
        <span className="success-icon" aria-hidden="true">✓</span>
        <h2>Thank you for reaching out.</h2>
        <p>{siteContent.contact.responseTime.value}</p>
        <div className="hero-actions" style={{ justifyContent: "center", marginTop: 22 }}>
          <Link className="button button-dark" href="/">
            Return home <span aria-hidden="true">↗</span>
          </Link>
          <button type="button" className="button button-outline" onClick={() => setSent(false)}>
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label>
        Your name
        <input name="name" autoComplete="name" minLength={2} maxLength={100} required />
      </label>
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" maxLength={254} required />
      </label>
      <label>
        Your message
        <textarea name="message" rows={5} minLength={10} maxLength={2000} required aria-describedby="contact-privacy" />
      </label>
      <label className="checkbox-row">
        <input name="privacyAccepted" type="checkbox" required aria-describedby="contact-privacy" />
        <span>
          I have read the <Link href="/privacy">{privacyDraft ? "privacy notice (draft)" : "privacy notice"}</Link> and agree my information may be used to respond to this enquiry.
        </span>
      </label>
      <p id="contact-privacy" className="form-hint">
        Please do not include detailed health information here. We will talk about that together in private.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="button button-dark" disabled={busy}>
        {busy ? "Sending…" : "Send enquiry"} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}

export function BookingFlow({
  services,
  initialSlug,
  serviceUnavailable = false,
  initialTimezone = "Etc/UTC",
}: {
  services: Array<{ id: string; name: string; slug: string; summary: string; durationMinutes: number }>;
  initialSlug?: string;
  serviceUnavailable?: boolean;
  initialTimezone?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState(() => services.find((service) => service.slug === initialSlug)?.id || "");
  const [date, setDate] = useState("");
  const [timezone, setTimezone] = useState(initialTimezone);
  const [slots, setSlots] = useState<Array<{ startsAt: string; localTime: string; timezone: string }>>([]);
  const [chosen, setChosen] = useState("");
  const [details, setDetails] = useState({ name: "", email: "", phone: "", note: "", privacyAccepted: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
  const minDate = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());

  const selectedService = services.find((service) => service.id === serviceId);

  function collectDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setDetails({
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      phone: String(form.get("phone") || ""),
      note: String(form.get("note") || ""),
      privacyAccepted: form.get("privacyAccepted") === "on",
    });
    setError("");
    setStep(4);
  }

  async function fetchSlotsFor(selectedServiceId: string, selectedDate: string) {
    return apiGetClient<{ timezone: string; slots: typeof slots }>(
      `/availability?serviceId=${encodeURIComponent(selectedServiceId)}&date=${encodeURIComponent(selectedDate)}`,
      { credentials: "omit" },
    );
  }

  async function loadSlots() {
    setError("");
    setBusy(true);
    try {
      const data = await fetchSlotsFor(serviceId, date);
      setTimezone(data.timezone);
      setSlots(data.slots);
      setChosen("");
      setStep(2);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not retrieve available times.");
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest() {
    setError("");
    setBusy(true);
    try {
      const booking = await apiRequest<{ reference: string; status: string }>(
        "/bookings",
        "POST",
        {
          serviceId,
          startsAt: chosen,
          clientName: details.name,
          clientEmail: details.email,
          clientPhone: details.phone || undefined,
          logisticalNote: details.note || undefined,
          privacyAccepted: details.privacyAccepted,
        },
        idempotencyKey.current || (idempotencyKey.current = crypto.randomUUID()),
      );
      router.push(`/booking/confirmation?reference=${encodeURIComponent(booking.reference)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not submit your request. Please try again.");
      const isSlotConflict = reason instanceof ApiError && reason.status === 409;
      if (isSlotConflict) {
        idempotencyKey.current = null;
        try {
          const refreshed = await fetchSlotsFor(serviceId, date);
          setSlots(refreshed.slots);
          setChosen("");
        } catch {
          // Keep current step error message if refresh fails.
        }
        setStep(2);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="booking-shell" aria-label="Session request steps">
      <ol className="booking-progress" aria-label={`Step ${step} of 4`}>
        {["Service & date", "Choose a time", "Your details", "Review"].map((item, index) => (
          <li
            key={item}
            className={index + 1 <= step ? "active" : ""}
            aria-current={index + 1 === step ? "step" : undefined}
          >
            <span>{index + 1}</span>
            {item}
          </li>
        ))}
      </ol>
      {step === 1 && (
        <div className="booking-step">
          <span className="eyebrow">01 / Appointment</span>
          <h2>Choose a service and a day.</h2>
          {services.length === 0 ? (
            <div className="empty-panel">
              <p role={serviceUnavailable ? "alert" : undefined}>
                {serviceUnavailable
                  ? "Booking is temporarily unavailable. Please try again later or reach out by phone or email."
                  : "Appointment options are being prepared. Please check back soon or reach out by phone or email."}
              </p>
              <div style={{ marginTop: 16 }}>
                <Link className="text-link" href="/contact">
                  Contact the practice <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <label>
                Service
                <select
                  value={serviceId}
                  onChange={(event) => {
                    setServiceId(event.target.value);
                    setSlots([]);
                    setChosen("");
                    idempotencyKey.current = null;
                    setError("");
                  }}
                  required
                >
                  <option value="">Choose an option</option>
                  {services.map((service) => (
                    <option value={service.id} key={service.id}>
                      {service.name} · {service.durationMinutes === 120 ? "2 hours" : `${service.durationMinutes} min`}
                    </option>
                  ))}
                </select>
              </label>
              {selectedService && <p className="form-hint">{selectedService.summary}</p>}
              <label>
                Preferred date
                <input
                  type="date"
                  min={minDate}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setSlots([]);
                    setChosen("");
                    setError("");
                  }}
                  required
                />
              </label>
              <p className="form-hint">Times are shown in {timezone} and verified again when you submit.</p>
              {error && <p role="alert" className="form-error">{error}</p>}
              <button
                type="button"
                className="button button-dark"
                onClick={loadSlots}
                disabled={!serviceId || !date || busy}
              >
                {busy ? "Checking times…" : "See available times"} <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>
      )}
      {step === 2 && (
        <div className="booking-step">
          <span className="eyebrow">02 / Appointment</span>
          <h2>Choose a time.</h2>
          <p>Times shown in {timezone} for {formatDateOnly(date, timezone)}.</p>
          {error && <p role="alert" className="form-error">{error}</p>}
          {slots.length === 0 ? (
            <div className="empty-panel">
              <p>No appointment times are available on this day. Please try another date or contact the practice.</p>
              <div className="button-row" style={{ marginTop: 18 }}>
                <button type="button" className="button button-outline" onClick={() => setStep(1)}>
                  Choose another date
                </button>
                <Link className="text-link" href="/contact">
                  Contact the practice <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="slot-grid" role="group" aria-label="Available appointment times">
              {slots.map((slot) => (
                <button
                  key={slot.startsAt}
                  type="button"
                  className={`slot-option ${chosen === slot.startsAt ? "selected" : ""}`}
                  aria-pressed={chosen === slot.startsAt}
                  onClick={() => { if (chosen !== slot.startsAt) idempotencyKey.current = null; setChosen(slot.startsAt); }}
                >
                  {slot.localTime}
                </button>
              ))}
            </div>
          )}
          {slots.length > 0 && (
            <div className="button-row">
              <button type="button" className="button button-outline" onClick={() => setStep(1)}>
                Back
              </button>
              <button type="button" className="button button-dark" disabled={!chosen} onClick={() => setStep(3)}>
                Continue <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>
      )}
      {step === 3 && (
        <form className="booking-step" onSubmit={collectDetails}>
          <span className="eyebrow">03 / Your details</span>
          <h2>Who should we contact?</h2>
          <p className="booking-summary">
            {selectedService?.name} · {formatDateOnly(date, timezone)} at {slots.find((slot) => slot.startsAt === chosen)?.localTime} ({timezone})
          </p>
          <label>
            Your name
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={100}
              value={details.name}
              onChange={(event) => setDetails({ ...details, name: event.target.value })}
              required
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={details.email}
              onChange={(event) => setDetails({ ...details, email: event.target.value })}
              required
            />
          </label>
          <label>
            Phone number <span className="muted">(optional)</span>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={40}
              value={details.phone}
              onChange={(event) => setDetails({ ...details, phone: event.target.value })}
            />
          </label>
          <label>
            Practical note <span className="muted">(optional)</span>
            <textarea
              name="note"
              rows={3}
              maxLength={300}
              value={details.note}
              onChange={(event) => setDetails({ ...details, note: event.target.value })}
              aria-describedby="booking-privacy-hint"
            />
          </label>
          <p id="booking-privacy-hint" className="form-hint">
            Please do not share detailed health information here. We will talk about that together in private.
          </p>
          <label className="checkbox-row">
            <input
              name="privacyAccepted"
              type="checkbox"
              checked={details.privacyAccepted}
              onChange={(event) => setDetails({ ...details, privacyAccepted: event.target.checked })}
              required
            />
            <span>
              I have read the <a href="/privacy" target="_blank" rel="noopener noreferrer">privacy notice</a>. I understand this is a request, not a confirmed appointment.
            </span>
          </label>
          {error && <p role="alert" className="form-error">{error}</p>}
          <div className="button-row">
            <button type="button" className="button button-outline" onClick={() => setStep(2)}>
              Back
            </button>
            <button type="submit" className="button button-dark">
              Review request <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}
      {step === 4 && (
        <div className="booking-step">
          <span className="eyebrow">04 / Review</span>
          <h2>Review your request.</h2>
          <div className="booking-summary">
            <p><strong>Service:</strong> {selectedService?.name} · {selectedService?.durationMinutes === 120 ? "2 hours" : `${selectedService?.durationMinutes} min`}</p>
            <p><strong>Date and time:</strong> {formatDateOnly(date, timezone)} at {slots.find((slot) => slot.startsAt === chosen)?.localTime} ({timezone})</p>
            <p><strong>Name:</strong> {details.name}</p>
            <p><strong>Email:</strong> {details.email}</p>
            {details.phone && <p><strong>Phone:</strong> {details.phone}</p>}
            {details.note && <p><strong>Practical note:</strong> {details.note}</p>}
          </div>
          <p className="form-hint">This is a request only. The appointment is pending until the practice contacts you.</p>
          {error && <p role="alert" className="form-error">{error}</p>}
          <div className="button-row">
            <button type="button" className="button button-outline" onClick={() => setStep(3)}>
              Back to details
            </button>
            <button type="button" className="button button-dark" onClick={submitRequest} disabled={busy}>
              {busy ? "Sending request…" : "Request appointment"} <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
