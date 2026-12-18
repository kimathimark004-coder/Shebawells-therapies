# ADR 004: Store plain structured journal blocks

- **Status:** Accepted
- **Decision:** Journal content supports text-only headings and paragraphs in a JSON structure; UI renders text as text, not arbitrary HTML.
- **Reason:** Provides a basic CMS workflow without an unsafe HTML rendering surface or prematurely adding an editor framework.
- **Trade-off:** No rich media, embeds, or complex formatting. Extend only after content and accessibility needs are confirmed.
