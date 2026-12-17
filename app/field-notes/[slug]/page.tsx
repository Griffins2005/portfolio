import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleJsonLd, BreadcrumbJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { fieldNotes } from "@/lib/content";
import { siteName } from "@/lib/site";
import SourceEmbed from "@/app/components/SourceEmbed";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return fieldNotes.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const note = fieldNotes.find((n) => n.slug === slug);
  if (!note) return {};
  return createPageMetadata({
    title: note.title,
    description: note.dek,
    path: `/field-notes/${slug}`,
    type: "article",
    image: note.image,
    imageAlt: `${note.title} — ${siteName}`,
    publishedTime: note.dateISO,
    keywords: [note.kicker, siteName, "Cornell", "field notes"],
  });
}

export default async function FieldNotePage({ params }: Props) {
  const { slug } = await params;
  const note = fieldNotes.find((n) => n.slug === slug);
  if (!note) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Field Notes", path: "/field-notes" },
          { name: note.title, path: `/field-notes/${note.slug}` },
        ]}
      />
      <p className="kicker">
        <Link href="/field-notes">Field Notes</Link> · {note.date}
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl sm:text-5xl leading-tight">
        {note.title}
      </h1>
      <time className="sr-only" dateTime={note.dateISO}>
        {note.date}
      </time>
      <p className="mt-4 text-lg italic text-[var(--color-ink-muted)]">{note.dek}</p>
      <div className="relative mt-8 aspect-[16/9] overflow-hidden border border-[var(--color-rule)]">
        <Image src={note.image} alt={`${note.title} — field photography by ${siteName}`} fill className="object-cover" sizes="800px" />
      </div>
      <div className="mt-8 space-y-5 text-lg leading-relaxed">
        {note.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <ArticleJsonLd note={note} />
      {note.prototype && (
        <p className="mt-8">
          <a
            href={note.prototype.url}
            target="_blank"
            rel="noopener noreferrer"
            className="kicker"
          >
            {note.prototype.label} →
          </a>
        </p>
      )}
      <SourceEmbed source={note.source} />
      {note.related.length > 0 && (
        <aside className="mt-10 border-t border-[var(--color-rule)] pt-5">
          <p className="kicker mb-2">See also</p>
          <ul className="space-y-1 text-sm">
            {note.related.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="underline underline-offset-2">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </article>
  );
}
