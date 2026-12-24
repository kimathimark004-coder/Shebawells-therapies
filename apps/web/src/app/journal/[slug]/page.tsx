import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { SafeImage } from "@/components/safe-image";
import { buildArticleJsonLd, buildPageMetadata } from "@/lib/seo";
import {
  estimateReadMinutes,
  extractYoutubeVideoId,
  isSafeMediaUrl,
  type PublicJournalPost,
} from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };

async function getPost(slug: string): Promise<PublicJournalPost | null> {
  try {
    return await apiGet<PublicJournalPost | null>(`/journal/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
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
        description: "Read reflections from Shebawells Therapies in Nairobi, Kenya.",
        path: `/journal/${encodeURIComponent(slug)}`,
        noIndex: true,
      });
}

export default async function JournalDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const blocks = Array.isArray(post.body?.blocks) ? post.body.blocks : [];
  const readMinutes = estimateReadMinutes(blocks);
  const safeCover = isSafeMediaUrl(post.coverImageUrl) ? post.coverImageUrl : null;
  const videoId = extractYoutubeVideoId(post.youtubeUrl);
  const jsonLd = buildArticleJsonLd(post);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="page-hero">
        <div className="container content-narrow">
          <span className="eyebrow">{post.category || "From the journal"}</span>
          <h1>{post.title}</h1>
          <p>{post.excerpt}</p>
          <p className="article-meta">
            {[
              post.publishedAt
                ? new Date(post.publishedAt).toLocaleDateString("en-KE", {
                    dateStyle: "long",
                    timeZone: "Africa/Nairobi",
                  })
                : null,
              post.authorDisplayName || null,
              `${readMinutes} min read`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </section>
      <section className="content-section">
        <article className="container content-narrow article-body">
          {safeCover && (
            <SafeImage
              className="journal-detail-cover"
              src={safeCover}
              alt={`Cover image for ${post.title}`}
              fallbackLabel={post.title}
              fallbackMonogram="SW"
              width={1200}
              height={675}
              sizes="(max-width: 760px) 100vw, 720px"
              priority
            />
          )}
          {videoId && (
            <div className="journal-video-wrap">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                title={`Video for ${post.title}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
          {blocks.map((block, index) =>
            block.type === "heading" ? (
              <h2 key={index}>{block.text}</h2>
            ) : (
              <p key={index}>{block.text}</p>
            ),
          )}
          <div
            style={{
              marginTop: 40,
              display: "flex",
              flexWrap: "wrap",
              gap: "18px 28px",
              alignItems: "center",
            }}
          >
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
