import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api";
import type { PageResult, PublicJournalPost } from "@sheba/shared";
import { siteContent } from "@sheba/shared";
import { publishedArticlesExist } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { Reveal } from "@/components/reveal";

export const metadata = buildPageMetadata({
  title: "Journal — Reflections on Mental Wellness",
  description:
    "Plain-language reflections and credible mental health resources from Shebawells Therapies in Nairobi, Kenya.",
  path: "/journal",
});

type ListItem = Pick<PublicJournalPost, "title" | "slug" | "excerpt" | "authorDisplayName" | "publishedAt">;

function configuredArticles(query: string): ListItem[] {
  const q = query.toLowerCase();
  return siteContent.journal.articles
    .filter((entry) => entry.status === "APPROVED")
    .map((entry) => ({
      title: entry.value.title,
      slug: entry.value.slug,
      excerpt: entry.value.excerpt,
      authorDisplayName: entry.value.authorDisplayName,
      publishedAt: entry.value.publishedAt,
    }))
    .filter((post) =>
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q),
    );
}

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  if (!publishedArticlesExist()) notFound();
  const params = await searchParams;
  const query = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page) || 1);
  let result: PageResult<ListItem>;

  try {
    const apiResult = await apiGet<PageResult<ListItem>>(
      `/journal?page=${page}&pageSize=9&q=${encodeURIComponent(query)}`,
    );
    if (apiResult.items.length > 0 || query) {
      result = apiResult;
    } else {
      const items = configuredArticles(query);
      result = { items, page: 1, pageSize: 9, total: items.length, totalPages: items.length ? 1 : 0 };
    }
  } catch {
    const items = configuredArticles(query);
    result = { items, page: 1, pageSize: 9, total: items.length, totalPages: items.length ? 1 : 0 };
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">The journal</span>
          <h1>Thoughts for the in-between.</h1>
          <p>
            Gentle reflections and practical, evidence-informed notes to support you between sessions.
          </p>
        </div>
      </section>
      <section className="content-section">
        <div className="container">
          <form className="search-row" action="/journal" method="get" role="search">
            <label className="sr-only" htmlFor="journal-search">Search articles</label>
            <input
              id="journal-search"
              name="q"
              type="search"
              placeholder="Search topics, e.g. anxiety"
              defaultValue={query}
            />
            <button className="button button-forest">Search</button>
          </form>
          {result.items.length ? (
            <Reveal>
              <div className="journal-grid">
                {result.items.map((post) => (
                  <article className="journal-card" key={post.slug}>
                    <span className="eyebrow">
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString("en-KE", {
                            month: "long",
                            year: "numeric",
                            timeZone: "Africa/Nairobi",
                          })
                        : "Journal"}
                    </span>
                    <h3>
                      <Link href={`/journal/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p>{post.excerpt}</p>
                    {post.authorDisplayName && (
                      <p className="article-meta">Words by {post.authorDisplayName}</p>
                    )}
                    <Link className="text-link" href={`/journal/${post.slug}`}>
                      Read article <span aria-hidden="true">↗</span>
                    </Link>
                  </article>
                ))}
              </div>
              {result.totalPages > 1 && (
                <nav className="pagination" aria-label="Journal pages">
                  {page > 1 ? (
                    <Link className="text-link" href={`/journal?q=${encodeURIComponent(query)}&page=${page - 1}`}>
                      ← Previous
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="article-meta">
                    Page {page} of {result.totalPages} · {result.total} articles
                  </span>
                  {page < result.totalPages ? (
                    <Link className="text-link" href={`/journal?q=${encodeURIComponent(query)}&page=${page + 1}`}>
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
              <h2>{query ? "No articles found." : "The journal is getting ready."}</h2>
              <p>{query ? "Try a different search term." : "Check back soon for new reflections."}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
