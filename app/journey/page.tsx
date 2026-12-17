import Image from "next/image";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { activities } from "@/lib/extracurriculars";

export const metadata = createPageMetadata({
  title: "Journey — AfroTech, SMART Kenya, Cornell",
  description: `${siteName} at AfroTech with URMC, Cornell SMART carbon-markets fieldwork in Kenya, Cornell Blockchain, EAST, and community at Cornell.`,
  path: "/journey",
  keywords: ["AfroTech", "SMART Kenya", "Cornell Blockchain", "URMC", "EAST Cornell"],
});

export default function JourneyPage() {
  const chapters = activities.map((a, i) => ({
    n: String(i + 1).padStart(2, "0"),
    ...a,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Journey", path: "/journey" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Conferences, fieldwork, community</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          Journey
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--color-ink-muted)]">
          The rooms and landscapes that shape how I build.
        </p>
      </header>

      <div className="space-y-16">
        {chapters.map((chapter) => (
          <article key={chapter.id} id={chapter.key} className="grid lg:grid-cols-[1fr_1.4fr] gap-8 items-start scroll-mt-6">
            <div>
              <p className="kicker">
                {chapter.n} / {chapters.length}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl">{chapter.title}</h2>
              <p className="mt-2 text-sm uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
                {chapter.location} · {chapter.date}
              </p>
              <p className="mt-4 leading-relaxed text-[var(--color-ink-muted)]">
                {chapter.imageDescription}
              </p>
              {chapter.links.length > 0 && (
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                  {chapter.links
                    .filter((link) => !link.href.startsWith("/journey"))
                    .map((link) => (
                      <a key={link.href} href={link.href} className="kicker" {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        {link.label} →
                      </a>
                    ))}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {chapter.images.map((src, index) => (
                <div key={src} className="relative aspect-[4/3] overflow-hidden border border-[var(--color-rule)]">
                  <Image src={src} alt={`${chapter.title}, photograph ${index + 1} of ${chapter.images.length}`} fill className="object-cover" sizes="(max-width: 768px) 50vw, 360px" />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
