import Image from "next/image";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { fieldNotes } from "@/lib/content";

export const metadata = createPageMetadata({
  title: "Field Notes — CarbonWatch Kenya and AfroTech",
  description: `Reporting and field notes by ${siteName} on CarbonWatch Kenya (Cornell SMART) and AfroTech 2025 with URMC.`,
  path: "/field-notes",
  keywords: ["CarbonWatch Kenya", "Cornell SMART", "AfroTech 2025", "URMC"],
});

export default function FieldNotesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Field Notes", path: "/field-notes" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Research, fieldwork, and ideas from the work</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          Field Notes
        </h1>
      </header>
      <div className="grid md:grid-cols-2 gap-10">
        {fieldNotes.map((note) => (
          <article key={note.slug}>
            <div className="relative aspect-[16/10] overflow-hidden border border-[var(--color-rule)] mb-4">
              <Image src={note.image} alt={note.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
            </div>
            <p className="kicker">{note.kicker} · {note.date}</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl">
              <a href={note.source.url} target="_blank" rel="noopener noreferrer">
                {note.title}
              </a>
            </h2>
            <p className="mt-3 text-[var(--color-ink-muted)]">{note.dek}</p>
            <p className="mt-2 text-[11px] uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
              Source · {note.source.publication}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <a
                href={note.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="kicker"
              >
                Read article →
              </a>
              {note.prototype && (
                <a
                  href={note.prototype.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kicker"
                >
                  {note.prototype.label} →
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
