import type { Metadata } from "next";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { PageResult, PublicJournalPost } from "@sheba/shared";
import { publishedArticlesExist } from "@/lib/content";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  if (!publishedArticlesExist()) notFound();
  const params = await searchParams;
  const query = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page) || 1);
  let result: PageResult<Pick<PublicJournalPost, "title" | "slug" | "excerpt" | "authorDisplayName" | "publishedAt">> = { items: [], page, pageSize: 9, total: 0, totalPages: 0 };
  let failed = false;
  try { result = await apiGet(`/journal?page=${page}&pageSize=9&q=${encodeURIComponent(query)}`); } catch { failed = true; }
  return <>
    <section className="page-hero"><div className="container"><span className="eyebrow">The journal</span><h1>Thoughts for the in-between.</h1><p>Gentle reflections and practical notes, shared only when reviewed and published by the practice.</p></div></section>
    <section className="content-section"><div className="container">
      <form className="search-row" action="/journal" method="get" role="search"><label className="sr-only" htmlFor="journal-search">Search articles</label><input id="journal-search" name="q" type="search" defaultValue={query} /><button className="button button-dark">Search</button></form>
      {failed ? <div className="empty-panel"><p>Journal articles are temporarily unavailable. Please try again later.</p></div> : result.items.length ? <>
        <div className="journal-grid">{result.items.map((post) => <article className="journal-card" key={post.slug}><span className="eyebrow">{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString("en", { month: "long", year: "numeric" }) : "Journal"}</span><h3><Link href={`/journal/${post.slug}`}>{post.title}</Link></h3><p>{post.excerpt}</p>{post.authorDisplayName && <p className="article-meta">Words by {post.authorDisplayName}</p>}<Link className="text-link" href={`/journal/${post.slug}`}>Read article <span aria-hidden="true">↗</span></Link></article>)}</div>
        <nav className="pagination" aria-label="Journal pages">{page > 1 ? <Link className="text-link" href={`/journal?q=${encodeURIComponent(query)}&page=${page - 1}`}>← Previous</Link> : <span /> }<span className="article-meta">Page {page} of {result.totalPages} · {result.total} articles</span>{page < result.totalPages ? <Link className="text-link" href={`/journal?q=${encodeURIComponent(query)}&page=${page + 1}`}>Next →</Link> : <span />}</nav>
      </> : <div className="empty-panel"><h2>{query ? "No articles found." : "The journal is getting ready."}</h2><p>{query ? "Try a different search term." : "There are no owner-reviewed articles to share just yet."}</p></div>}
    </div></section>
  </>;
}
