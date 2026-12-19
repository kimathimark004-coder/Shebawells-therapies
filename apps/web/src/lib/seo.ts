import type { Metadata } from "next";
import { siteContent } from "@sheba/shared";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.WEB_ORIGIN ||
    "https://shebawellstherapies.co.ke";
  return raw.replace(/\/+$/, "");
}

export function isProductionIndexing(): boolean {
  return process.env.DEPLOYMENT_ENV === "production";
}

export function buildPageMetadata(options: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata {
  const siteUrl = getSiteUrl();
  const canonicalPath = options.path.startsWith("/") ? options.path : `/${options.path}`;
  const url = `${siteUrl}${canonicalPath === "/" ? "" : canonicalPath}`;
  const allowIndex = !options.noIndex && isProductionIndexing();
  const fullTitle =
    canonicalPath === "/"
      ? `${siteContent.identity.name.value} — Counselling & Therapy in Nairobi, Kenya`
      : options.title;
  const ogImageUrl = `${siteUrl}/opengraph-image.png`;

  return {
    title: canonicalPath === "/" ? { absolute: fullTitle } : options.title,
    description: options.description,
    alternates: { canonical: url },
    robots: { index: allowIndex, follow: allowIndex },
    openGraph: {
      type: "website",
      locale: "en_KE",
      siteName: siteContent.identity.name.value,
      title: fullTitle,
      description: options.description,
      url,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: "Shebawells Therapies — Counselling and Therapy in Nairobi, Kenya",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: options.description,
      images: [ogImageUrl],
    },
  };
}

function parseFeeAmount(label: string | null): string | undefined {
  if (!label) return undefined;
  const match = label.replace(/,/g, "").match(/\d+/);
  return match ? match[0] : undefined;
}

export function buildPracticeJsonLd() {
  const siteUrl = getSiteUrl();
  const contact = siteContent.contact.publicDetails.value;
  const offers = siteContent.services
    .filter((item) => item.status === "APPROVED")
    .map((item) => {
      const price = parseFeeAmount(item.value.feeLabel);
      return {
        "@type": "Offer",
        ...(price ? { priceCurrency: "KES", price } : {}),
        itemOffered: {
          "@type": "Service",
          name: item.value.name,
          description: item.value.summary,
        },
      };
    });

  return {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    name: siteContent.identity.name.value,
    description:
      "Counselling and therapy in Nairobi, Kenya with a marriage and family therapist. Individual therapy, couples therapy, and online therapy in Kenya for anxiety, depression, trauma and grief counselling, in English and Kiswahili.",
    url: siteUrl,
    image: `${siteUrl}/opengraph-image.png`,
    telephone: contact.phones[0],
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Nairobi",
      addressCountry: "KE",
    },
    areaServed: [
      { "@type": "City", name: "Nairobi" },
      { "@type": "Country", name: "Kenya" },
    ],
    availableLanguage: ["English", "Swahili"],
    medicalSpecialty: "CounselingPsychology",
    founder: {
      "@type": "Person",
      name: siteContent.identity.practitioner.value,
      jobTitle: siteContent.identity.title.value,
      image: `${siteUrl}${siteContent.brandAssets.portrait.value}`,
    },
    sameAs: [contact.youtube, siteContent.identity.verification.value.url],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Therapy & Counselling Sessions",
      itemListElement: offers,
    },
  };
}
