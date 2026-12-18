import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api";
import type { PublicJournalPost } from "@sheba/shared";

type Props = { params: Promise<{ slug: string }> };
async function getPost(slug: string): Promise<PublicJournalPost | null> {
  return apiGet<PublicJournalPost | null>(`/journal/${encodeURIComponent(slug)}`);
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await getPost(slug);
    return post ? { title: post.title, description: post.excerpt } : { title: "Journal article" };
  } catch {
    return { title: "Journal article" };
  }
}
export default async function JournalDetailPage({ params }: Props) {
  const { slug } = await params;
  let post: PublicJournalPost | null;
  try {
    post = await getPost(slug);
  } catch {
    return <section className="content-section"><div className="container content-narrow"><div className="empty-panel" role="alert"><h1>Journal articles are temporarily unavailable.</h1><p>We couldn’t load this information. Please try again.</p><Link className="text-link" href={`/journal/${encodeURIComponent(slug)}`}>Try again</Link></div></div></section>;
  }
  if (!post) notFound();
  const blocks = Array.isArray(post.body?.blocks) ? post.body.blocks : [];
  const wordCount = blocks.reduce((sum, block) => sum + block.text.split(/\s+/).length, 0);
  return <>
    <section className="page-hero"><div className="container content-narrow"><span className="eyebrow">From the journal</span><h1>{post.title}</h1><p>{post.excerpt}</p><p className="article-meta">{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString("en", { dateStyle: "long" }) : ""}{post.authorDisplayName ? ` · ${post.authorDisplayName}` : ""} · {Math.max(1, Math.ceil(wordCount / 220))} min read</p></div></section>
    <section className="content-section"><article className="container content-narrow article-body">
      {blocks.map((block, index) => block.type === "heading" ? <h2 key={index}>{block.text}</h2> : <p key={index}>{block.text}</p>)}
      <div style={{ marginTop: 44 }}><Link className="text-link" href="/journal">← Back to the journal</Link></div>
    </article></section>
  </>;
}
