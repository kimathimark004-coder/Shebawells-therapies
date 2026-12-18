import { Controller, Get } from "@nestjs/common";
import { siteContent } from "@sheba/shared";

@Controller("public/settings")
export class PublicSettingsController {
  @Get()
  settings() {
    const contact = siteContent.contact.publicDetails;
    return {
      displayName: siteContent.identity.name.value,
      publicEmail: contact.value.email,
      publicPhone: contact.value.phones[0],
      publicPhones: contact.value.phones,
      bookingTimezone: siteContent.booking.timezone.value,
    };
  }
}
