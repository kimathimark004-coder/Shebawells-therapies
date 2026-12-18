import { apiGet } from "@/lib/api";

export type PublicSettings = {
  displayName?: string;
  publicEmail?: string;
  publicPhone?: string;
  bookingTimezone?: string;
  bookingPolicy?: string;
};

export async function getPublicSettings(): Promise<PublicSettings | null> {
  try {
    return await apiGet<PublicSettings>("/public/settings");
  } catch {
    return null;
  }
}
