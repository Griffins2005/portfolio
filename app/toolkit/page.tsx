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
              <tr className="border-b border-[var(--color-rule)]/30">
                <td className="p-4 font-semibold">Languages</td>
                <td className="p-4 text-[var(--color-ink-muted)]">{toolkit.languages.join(", ")}</td>
                <td className="p-4 hidden md:table-cell text-[var(--color-ink-muted)]">Python → ORCA · TypeScript → Noteleaf</td>
              </tr>
              <tr className="border-b border-[var(--color-rule)]/30">
                <td className="p-4 font-semibold">AI &amp; Data</td>
                <td className="p-4 text-[var(--color-ink-muted)]">{toolkit.libraries.join(", ")}</td>
                <td className="p-4 hidden md:table-cell text-[var(--color-ink-muted)]">LangGraph → ORCA · HuggingFace → News Summarizer</td>
              </tr>
              <tr className="border-b border-[var(--color-rule)]/30">
                <td className="p-4 font-semibold">Backend &amp; product</td>
                <td className="p-4 text-[var(--color-ink-muted)]">{toolkit.frameworks.join(", ")}</td>
                <td className="p-4 hidden md:table-cell text-[var(--color-ink-muted)]">FastAPI / Postgres → Nestopia · Flutter → CRAIIVE</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Infrastructure</td>
                <td className="p-4 text-[var(--color-ink-muted)]">{toolkit.tools.join(", ")}</td>
                <td className="p-4 hidden md:table-cell text-[var(--color-ink-muted)]">Docker → Noteleaf · Workers → CF AI API Copilot</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          {[
            ["Languages", toolkit.languages],
            ["Frameworks", toolkit.frameworks],
            ["Tools", toolkit.tools],
            ["Libraries", toolkit.libraries],
          ].map(([label, items]) => (
            <p key={String(label)} className="text-sm">
              <span className="font-semibold">{label}. </span>
              <span className="text-[var(--color-ink-muted)]">{(items as string[]).join(", ")}</span>
            </p>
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
