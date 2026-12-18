export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
export type JournalStatus = "DRAFT" | "PUBLISHED";

export * from "./content-config";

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
  publishedAt: string;
}

export interface AvailableSlot {
  startsAt: string;
  localTime: string;
  timezone: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
