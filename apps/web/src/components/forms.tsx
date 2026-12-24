"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { siteContent, toWhatsappDigits } from "@sheba/shared";
import { apiGetClient, apiRequest, formatDateOnly } from "@/lib/api";
import { SiteMessage } from "@/components/site-message";

export function ContactForm({
  privacyDraft = false,
  initialTopic = "",
  responseTimeText = null,
}: {
  privacyDraft?: boolean;
  initialTopic?: string;
  responseTimeText?: string | null;
}) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState(initialTopic);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    try {
      await apiRequest("/contact", "POST", {
        name: form.get("name"),
        email: form.get("email"),
        topic: topic || undefined,
        message: form.get("message"),
        privacyAccepted: form.get("privacyAccepted") === "on",
        website: String(form.get("website") || ""),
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
      <div
        className="success-panel success-panel-inline"
        role="status"
        aria-live="polite"
        tabIndex={-1}
        ref={successRef}
      >
        <span className="success-icon" aria-hidden="true">✓</span>
        <h2>Thank you for reaching out.</h2>
        <p>
          {responseTimeText ||
            "Your message has been received. We will respond using the contact details you shared."}
        </p>
        <div className="hero-actions" style={{ justifyContent: "center", marginTop: 22 }}>
          <Link className="button button-forest" href="/">
            Return home <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button type="button" className="button button-outline" onClick={() => setSent(false)}>
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate={false}>
      <div className="honeypot-field" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label>
        Topic <span className="muted">(optional)</span>
        <select name="topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
          <option value="">General enquiry</option>
          {siteContent.services.map((service) => (
            <option key={service.value.slug} value={service.value.name}>
              {service.value.name}
            </option>
          ))}
        </select>
      </label>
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
        <textarea
          name="message"
          rows={5}
          minLength={10}
          maxLength={2000}
          required
          aria-describedby="contact-privacy"
        />
      </label>
      <label className="checkbox-row">
        <input
          name="privacyAccepted"
          type="checkbox"
          required
          aria-describedby="contact-privacy"
        />
        <span>
          {privacyDraft ? (
            <>
              I understand the{" "}
              <Link href="/privacy">privacy notice</Link>{" "}
              is being finalised and agree my details may be used solely to respond to this enquiry.
            </>
          ) : (
            <>
              I have read the{" "}
              <Link href="/privacy">privacy notice</Link>{" "}
              and agree my information may be used to respond to this enquiry.
            </>
          )}
        </span>
      </label>
      <p id="contact-privacy" className="form-hint">
        Please do not include detailed health information here. We will talk about that together in
        private.
      </p>
      {error && <SiteMessage variant="error">{error}</SiteMessage>}
      <button type="submit" className="button button-forest" disabled={busy}>
        {busy ? "Sending…" : "Send enquiry"} <ArrowUpRight size={15} aria-hidden="true" />
      </button>
    </form>
  );
}

export function BookingFlow({
  services,
  initialSlug,
  serviceUnavailable = false,
  initialTimezone = "Africa/Nairobi",
  whatsappNumber = siteContent.contact.publicDetails.value.phones[0],
  bookingLegalReady = false,
  privacyApproved = false,
  termsApproved = false,
}: {
  services: Array<{
    id: string;
    name: string;
    slug: string;
    summary: string;
    durationMinutes: number;
  }>;
  initialSlug?: string;
  serviceUnavailable?: boolean;
  initialTimezone?: string;
  whatsappNumber?: string;
  bookingLegalReady?: boolean;
  privacyApproved?: boolean;
  termsApproved?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState(
    () => services.find((service) => service.slug === initialSlug)?.id || "",
  );
  const [date, setDate] = useState("");
  const [timezone, setTimezone] = useState(initialTimezone);
  const [slots, setSlots] = useState<
    Array<{ startsAt: string; localTime: string; timezone: string }>
  >([]);
  const [hasConfiguredHours, setHasConfiguredHours] = useState<boolean>(true);
  const [chosen, setChosen] = useState("");
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    note: "",
    privacyAccepted: false,
    website: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
  const minDate = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  const selectedService = services.find((service) => service.id === serviceId);
  const waDigits = toWhatsappDigits(whatsappNumber);
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    "Hello, I would like to request a therapy session with Shebawells Therapies.",
  )}`;

  function collectDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setDetails({
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      phone: String(form.get("phone") || ""),
      note: String(form.get("note") || ""),
      privacyAccepted: form.get("privacyAccepted") === "on",
      website: String(form.get("website") || ""),
    });
    setError("");
    setStep(4);
  }

  async function fetchSlotsFor(selectedServiceId: string, selectedDate: string) {
    return apiGetClient<{
      timezone: string;
      hasConfiguredHours?: boolean;
      slots: typeof slots;
    }>(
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
      setHasConfiguredHours(data.hasConfiguredHours !== false);
      setSlots(data.slots);
      setChosen("");
      setStep(2);
    } catch {
      setError(
        "We could not check open times right now. Please try again in a moment, or reach out by phone, WhatsApp, or the enquiry form.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest() {
    setError("");
    setBusy(true);
    try {
      if (!idempotencyKey.current) {
        idempotencyKey.current = crypto.randomUUID();
      }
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
          website: details.website || "",
        },
        idempotencyKey.current,
      );
      router.push(`/booking/confirmation?reference=${encodeURIComponent(booking.reference)}`);
    } catch (reason) {
      const message =
        reason instanceof Error && reason.message
          ? reason.message
          : "We could not send your request. Please try again.";
      setError(message);
      if (message.includes("no longer available") || message.includes("just reserved")) {
        idempotencyKey.current = null;
        try {
          const refreshed = await fetchSlotsFor(serviceId, date);
          setSlots(refreshed.slots);
          setChosen("");
        } catch {
          // Keep current step error message visible if refresh fails.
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
          {!bookingLegalReady ? (
            <div className="booking-empty">
              <SiteMessage variant="info">
                <p>
                  Online booking is paused while our{" "}
                  <Link href="/privacy">
                    privacy notice{!privacyApproved ? " (being finalised)" : ""}
                  </Link>{" "}
                  and{" "}
                  <Link href="/terms">
                    terms of use{!termsApproved ? " (being finalised)" : ""}
                  </Link>{" "}
                  are approved. In the meantime, please send an enquiry, message us on WhatsApp, or{" "}
                  <a href={`tel:${whatsappNumber.replace(/\s/g, "")}`}>call us</a>.
                </p>
              </SiteMessage>
              <div className="button-row">
                <Link className="button button-forest" href="/contact">
                  Send an enquiry <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                {waDigits && (
                  <a
                    className="button button-outline"
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ) : services.length === 0 ? (
            <div className="booking-empty">
              <SiteMessage variant={serviceUnavailable ? "caution" : "info"}>
                {serviceUnavailable ? (
                  <p>
                    Online booking is temporarily unavailable right now. Please use the enquiry
                    form, message us on WhatsApp, or <a href={`tel:${whatsappNumber.replace(/\s/g, "")}`}>call us</a>.
                  </p>
                ) : (
                  <p>
                    Online booking opens soon. In the meantime, you can reach us through the
                    enquiry form, on WhatsApp, or <a href={`tel:${whatsappNumber.replace(/\s/g, "")}`}>call us</a>.
                  </p>
                )}
              </SiteMessage>
              <div className="button-row">
                <Link className="button button-forest" href="/contact">
                  Send an enquiry <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                {waDigits && (
                  <a
                    className="button button-outline"
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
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
                      {service.name} ·{" "}
                      {service.durationMinutes === 120
                        ? "2 hours (KSh 6,000)"
                        : `${service.durationMinutes} min (KSh 3,000)`}
                    </option>
                  ))}
                </select>
              </label>
              {selectedService && <p className="form-hint">{selectedService.summary}</p>}
              <p className="form-hint">
                Interested in Group Sessions?{" "}
                <Link className="text-link" href="/contact?service=group-sessions">
                  Contact us for dates and fees <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </p>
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
              <p className="form-hint">Times are shown in {timezone}.</p>
              {error && <SiteMessage variant="error">{error}</SiteMessage>}
              <button
                type="button"
                className="button button-forest"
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
          <p>
            Times shown in {timezone} for {formatDateOnly(date, timezone)}.
          </p>
          {error && <SiteMessage variant="error">{error}</SiteMessage>}
          {slots.length === 0 ? (
            <div className="booking-empty">
              <SiteMessage variant="info">
                {!hasConfiguredHours ? (
                  <p>
                    Online booking opens soon while session hours are being finalised. Please send
                    an enquiry, message us on WhatsApp, or <a href={`tel:${whatsappNumber.replace(/\s/g, "")}`}>call us</a>.
                  </p>
                ) : (
                  <p>
                    No appointment times are open on this day. Please choose another date or reach
                    out directly.
                  </p>
                )}
              </SiteMessage>
              <div className="button-row">
                <button type="button" className="button button-outline" onClick={() => setStep(1)}>
                  Choose another date
                </button>
                <Link className="button button-forest" href="/contact">
                  Send an enquiry <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                {waDigits && (
                  <a
                    className="button button-outline"
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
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
                  onClick={() => {
                    if (chosen !== slot.startsAt) idempotencyKey.current = null;
                    setChosen(slot.startsAt);
                  }}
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
              <button
                type="button"
                className="button button-forest"
                disabled={!chosen}
                onClick={() => setStep(3)}
              >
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
            {selectedService?.name} · {formatDateOnly(date, timezone)} at{" "}
            {slots.find((slot) => slot.startsAt === chosen)?.localTime} ({timezone})
          </p>
          <div className="honeypot-field" aria-hidden="true">
            <label htmlFor="booking-website">Leave this field empty</label>
            <input
              id="booking-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              defaultValue={details.website}
            />
          </div>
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
            Please do not share detailed health information here. We will talk about that together
            in private.
          </p>
          <label className="checkbox-row">
            <input
              name="privacyAccepted"
              type="checkbox"
              checked={details.privacyAccepted}
              onChange={(event) =>
                setDetails({ ...details, privacyAccepted: event.target.checked })
              }
              required
            />
            <span>
              I have read the{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer">
                privacy notice
              </a>{" "}
              and{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer">
                terms of use
              </a>
              . I understand this is a request, not a confirmed appointment.
            </span>
          </label>
          {error && <SiteMessage variant="error">{error}</SiteMessage>}
          <div className="button-row">
            <button type="button" className="button button-outline" onClick={() => setStep(2)}>
              Back
            </button>
            <button type="submit" className="button button-forest">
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
            <p>
              <strong>Service:</strong> {selectedService?.name} ·{" "}
              {selectedService?.durationMinutes === 120
                ? "2 hours"
                : `${selectedService?.durationMinutes} min`}
            </p>
            <p>
              <strong>Date and time:</strong> {formatDateOnly(date, timezone)} at{" "}
              {slots.find((slot) => slot.startsAt === chosen)?.localTime} ({timezone})
            </p>
            <p>
              <strong>Name:</strong> {details.name}
            </p>
            <p>
              <strong>Email:</strong> {details.email}
            </p>
            {details.phone && (
              <p>
                <strong>Phone:</strong> {details.phone}
              </p>
            )}
            {details.note && (
              <p>
                <strong>Practical note:</strong> {details.note}
              </p>
            )}
          </div>
          <p className="form-hint">
            This is a request only. Your appointment stays pending until confirmed directly with
            you.
          </p>
          {error && <SiteMessage variant="error">{error}</SiteMessage>}
          <div className="button-row">
            <button type="button" className="button button-outline" onClick={() => setStep(3)}>
              Back to details
            </button>
            <button
              type="button"
              className="button button-forest"
              onClick={submitRequest}
              disabled={busy}
            >
              {busy ? "Sending request…" : "Request appointment"}{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
