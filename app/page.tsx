import Image from "next/image";
import Link from "next/link";
import { roles, stats, work, programs, leadership, fieldNotes } from "@/lib/content";
import { createPageMetadata } from "@/lib/seo";
import { defaultDescription, defaultTitle, siteName } from "@/lib/site";
import OrgLogo from "./components/OrgLogo";

export const metadata = createPageMetadata({
  title: defaultTitle,
  description: defaultDescription,
  path: "/",
  absoluteTitle: true,
  keywords: [
    "Griffins K. Lelgut",
    "Cornell software engineer",
    "SWE intern",
    "applied AI Cornell",
    "CarbonWatch Kenya",
  ],
});

export default function Home() {
  const featured = work.slice(0, 3);
  const note = fieldNotes[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <section className="grid lg:grid-cols-[1.05fr_1.2fr_0.85fr] gap-8 lg:gap-10 items-start border-b-2 border-[var(--color-rule)] pb-10">
        <div className="relative order-2 lg:order-1 mx-auto w-full max-w-sm lg:max-w-none aspect-[4/5] overflow-hidden border border-[var(--color-rule)]">
          <Image
            src="/headshot.jpeg"
            alt={`${siteName}, Cornell Information Science student in Ithaca, New York`}
            fill
            className="object-cover object-[center_12%]"
            priority
            sizes="(max-width: 1024px) 100vw, 360px"
          />
        </div>

        <div className="order-1 lg:order-2">
          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-[3.4rem] leading-[0.95] font-bold">
            <span className="sr-only">{siteName}. </span>
            Building intelligent systems for the real world.
          </h1>
          <p className="mt-6 text-base sm:text-lg leading-relaxed text-[var(--color-ink-muted)]">
            {siteName} builds accountable AI products, validation
            infrastructure, and human-centered software across research,
            startups, and global engineering teams.
          </p>
          <p className="mt-3 kicker">Cornell Bowers CIS · Information Science</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/work"
              className="bg-[var(--color-crimson)] px-5 py-2.5 text-[11px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.16em] text-[var(--color-paper)]"
            >
              Explore the work
            </Link>
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="border border-[var(--color-rule)] px-5 py-2.5 text-[11px] font-[family-name:var(--font-sans)] font-semibold uppercase tracking-[0.16em]"
            >
              Download résumé
            </a>
          </div>
        </div>

        <aside className="order-3 border-l-0 lg:border-l border-[var(--color-rule)] lg:pl-8">
          <p className="kicker mb-4">The Brief</p>
          <ul className="space-y-5">
            {stats.map((s) => (
              <li key={s.label} className="border-b border-[var(--color-rule)]/30 pb-4">
                <p className="font-[family-name:var(--font-display)] text-4xl font-bold text-[var(--color-crimson)]">
                  {s.value}
                </p>
                <p className="mt-1 text-sm leading-snug text-[var(--color-ink-muted)]">
                  {s.label}
                </p>
              </li>
            ))}
          </ul>
        </aside>
      </section>

      <section className="py-12 border-b border-[var(--color-rule)]">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="kicker">Independent builds</p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl mt-2">
              Ideas owned from problem to product.
            </h2>
          </div>
          <Link href="/work" className="hidden sm:inline kicker hover:underline">
            All selected work →
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {featured.map((item) => (
            <article key={item.slug} className="border border-[var(--color-rule)] bg-[var(--color-paper-deep)]/40 p-5">
              <p className="kicker">{item.kicker}</p>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">{item.blurb}</p>
              <Link href="/work" className="mt-4 inline-block text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)]">
                Read case study →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="py-12 border-b border-[var(--color-rule)]">
        <p className="kicker">The professional desk</p>
        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl mt-2 mb-8">
          Turning complex problems into real-world impact.
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((role) => (
            <article key={role.org} className="border-t-2 border-[var(--color-rule)] pt-4">
              <OrgLogo
                src={role.logo}
                alt={role.org}
                mark={"logoMark" in role && role.logoMark}
                seal={"logoSeal" in role && role.logoSeal}
                className="mb-3"
              />
              <h3 className="font-[family-name:var(--font-display)] text-xl leading-tight">{role.title}</h3>
              <p className="mt-1 text-sm font-semibold">{role.org}</p>
              <p className="text-xs text-[var(--color-ink-muted)] mt-1">{role.dates}</p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">{role.summary}</p>
            </article>
          ))}
        </div>
        <Link href="/experience" className="mt-8 inline-block kicker">
          Full professional desk →
        </Link>
      </section>

      <section className="py-12 grid lg:grid-cols-[1.4fr_1fr] gap-10">
        <article>
          <p className="kicker">Field report</p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl mt-2">{note.title}</h2>
          <div className="relative mt-5 aspect-[16/8] overflow-hidden border border-[var(--color-rule)]">
            <Image src={note.image} alt={note.title} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 700px" />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--color-ink-muted)]">{note.dek}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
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
        <div className="space-y-8">
          <div>
            <p className="kicker mb-3">Selective programs</p>
            <ul className="space-y-3">
              {programs.map((p) => (
                <li key={p.name} className="border-b border-[var(--color-rule)]/25 pb-3">
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-sm text-[var(--color-ink-muted)]">{p.detail}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker mb-3">Leadership & community</p>
            {leadership.map((l) => (
              <div key={l.org}>
                <p className="font-[family-name:var(--font-display)] text-xl">{l.title}</p>
                <p className="text-sm">{l.org}</p>
                <p className="text-sm text-[var(--color-ink-muted)] mt-1">{l.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
