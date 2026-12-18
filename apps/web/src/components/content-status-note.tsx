import { canPreviewDrafts } from "@/lib/content";
import type { ContentStatus } from "@sheba/shared";

export function DraftNote({ status }: { status: ContentStatus }) {
  if (status !== "DRAFT" || !canPreviewDrafts()) return null;
  return <span className="draft-note">Draft: pending approval</span>;
}
