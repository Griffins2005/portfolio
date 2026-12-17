import Image from "next/image";
import Link from "next/link";
import type { Related } from "@/lib/content";
import type { Link as RecordLink, Page, Photo } from "@/lib/registry";

/** One record read in full as a plain page: the same pages the room shows on the note pad. */
export default function CaseStudy({
  back,
  kicker,
  title,
  summary,
  pages,
  body,
  stack,
  links,
  photos,
  related,
}: {
  back: { href: string; label: string };
  kicker: string;
  title: string;
  summary: string;
  pages: Page[];
  body: string[];
  stack: string[];
  links: RecordLink[];
  photos?: Photo[];
  related: Related[];
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      <p className="kicker">
        <Link href={back.href}>{back.label}</Link> · {kicker}
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl sm:text-5xl leading-tight">{title}</h1>
      <p className="mt-4 text-lg italic text-[var(--color-ink-muted)]">{summary}</p>

      {photos && photos.length > 0 && (
        <div className="mt-8 grid grid-cols-3 gap-2">
          {photos.map((photo, index) => (
            <div key={photo.src} className="relative aspect-[4/3] overflow-hidden border border-[var(--color-rule)]">
              <Image src={photo.src} alt={`${photo.alt}, photograph ${index + 1} of ${photos.length}`} fill className="object-cover" sizes="(max-width: 768px) 33vw, 250px" />
            </div>
          ))}
        </div>
      )}

      {pages.map((page, index) => (
        <section key={page.heading} className="mt-10 border-t border-[var(--color-rule)] pt-5">
          <p className="kicker">{String(index + 1).padStart(2, "0")}</p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-3xl">{page.heading}</h2>
          <div className="mt-4 space-y-4 text-lg leading-relaxed">
            {page.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ))}

      {pages.length === 0 && body.length > 0 && (
        <div className="mt-8 space-y-5 text-lg leading-relaxed">
          {body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      )}

      {stack.length > 0 && (
        <p className="mt-10 text-[11px] uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
          {stack.join(" · ")}
        </p>
      )}

      {links.length > 0 && (
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="kicker" {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {link.label} →
            </a>
          ))}
        </p>
      )}

      {related.length > 0 && (
        <aside className="mt-10 border-t border-[var(--color-rule)] pt-5">
          <p className="kicker mb-2">See also</p>
          <ul className="space-y-1 text-sm">
            {related.map((item) => (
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
