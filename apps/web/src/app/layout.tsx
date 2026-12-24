import type { Metadata, Viewport } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { publicLinks } from "@/lib/content";
import { getPublicReviews, getPublicSettings } from "@/lib/settings";
import { buildPracticeJsonLd, getSiteUrl, isProductionIndexing } from "@/lib/seo";
import { siteContent } from "@sheba/shared";
import "./globals.css";

export const dynamic = "force-dynamic";

const displayName = siteContent.identity.name.value;

// Cream/light theme is ALWAYS the default for first-time visitors unless they explicitly toggle dark.
const themeInitScript = `(function(){try{var s=localStorage.getItem("shebawells-theme");var t=s==="dark"?"dark":"light";document.documentElement.dataset.theme=t;}catch(e){}})();`;

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const allowIndex = isProductionIndexing();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${displayName} | Counselling & Therapy in Nairobi`,
      template: `%s | ${displayName}`,
    },
    description:
      "Counselling and therapy in Nairobi, Kenya with Dorcas Marangu. Individual and couples counselling, trauma, grief, adolescent counselling, and online therapy across Kenya.",
    manifest: "/site.webmanifest",
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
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
  themeColor: "#10211a",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const links = publicLinks();
  const settings = await getPublicSettings();
  const reviews = await getPublicReviews();
  const jsonLd = buildPracticeJsonLd(reviews.count > 0 ? reviews : undefined);

  return (
    <html lang="en" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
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
        <SiteChrome
          displayName={displayName}
          links={links}
          whatsappNumber={settings.whatsappNumber}
          builder={{
            name: settings.builderName,
            tagline: settings.builderTagline,
            url: settings.builderUrl,
          }}
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
