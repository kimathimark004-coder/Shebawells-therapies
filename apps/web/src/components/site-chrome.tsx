"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { MobileActions } from "@/components/mobile-actions";

type VisibleLinks = {
  services: boolean;
  journal: boolean;
  booking: boolean;
  privacy: boolean;
  terms: boolean;
};

type BuilderCredit = {
  name: string | null;
  tagline: string | null;
  url: string | null;
};

export function SiteChrome({
  displayName,
  links,
  whatsappNumber,
  builder,
  children,
}: {
  displayName: string;
  links: VisibleLinks;
  whatsappNumber: string;
  builder: BuilderCredit;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isReview = pathname.startsWith("/review");

  useEffect(() => {
    const cls = "has-mobile-bar";
    if (!isAdmin && !isReview) {
      document.body.classList.add(cls);
    } else {
      document.body.classList.remove(cls);
    }
    return () => document.body.classList.remove(cls);
  }, [isAdmin, isReview]);

  if (isAdmin) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navigation
        displayName={displayName}
        showServices={links.services}
        showJournal={links.journal}
        showBooking={links.booking}
      />
      <main id="main-content">{children}</main>
      <Footer displayName={displayName} links={links} builder={builder} />
      <MobileActions whatsappNumber={whatsappNumber} showBooking={links.booking} />
    </>
  );
}
