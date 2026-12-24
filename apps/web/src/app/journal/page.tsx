import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { apiGet, logApiError } from "@/lib/api";
import { SafeImage } from "@/components/safe-image";
import { buildPageMetadata } from "@/lib/seo";
import { Reveal } from "@/components/reveal";
import { estimateReadMinutes, isSafeMediaUrl, type PageResult, type PublicJournalPost } from "@sheba/shared";

export const metadata = buildPageMetadata({
  title: "Journal",
  description:
    "Plain-language reflections and resources written and published by Dorcas Marangu at Shebawells Therapies in Nairobi, Kenya.",
  path: "/journal",
});

type ListItem = Pick<
  PublicJournalPost,
  | "title"
  | "slug"
  | "excerpt"
  | "authorDisplayName"
  | "publishedAt"
  | "coverImageUrl"
  | "category"
  | "body"
>;

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page) || 1);

  let result: PageResult<ListItem> = {
    items: [],
    page,
    pageSize: 9,
    total: 0,
    totalPages: 0,
  };
  try {
    result = await apiGet<PageResult<ListItem>>(
      `/journal?page=${page}&pageSize=9&q=${encodeURIComponent(query)}`,
    );
  } catch (error) {
    logApiError("[journal] Failed to fetch articles", error);
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">The journal</span>
          <h1>Thoughts for the in-between.</h1>
          <p>
            Plain-language reflections and notes written and reviewed by Dorcas Marangu
            before publication.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className="container">
          {(result.items.length > 0 || query) && (
            <form className="search-row" action="/journal" method="get" role="search">
              <label className="sr-only" htmlFor="journal-search">
                Search articles
              </label>
              <input
                id="journal-search"
                name="q"
                type="search"
                placeholder="Search topics or categories"
                defaultValue={query}
              />
              <button className="button button-forest">Search</button>
            </form>
          )}
          {result.items.length > 0 ? (
            <Reveal>
              <div className={`journal-grid ${result.items.length === 1 ? "journal-grid-single" : ""}`}>
                {result.items.map((post) => {
                  const safeCover = isSafeMediaUrl(post.coverImageUrl) ? post.coverImageUrl : null;
                  const readMinutes = Array.isArray(post.body?.blocks)
                    ? estimateReadMinutes(post.body.blocks)
                    : null;
                  return (
                    <article className="journal-card" key={post.slug}>
                      {safeCover && (
                        <Link href={`/journal/${post.slug}`} className="journal-cover-link">
                          <SafeImage
                            className="journal-cover"
                            src={safeCover}
                            alt={`Cover image for ${post.title}`}
                            fallbackLabel={post.category || "Shebawells Therapies Journal"}
                            fallbackMonogram="SW"
                            width={800}
                            height={450}
                            sizes="(max-width: 680px) 100vw, 420px"
                          />
                        </Link>
                      )}
                      <div className="journal-card-body">
                        <span className="eyebrow">
                          {[
                            post.category || "Journal",
                            post.publishedAt
                              ? new Date(post.publishedAt).toLocaleDateString("en-KE", {
                                  month: "long",
                                  year: "numeric",
                                  timeZone: "Africa/Nairobi",
                                })
                              : null,
                            readMinutes ? `${readMinutes} min read` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <h2>
                          <Link href={`/journal/${post.slug}`}>{post.title}</Link>
                        </h2>
                        <p>{post.excerpt}</p>
                        {post.authorDisplayName && (
                          <p className="article-meta">Words by {post.authorDisplayName}</p>
                        )}
                        <Link className="text-link" href={`/journal/${post.slug}`}>
                          Read article <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
              {result.totalPages > 1 && (
                <nav className="pagination" aria-label="Journal pages">
                  {page > 1 ? (
                    <Link
                      className="text-link"
                      href={`/journal?q=${encodeURIComponent(query)}&page=${page - 1}`}
                    >
                      ← Previous
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="article-meta">
                    Page {page} of {result.totalPages} · {result.total} articles
                  </span>
                  {page < result.totalPages ? (
                    <Link
                      className="text-link"
                      href={`/journal?q=${encodeURIComponent(query)}&page=${page + 1}`}
                    >
                      Next →
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </Reveal>
          ) : (
            <div className="empty-panel">
              <div className="empty-icon" aria-hidden="true">
                <BookOpen size={24} />
              </div>
              <h2>
                {query
                  ? "No articles matched your search."
                  : "New reflections are on the way."}
              </h2>
              <p>
                {query
                  ? "Try a different word, or clear your search to browse all published posts."
                  : "Articles are written and reviewed personally by Dorcas Marangu before they are published here. Check back soon, or reach out if you would like to talk."}
              </p>
              <div className="empty-actions">
                {query && (
                  <Link className="button button-outline" href="/journal">
                    Clear search
                  </Link>
                )}
                <Link className="button button-forest" href="/contact">
                  Contact us <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
