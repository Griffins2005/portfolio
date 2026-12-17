"use client";

import Link from "next/link";
import { useState } from "react";
import { work } from "@/lib/content";

const filters = [
  { id: "all", label: "All" },
  { id: "agents", label: "Agent Systems" },
  { id: "fullstack", label: "Full-Stack" },
  { id: "data", label: "Data & ML" },
] as const;

export default function WorkPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const items = filter === "all" ? work : work.filter((w) => w.category === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-8">
        <p className="kicker">Systems, products, and experiments</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          Selected Work
        </h1>
        <div className="mt-6 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)] border ${
                filter === f.id
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)] border-[var(--color-ink)]"
                  : "border-[var(--color-rule)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid sm:grid-cols-2 gap-8">
        {items.map((item) => (
          <article key={item.slug} className="border border-[var(--color-rule)] p-6 bg-[var(--color-paper-deep)]/30">
            <p className="kicker">
              {item.kicker} · {item.year}
              {item.archived && " · Archive"}
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl">{item.title}</h2>
            <p className="mt-3 leading-relaxed text-[var(--color-ink-muted)]">{item.blurb}</p>
            {item.outcome && (
              <p className="mt-3 text-sm">
                <span className="font-semibold">Outcome. </span>
                {item.outcome}
              </p>
            )}
            <p className="mt-4 text-[11px] uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
              {item.stack.join(" · ")}
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)]">
              <Link href={`/work/${item.slug}`}>{item.pages.length > 0 ? "Case study →" : "Details →"}</Link>
              {item.href && (
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  Live site →
                </a>
              )}
              {item.repo && (
                <a href={item.repo} target="_blank" rel="noopener noreferrer">
                  Repository →
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
