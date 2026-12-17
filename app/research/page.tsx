import Link from "next/link";
import { research } from "@/lib/content";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { siteName } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Research — AI debate, SMART Cornell",
  description: `Research by ${siteName}: a course study of AI debate as oversight by a weaker judge, and SMART Cornell fieldwork in Kenya that became CarbonWatch Kenya.`,
  path: "/research",
  keywords: ["AI debate", "scalable oversight", "SMART Cornell", "CarbonWatch Kenya"],
});

export default function ResearchPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Research", path: "/research" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Coursework and fieldwork, each labelled as what it is</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">Research</h1>
      </header>
      <div className="grid md:grid-cols-2 gap-10">
        {research.map((item) => (
          <article key={item.id} className="border border-[var(--color-rule)] p-6 bg-[var(--color-paper-deep)]/30">
            <p className="kicker">
              {item.kicker} · {item.dates}
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl">
              <Link href={`/research/${item.slug}`}>{item.title}</Link>
            </h2>
            <p className="mt-3 leading-relaxed text-[var(--color-ink-muted)]">{item.summary}</p>
            <div className="mt-5 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)]">
              <Link href={`/research/${item.slug}`}>Read →</Link>
              {item.links
                .filter((link) => link.external)
                .map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                    {link.label} →
                  </a>
                ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
