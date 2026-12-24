"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { toWhatsappDigits } from "@sheba/shared";

export function MobileActions({
  whatsappNumber,
  showBooking,
}: {
  whatsappNumber: string;
  showBooking: boolean;
}) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/review")) {
    return null;
  }

  const digits = toWhatsappDigits(whatsappNumber);
  const onBookingPage = pathname.startsWith("/booking");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hello, I would like to enquire about a therapy session with Shebawells Therapies.",
  )}`;

  return (
    <>
      {digits && !onBookingPage && (
        <a
          className={showBooking ? "whatsapp-fab" : "whatsapp-fab whatsapp-fab-low"}
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Message Shebawells Therapies on WhatsApp (opens in a new tab)"
        >
          <MessageCircle size={24} aria-hidden="true" />
        </a>
      )}
      {showBooking && !onBookingPage && (
        <div className="mobile-sticky-cta" role="region" aria-label="Quick booking">
          <a
            className="mobile-sticky-call"
            href={`tel:${whatsappNumber.replace(/[^\d+]/g, "")}`}
          >
            Call us
          </a>
          <Link className="button button-forest mobile-sticky-book" href="/booking">
            Request a session <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}
    </>
  );
}
