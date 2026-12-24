import type { Metadata } from "next";
import { siteContent, type PublicReviewsResponse } from "@sheba/shared";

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
  const brand = siteContent.identity.name.value;
  const fullTitle =
    canonicalPath === "/"
      ? `${brand} | Counselling & Therapy in Nairobi`
      : `${options.title} | ${brand}`;
  const ogImageUrl = `${siteUrl}/opengraph-image.png`;

  return {
    title: { absolute: fullTitle },
    description: options.description,
    alternates: { canonical: url },
    robots: { index: allowIndex, follow: allowIndex },
    openGraph: {
      type: "website",
      locale: "en_KE",
      siteName: brand,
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

export function buildPracticeJsonLd(reviews?: PublicReviewsResponse) {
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
    "@graph": [
      {
        "@type": ["LocalBusiness", "Psychologist"],
        "@id": `${siteUrl}/#practice`,
        name: siteContent.identity.name.value,
        alternateName: siteContent.identity.alternateName.value,
        description:
          "Counselling and therapy in Nairobi, Kenya with Dorcas Marangu. Individual and couples counselling, trauma, grief, adolescent counselling, and online therapy across Kenya in English and Kiswahili.",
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
        founder: { "@id": `${siteUrl}/#practitioner` },
        sameAs: [contact.youtube, siteContent.identity.verification.value.url],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Counselling & Therapy Sessions",
          itemListElement: offers,
        },
        ...(reviews && reviews.count > 0 && reviews.averageRating !== null
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: reviews.averageRating,
                reviewCount: reviews.count,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/#practitioner`,
        name: siteContent.identity.practitioner.value,
        jobTitle: siteContent.identity.title.value,
        image: `${siteUrl}${siteContent.brandAssets.portrait.value}`,
        worksFor: { "@id": `${siteUrl}/#practice` },
        knowsLanguage: ["English", "Swahili"],
        sameAs: [siteContent.identity.verification.value.url],
      },
    ],
  };
}

export function buildFaqJsonLd(items: ReadonlyArray<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildArticleJsonLd(post: {
  title: string;
  excerpt: string;
  slug: string;
  publishedAt: string | null;
  authorDisplayName: string | null;
  coverImageUrl?: string | null;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    url: `${siteUrl}/journal/${encodeURIComponent(post.slug)}`,
    ...(post.coverImageUrl
      ? {
          image: post.coverImageUrl.startsWith("http")
            ? post.coverImageUrl
            : `${siteUrl}${post.coverImageUrl}`,
        }
      : {}),
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    author: {
      "@type": "Person",
      name: post.authorDisplayName || siteContent.identity.practitioner.value,
    },
    publisher: {
      "@type": "Organization",
      name: siteContent.identity.name.value,
    },
  };
}
