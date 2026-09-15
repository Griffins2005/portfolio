"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { availability, navItems, availabilityFocus } from "@/lib/content";
import { siteName } from "@/lib/site";

function issueDate(now = new Date()) {
  return now.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export default function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dateline, setDateline] = useState(issueDate);

  useEffect(() => {
    setDateline(issueDate());
    const id = window.setInterval(() => setDateline(issueDate()), 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 py-2 text-[10px] sm:text-[11px] font-[family-name:var(--font-sans)] uppercase tracking-[0.16em] text-[var(--color-ink-muted)]">
          <span>Ithaca, New York · {dateline}</span>
          <span>AI · ML · Software · Research</span>
        </div>

        <div className="rule-double" />

        <div className="flex items-center justify-between py-4 sm:py-5">
          <p className="hidden md:block max-w-[10rem] text-[11px] leading-snug italic text-[var(--color-ink-muted)]">
            “Better technology for a more equitable world.”
          </p>

          <Link
            href="/"
            className="text-center flex-1"
            onClick={() => setOpen(false)}
            aria-label={`${siteName} — home`}
          >
            <span className="masthead-title text-[1.65rem] sm:text-5xl md:text-6xl tracking-[0.1em] sm:tracking-[0.16em] text-[var(--color-ink)]">
              {siteName}
            </span>
            <span className="mt-1 block text-[10px] sm:text-xs tracking-[0.28em] uppercase font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
              Builder / Student / Problem Solver
            </span>
          </Link>

          <div className="hidden md:block shrink-0 text-right">
            <div className="bg-[var(--color-crimson)] px-4 py-2.5 text-[var(--color-paper)]">
              <p className="whitespace-nowrap text-[10px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.12em] leading-snug">
                {availability}
              </p>
              <p className="mt-1 whitespace-nowrap text-[10px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.12em] leading-snug">
                {availabilityFocus}
              </p>
            </div>
          </div>

          <button
            className="md:hidden p-2 text-[var(--color-ink)]"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? (
              <X className="w-6 h-6" />
            ) : (
              <span className="block w-6 space-y-1.5">
                <span className="block h-px bg-[var(--color-ink)]" />
                <span className="block h-px bg-[var(--color-ink)]" />
                <span className="block h-px bg-[var(--color-ink)]" />
              </span>
            )}
          </button>
        </div>

        <nav className="hidden md:flex flex-wrap items-center justify-center gap-x-7 gap-y-2 border-y border-[var(--color-rule)] py-3 font-[family-name:var(--font-sans)] text-[11px] uppercase tracking-[0.2em]">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                pathname === item.href
                  ? "text-[var(--color-crimson)] font-semibold"
                  : "text-[var(--color-ink)] hover:text-[var(--color-crimson)]"
              }
            >
              {item.label}
            </Link>
          ))}
          <a
            href="/resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-ink)] hover:text-[var(--color-crimson)]"
          >
            Résumé
          </a>
        </nav>
      </div>

      {open && (
        <div className="md:hidden border-t border-[var(--color-rule)] bg-[var(--color-paper)] px-6 py-4 space-y-1">
          <div className="mb-3 bg-[var(--color-crimson)] px-3 py-2 text-[var(--color-paper)]">
            <p className="text-[10px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.12em] leading-snug">
              {availability}
            </p>
            <p className="mt-1 text-[10px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.12em] leading-snug">
              {availabilityFocus}
            </p>
          </div>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block py-2 font-[family-name:var(--font-sans)] uppercase tracking-[0.16em] text-sm ${
                pathname === item.href ? "text-[var(--color-crimson)]" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
          <a
            href="/resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block py-2 font-[family-name:var(--font-sans)] uppercase tracking-[0.16em] text-sm"
          >
            Résumé
          </a>
        </div>
      )}
    </header>
  );
}
