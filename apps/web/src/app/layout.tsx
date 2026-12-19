import type { Metadata, Viewport } from "next";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { publicLinks } from "@/lib/content";
import { buildPracticeJsonLd, getSiteUrl, isProductionIndexing } from "@/lib/seo";
import { siteContent } from "@sheba/shared";
import "./globals.css";

export const dynamic = "force-dynamic";

const displayName = siteContent.identity.name.value;

const themeInitScript = `(function(){try{var s=localStorage.getItem("shebawells-theme");var t=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;}catch(e){}})();`;

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const allowIndex = isProductionIndexing();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${displayName} — Therapy & Counselling in Nairobi, Kenya`,
      template: `%s | ${displayName}`,
    },
    description:
      "Calm, confidential individual (60 min) and couples (2 hr) therapy and counselling in Nairobi, Kenya — in person or online, in English or Kiswahili.",
    robots: {
      index: allowIndex,
      follow: allowIndex,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f5ef",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const links = publicLinks();
  const jsonLd = buildPracticeJsonLd();
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Source+Sans+3:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Navigation displayName={displayName} showServices={links.services} showJournal={links.journal} showBooking={links.booking} />
        <main id="main-content">{children}</main>
        <Footer displayName={displayName} links={links} />
      </body>
    </html>
  );
}
