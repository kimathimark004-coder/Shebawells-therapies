import type { Metadata, Viewport } from "next";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { publicLinks } from "@/lib/content";
import { siteContent } from "@sheba/shared";
import "./globals.css";

export const dynamic = "force-dynamic";
const displayName = siteContent.identity.name.value;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { default: displayName, template: `%s | ${displayName}` },
    description: `Private 60-minute therapy sessions, in person and online in ${siteContent.identity.location.value}.`,
    robots: {
      index: process.env.DEPLOYMENT_ENV === "production",
      follow: process.env.DEPLOYMENT_ENV === "production",
    },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f5ef" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const links = publicLinks();
  return (
    <html lang="en" data-theme="light">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Navigation displayName={displayName} showServices={links.services} showJournal={links.journal} showBooking={links.booking} />
        <main id="main-content">{children}</main>
        <Footer displayName={displayName} links={links} />
      </body>
    </html>
  );
}
