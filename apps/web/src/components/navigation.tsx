"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { siteContent } from "@sheba/shared";

type NavigationProps = {
  displayName: string;
  showServices: boolean;
  showJournal: boolean;
  showBooking: boolean;
};

export function Navigation({
  displayName,
  showServices,
  showJournal,
  showBooking,
}: NavigationProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const links = [
    { href: "/about", label: "Our approach" },
    ...(showServices ? [{ href: "/services", label: "Sessions" }] : []),
    ...(showJournal ? [{ href: "/journal", label: "Journal" }] : []),
    { href: "/contact", label: "Contact" },
  ];

  const isCurrent = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="site-header">
      <div className="container nav-inner">
        <Link className="wordmark" href="/" aria-label={`${displayName}, home`}>
          <span className="wordmark-badge" aria-hidden="true">
            <Image
              className="wordmark-symbol"
              src={siteContent.brandAssets.logoMark.value}
              width={45}
              height={40}
              alt=""
              priority
            />
          </span>
          <span>{displayName}</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              aria-current={isCurrent(link.href) ? "page" : undefined}
              href={link.href}
            >
              {link.label}
            </Link>
          ))}
          <ThemeToggle />
          {showBooking && (
            <Link className="button button-dark nav-book" href="/booking">
              Request a session <span aria-hidden="true">↗</span>
            </Link>
          )}
        </nav>
        <div className="mobile-controls">
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav
        id="mobile-menu"
        className={`mobile-nav ${open ? "is-open" : ""}`}
        aria-label="Mobile navigation"
        hidden={!open}
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent(link.href) ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
        {showBooking && (
          <Link
            className="button button-dark"
            href="/booking"
            onClick={() => setOpen(false)}
          >
            Request a session <span aria-hidden="true">↗</span>
          </Link>
        )}
      </nav>
    </header>
  );
}
