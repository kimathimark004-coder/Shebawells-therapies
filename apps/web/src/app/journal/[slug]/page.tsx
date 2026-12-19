import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";
import type { PublicJournalPost } from "@sheba/shared";
import { siteContent } from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };

function configuredArticle(slug: string) {
  return siteContent.journal.articles.find(
    (item) => item.status === "APPROVED" && item.value.slug === slug,
  )?.value ?? null;
}

async function getPost(slug: string): Promise<PublicJournalPost | null> {
  try {
    const post = await apiGet<PublicJournalPost | null>(`/journal/${encodeURIComponent(slug)}`);
    if (post) return post;
  } catch {
    // Fall back to approved configured article below.
  }
  const configured = configuredArticle(slug);
  if (!configured) return null;
  return {
    title: configured.title,
    slug: configured.slug,
    excerpt: configured.excerpt,
    authorDisplayName: configured.authorDisplayName,
    publishedAt: configured.publishedAt,
    body: { blocks: [...configured.body.blocks] },
  };
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  return post
    ? buildPageMetadata({
        title: post.title,
        description: post.excerpt,
        path: `/journal/${encodeURIComponent(slug)}`,
      })
    : buildPageMetadata({
        title: "Journal article",
        description: "Read reflections from Shebawells Therapies.",
        path: `/journal/${encodeURIComponent(slug)}`,
        noIndex: true,
      });
}

export default async function JournalDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const configured = configuredArticle(slug);
  const blocks = Array.isArray(post.body?.blocks) ? post.body.blocks : [];
  const wordCount = blocks.reduce((sum, block) => {
    const trimmed = block.text.trim();
    return sum + (trimmed ? trimmed.split(/\s+/).length : 0);
  }, 0);

  return (
    <>
      <section className="page-hero">
        <div className="container content-narrow">
          <span className="eyebrow">From the journal</span>
          <h1>{post.title}</h1>
          <p>{post.excerpt}</p>
          <p className="article-meta">
            {post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString("en-KE", {
                  dateStyle: "long",
                  timeZone: "Africa/Nairobi",
                })
              : ""}
            {post.authorDisplayName ? ` · ${post.authorDisplayName}` : ""} ·{" "}
            {Math.max(1, Math.ceil(wordCount / 220))} min read
          </p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow article-body">
          {blocks.map((block, index) =>
            block.type === "heading" ? (
              <h2 key={index}>{block.text}</h2>
            ) : (
              <p key={index}>{block.text}</p>
            ),
          )}
          {configured?.sourceUrl && (
            <aside className="article-source-box">
              <span className="eyebrow">Source</span>
              <p>
                Adapted from{" "}
                <a
                  className="text-link"
                  href={configured.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {configured.sourceName} <ArrowUpRight size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                . This note is for general reflection and is not a substitute for personal medical or emergency care.
              </p>
            </aside>
          )}
          <div style={{ marginTop: 40, display: "flex", flexWrap: "wrap", gap: "18px 28px", alignItems: "center" }}>
            <Link className="text-link" href="/journal">
              ← Back to the journal
            </Link>
            <Link className="button button-forest" href="/booking">
              Request a session <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
