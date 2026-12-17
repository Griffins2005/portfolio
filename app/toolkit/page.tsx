import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { programs, toolkit } from "@/lib/content";

export const metadata = createPageMetadata({
  title: "Toolkit — languages, AI stack, coursework",
  description: `${siteName}’s stack: Python, TypeScript, React, Next.js, LangGraph, FastAPI, Flutter, plus Cornell math, CS, and NLP coursework.`,
  path: "/toolkit",
  keywords: ["Python", "LangGraph", "Next.js", "Cornell coursework", "data science"],
});

export default function ToolkitPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Toolkit", path: "/toolkit" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Foundations to real-world impact</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          Toolkit
        </h1>
      </header>

      <section className="mb-14">
        <p className="kicker mb-4">Technical toolkit</p>
        <div className="overflow-x-auto border border-[var(--color-rule)]">
          <table className="w-full text-left text-sm">
            <thead className="font-[family-name:var(--font-sans)] text-[11px] uppercase tracking-[0.14em] border-b border-[var(--color-rule)]">
              <tr>
                <th className="p-4">Category</th>
                <th className="p-4">Technologies</th>
                <th className="p-4 hidden md:table-cell">Proven in</th>
              </tr>
            </thead>
            <tbody>
              {toolkit.areas.map((area) => (
                <tr key={area.area} className="border-b border-[var(--color-rule)]/30 last:border-b-0">
                  <td className="p-4 font-semibold align-top">{area.area}</td>
                  <td className="p-4 text-[var(--color-ink-muted)] align-top">{area.items.join(", ")}</td>
                  <td className="p-4 hidden md:table-cell text-[var(--color-ink-muted)] align-top">
                    {toolkit.proven.find((row) => row.area === area.area)?.used}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-14">
        <p className="kicker mb-4">Evidence</p>
        <p className="mb-6 max-w-2xl text-sm text-[var(--color-ink-muted)]">
          Each technology with the work that used it. One with nothing beside it is listed on the résumé and has no project on this site to show for it yet.
        </p>
        <div className="grid md:grid-cols-2 gap-8">
          {toolkit.areas.map((area) => (
            <div key={area.area}>
              <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">{area.area}</h2>
              <ul className="space-y-2">
                {area.evidence.map((proof) => (
                  <li key={proof.tech} className="border-b border-[var(--color-rule)]/25 pb-2 text-sm">
                    <span className="font-semibold">{proof.tech}</span>
                    {proof.records.length > 0 && " → "}
                    {proof.records.map((record, index) => (
                      <span key={record.id}>
                        {index > 0 && ", "}
                        {record.href ? (
                          <Link href={record.href} className="underline underline-offset-2">
                            {record.title}
                          </Link>
                        ) : (
                          record.title
                        )}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14">
        <p className="kicker mb-4">Coursework</p>
        <div className="grid md:grid-cols-2 gap-8">
          {toolkit.coursework.map((block) => (
            <div key={block.group}>
              <h2 className="font-[family-name:var(--font-display)] text-2xl mb-3">{block.group}</h2>
              <ul className="space-y-2">
                {block.items.map((c) => (
                  <li key={c} className="border-b border-[var(--color-rule)]/25 pb-2 text-sm">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <p className="kicker mb-4">Selective programs</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {programs.map((p) => (
            <div key={p.name} className="border border-[var(--color-rule)] p-4">
              <p className="font-[family-name:var(--font-display)] text-xl">{p.name}</p>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">{p.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
