import { Controller, Get, Logger, Optional } from "@nestjs/common";
import {
  evaluateLegalReadiness,
  hasUnresolvedPlaceholder,
  isValidPaymentPhone,
  LEGAL_SETTING_KEYS,
  safeHttpsUrl,
  siteContent,
} from "@sheba/shared";
import { PrismaService } from "../prisma/prisma.service";

const SETTING_KEYS = [
  "whatsappNumber",
  "mpesaNumber",
  "paymentConfirmed",
  "practiceAddress",
  "practiceMapUrl",
  "cancellationPolicy",
  "cancellationConfirmed",
  "responseTimeText",
  "responseTimeConfirmed",
  "groupDuration",
  "builderName",
  "builderTagline",
  "builderUrl",
  ...LEGAL_SETTING_KEYS,
] as const;

@Controller("public/settings")
export class PublicSettingsController {
  private readonly logger = new Logger(PublicSettingsController.name);

  constructor(@Optional() private readonly prisma?: PrismaService) {}

  @Get()
  async settings() {
    const contact = siteContent.contact.publicDetails;
    let dbValues: Record<string, string> = {};
    if (this.prisma) {
      try {
        const rows = await this.prisma.appSetting.findMany({
          where: { key: { in: [...SETTING_KEYS] } },
        });
        dbValues = Object.fromEntries(rows.map(({ key, value }) => [key, value]));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Could not load appSetting rows; returning safe defaults: ${message}`);
        dbValues = {};
      }
    }

    const rawMpesa =
      dbValues.mpesaNumber?.trim() || process.env.NEXT_PUBLIC_MPESA_NUMBER?.trim() || "";
    const paymentConfirmed =
      dbValues.paymentConfirmed === "true" && isValidPaymentPhone(rawMpesa);
    const mpesaNumber = paymentConfirmed ? rawMpesa : "";

    const rawCancellation = dbValues.cancellationPolicy?.trim() || "";
    const cancellationConfirmed =
      dbValues.cancellationConfirmed === "true" && !hasUnresolvedPlaceholder(rawCancellation);

    const rawResponseTime = dbValues.responseTimeText?.trim() || "";
    const responseTimeConfirmed =
      dbValues.responseTimeConfirmed === "true" && !hasUnresolvedPlaceholder(rawResponseTime);

    const whatsappNumber =
      dbValues.whatsappNumber?.trim() ||
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ||
      contact.value.phones[0];

    const builderName =
      dbValues.builderName?.trim() || process.env.BUILDER_NAME?.trim() || null;
    const builderTagline =
      dbValues.builderTagline?.trim() || process.env.BUILDER_TAGLINE?.trim() || null;
    const builderUrl = safeHttpsUrl(dbValues.builderUrl || process.env.BUILDER_URL);
    const practiceMapUrl = safeHttpsUrl(
      dbValues.practiceMapUrl || siteContent.location.mapUrl,
    );

    const legal = evaluateLegalReadiness(dbValues);

    return {
      displayName: siteContent.identity.name.value,
      publicEmail: contact.value.email,
      publicPhone: contact.value.phones[0],
      publicPhones: contact.value.phones,
      bookingTimezone: siteContent.booking.timezone.value,
      whatsappNumber,
      mpesaNumber,
      paymentConfirmed,
      practiceAddress: dbValues.practiceAddress?.trim() || siteContent.location.address,
      practiceMapUrl,
      cancellationPolicy: cancellationConfirmed ? rawCancellation : null,
      cancellationConfirmed,
      responseTimeText: responseTimeConfirmed ? rawResponseTime : null,
      responseTimeConfirmed,
      groupDuration: dbValues.groupDuration?.trim() || null,
      builderName,
      builderTagline,
      builderUrl,
      privacyApproved: legal.privacyApproved,
      termsApproved: legal.termsApproved,
      bookingLegalReady: legal.bookingLegalReady,
      privacyPolicy: legal.privacyApproved
        ? {
            lawfulBasis: dbValues.privacyLawfulBasis.trim(),
            providers: dbValues.privacyProviders.trim(),
            retention: dbValues.privacyRetention.trim(),
            odpcStatus: dbValues.privacyOdpcStatus.trim(),
          }
        : null,
      termsPolicy: legal.termsApproved
        ? {
            paymentTerms: dbValues.termsPaymentTerms.trim(),
            cancellationRules: dbValues.termsCancellationRules.trim(),
            disputeWording: dbValues.termsDisputeWording.trim(),
          }
        : null,
    };
  }
}
