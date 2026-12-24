export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
export type JournalStatus = "DRAFT" | "PUBLISHED";
export type ReviewStatus = "PENDING" | "APPROVED" | "HIDDEN";
export type ReviewDisplayMode = "FIRST_NAME" | "ANONYMOUS";

export * from "./content-config";
export * from "./legal";

export interface PublicService {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  durationMinutes: number;
}

export interface PublicJournalPost {
  title: string;
  slug: string;
  excerpt: string;
  body: { blocks: Array<{ type: "paragraph" | "heading"; text: string }> };
  authorDisplayName: string | null;
  publishedAt: string | null;
  coverImageUrl?: string | null;
  category?: string | null;
  youtubeUrl?: string | null;
}

export interface PublicReview {
  id: string;
  rating: number;
  content: string;
  displayName: string;
  approvedAt: string | null;
}

export interface PublicReviewsResponse {
  items: PublicReview[];
  count: number;
  averageRating: number | null;
}

export interface PublicPracticeSettings {
  displayName: string;
  publicEmail: string;
  publicPhone: string;
  publicPhones: readonly string[];
  bookingTimezone: string;
  whatsappNumber: string;
  mpesaNumber: string;
  paymentConfirmed: boolean;
  practiceAddress: string | null;
  practiceMapUrl: string | null;
  cancellationPolicy: string | null;
  cancellationConfirmed: boolean;
  responseTimeText: string | null;
  responseTimeConfirmed: boolean;
  groupDuration: string | null;
  builderName: string | null;
  builderTagline: string | null;
  builderUrl: string | null;
  privacyApproved: boolean;
  termsApproved: boolean;
  bookingLegalReady: boolean;
  privacyPolicy: {
    lawfulBasis: string;
    providers: string;
    retention: string;
    odpcStatus: string;
  } | null;
  termsPolicy: {
    paymentTerms: string;
    cancellationRules: string;
    disputeWording: string;
  } | null;
}

export interface AvailableSlot {
  startsAt: string;
  localTime: string;
  timezone: string;
}

export interface AvailabilityResponse {
  date: string;
  timezone: string;
  hasConfiguredHours: boolean;
  slots: AvailableSlot[];
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function extractYoutubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /^https?:\/\/(?:www\.)?youtube\.com\/watch\?(?:.*&)?v=([a-zA-Z0-9_-]{11})(?:&.*)?$/,
    /^https?:\/\/youtu\.be\/([a-zA-Z0-9_-]{11})(?:\?.*)?$/,
    /^https?:\/\/(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})(?:\?.*)?$/,
    /^https?:\/\/(?:www\.)?youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})(?:\?.*)?$/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toWhatsappDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  return digits;
}

export function estimateReadMinutes(
  blocks: Array<{ text: string }> | undefined,
): number {
  if (!Array.isArray(blocks) || blocks.length === 0) return 1;
  const words = blocks.reduce((sum, block) => {
    const trimmed = block.text.trim();
    return sum + (trimmed ? trimmed.split(/\s+/).length : 0);
  }, 0);
  return Math.max(1, Math.ceil(words / 220));
}
