import {
  approvedJournalSlugs,
  isContentVisible,
  siteContent,
  visibleServiceSlugs,
} from "@sheba/shared";

export function canPreviewDrafts() {
  return (
    process.env.NODE_ENV !== "production" ||
    (process.env.DEPLOYMENT_ENV === "staging" &&
      process.env.CONTENT_PREVIEW_DRAFTS === "true")
  );
}

export function isVisible(status: "APPROVED" | "DRAFT" | "PENDING") {
  return isContentVisible(status, canPreviewDrafts());
}

export function visibleServicesExist() {
  return visibleServiceSlugs(canPreviewDrafts()).length > 0;
}

export function publishedArticlesExist() {
  return approvedJournalSlugs().length > 0;
}

export function publicLinks() {
  return {
    services: visibleServicesExist(),
    booking:
      visibleServicesExist() &&
      (isVisible(siteContent.contact.enquiryForm.status) ||
        isVisible(siteContent.legal.privacy.status)),
    journal: publishedArticlesExist(),
    contactForm: isVisible(siteContent.contact.enquiryForm.status),
    privacy: isVisible(siteContent.legal.privacy.status),
    terms: isVisible(siteContent.legal.terms.status),
  };
}
