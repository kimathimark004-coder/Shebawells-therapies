export const PRIVACY_REQUIRED_FIELDS = [
  { key: "privacyLawfulBasis", label: "Final lawful-basis wording (Kenya Data Protection Act, 2019)" },
  { key: "privacyProviders", label: "Website host, database provider, and email service" },
  { key: "privacyRetention", label: "Retention periods (bookings, enquiries, audit logs, backups)" },
  { key: "privacyOdpcStatus", label: "ODPC registration status or applicable exemption" },
] as const;

export const TERMS_REQUIRED_FIELDS = [
  { key: "termsPaymentTerms", label: "Payment timing and accepted methods" },
  { key: "termsCancellationRules", label: "Late-arrival, missed-session, and refund rules" },
  { key: "termsDisputeWording", label: "Dispute-resolution wording" },
] as const;

export const LEGAL_SETTING_KEYS = [
  "privacyLawfulBasis",
  "privacyProviders",
  "privacyRetention",
  "privacyOdpcStatus",
  "privacyApproved",
  "termsPaymentTerms",
  "termsCancellationRules",
  "termsDisputeWording",
  "termsApproved",
] as const;

const PLACEHOLDER_PATTERN =
  /\[\s*to\s+be\s+confirmed|\btbd\b|\btodo\b|\bfixme\b|lorem\s+ipsum|\bplaceholder\b|\bto\s+be\s+confirmed\s+by\b/i;

export function hasUnresolvedPlaceholder(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return true;
  return PLACEHOLDER_PATTERN.test(trimmed);
}

export interface LegalReadiness {
  privacyMissing: string[];
  termsMissing: string[];
  privacyComplete: boolean;
  termsComplete: boolean;
  privacyApproved: boolean;
  termsApproved: boolean;
  bookingLegalReady: boolean;
}

export function evaluateLegalReadiness(
  values: Record<string, string | undefined>,
): LegalReadiness {
  const privacyMissing = PRIVACY_REQUIRED_FIELDS.filter((field) =>
    hasUnresolvedPlaceholder(values[field.key]),
  ).map((field) => field.label);

  const termsMissing = TERMS_REQUIRED_FIELDS.filter((field) =>
    hasUnresolvedPlaceholder(values[field.key]),
  ).map((field) => field.label);

  const privacyComplete = privacyMissing.length === 0;
  const termsComplete = termsMissing.length === 0;
  const privacyApproved = values.privacyApproved === "true" && privacyComplete;
  const termsApproved = values.termsApproved === "true" && termsComplete;

  return {
    privacyMissing,
    termsMissing,
    privacyComplete,
    termsComplete,
    privacyApproved,
    termsApproved,
    bookingLegalReady: privacyApproved && termsApproved,
  };
}

export function isValidPaymentPhone(raw: string | null | undefined): boolean {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return false;
  if (PLACEHOLDER_PATTERN.test(trimmed)) return false;
  if (!/^[+\d\s()-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15;
}

export function safeHttpsUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
