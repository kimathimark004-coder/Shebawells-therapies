import { cache } from "react";
import { siteContent, type PublicPracticeSettings, type PublicReviewsResponse } from "@sheba/shared";
import { apiGet, logApiError } from "./api";

export function defaultPublicSettings(): PublicPracticeSettings {
  const contact = siteContent.contact.publicDetails.value;
  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || contact.phones[0];
  const builderName = process.env.BUILDER_NAME?.trim() || null;
  const builderTagline = process.env.BUILDER_TAGLINE?.trim() || null;
  const builderUrl = process.env.BUILDER_URL?.trim() || null;
  return {
    displayName: siteContent.identity.name.value,
    publicEmail: contact.email,
    publicPhone: contact.phones[0],
    publicPhones: contact.phones,
    bookingTimezone: siteContent.booking.timezone.value,
    whatsappNumber,
    mpesaNumber: "",
    paymentConfirmed: false,
    practiceAddress: siteContent.location.address,
    practiceMapUrl: siteContent.location.mapUrl,
    cancellationPolicy: null,
    cancellationConfirmed: false,
    responseTimeText: null,
    responseTimeConfirmed: false,
    groupDuration: null,
    builderName,
    builderTagline,
    builderUrl,
    privacyApproved: false,
    termsApproved: false,
    bookingLegalReady: false,
    privacyPolicy: null,
    termsPolicy: null,
  };
}

/**
 * Deduplicates /api/public/settings fetches within a single server render pass
 * (RootLayout, generateMetadata, and page components) without caching across requests,
 * so security-sensitive flags (bookingLegalReady, approvals, paymentConfirmed) stay fresh.
 */
export const getPublicSettings = cache(async (): Promise<PublicPracticeSettings> => {
  try {
    return await apiGet<PublicPracticeSettings>("/public/settings");
  } catch (error) {
    logApiError("[settings] Failed to fetch public settings", error);
    return defaultPublicSettings();
  }
});

/**
 * Deduplicates /api/reviews fetches within a single server render pass
 * (RootLayout JSON-LD and HomePage reviews section).
 */
export const getPublicReviews = cache(async (): Promise<PublicReviewsResponse> => {
  try {
    return await apiGet<PublicReviewsResponse>("/reviews");
  } catch (error) {
    logApiError("[reviews] Failed to fetch public reviews", error);
    return { items: [], count: 0, averageRating: null };
  }
});
