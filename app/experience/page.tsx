import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { leadership, memberships, programs, roles } from "@/lib/content";
import OrgLogo from "@/app/components/OrgLogo";

export const metadata = createPageMetadata({
  title: "Experience — Cornell, LTSCT, CRAIIVE",
  description: `${siteName}: Applied AI Engineer at Cornell Bowers CIS, software engineering intern at Larsen & Toubro Semiconductor Technologies and CRAIIVE, TA, and SMART Kenya research.`,
  path: "/experience",
  keywords: [
    "Cornell Applied AI Engineer",
    "LTSCT software intern",
    "CRAIIVE intern",
    "SMART Cornell Kenya",
  ],
});

export default function ExperiencePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Experience", path: "/experience" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Real work. Real people. Real impact.</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          The Professional Desk
        </h1>
      </header>

      <ol className="space-y-0">
        {roles.map((role, i) => (
          <li
            key={role.id}
            id={role.id}
            className="grid md:grid-cols-[14rem_1fr] gap-4 border-b border-[var(--color-rule)] py-8 scroll-mt-6"
          >
            <div>
              <p className="font-[family-name:var(--font-sans)] text-xs uppercase tracking-[0.14em] text-[var(--color-crimson)] mb-3">
                {String(i + 1).padStart(2, "0")}
              </p>
              {role.logo && <OrgLogo src={role.logo} alt={role.org} mark={role.logoMark} seal={role.logoSeal} />}
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl">
                {role.title}
              </h2>
              <p className="mt-1 font-semibold">{role.org}</p>
              <p className="text-sm text-[var(--color-ink-muted)]">
                {role.dates} · {role.place}
              </p>
              <p className="mt-4 leading-relaxed text-[var(--color-ink-muted)]">{role.summary}</p>
              {role.pages.length > 0 && (
                <dl className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-4">
                  {role.pages.map((page) => (
                    <div key={page.heading}>
                      <dt className="kicker">{page.heading}</dt>
                      {page.paragraphs.map((paragraph) => (
                        <dd key={paragraph} className="mt-1 text-sm leading-relaxed">
                          {paragraph}
                        </dd>
                      ))}
                    </div>
                  ))}
                </dl>
              )}
              {role.related.length > 0 && (
                <p className="mt-4 text-sm text-[var(--color-ink-muted)]">
                  See also:{" "}
                  {role.related.map((item, index) => (
                    <span key={item.id}>
                      {index > 0 && " · "}
                      <Link href={item.href} className="underline underline-offset-2">
                        {item.title}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14 grid md:grid-cols-2 gap-10">
        <div>
          <p className="kicker mb-4">Selective programs</p>
          <ul className="space-y-4">
            {programs.map((p) => (
              <li key={p.id} id={p.id} className="border-t border-[var(--color-rule)] pt-3 scroll-mt-6">
                <p className="font-[family-name:var(--font-display)] text-xl">{p.name}</p>
                <p className="text-sm text-[var(--color-ink-muted)]">{p.detail}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="kicker mb-4">Leadership</p>
          {leadership.map((l) => (
            <div key={l.id} id={l.id} className="border-t border-[var(--color-rule)] pt-3 scroll-mt-6">
              <p className="font-[family-name:var(--font-display)] text-xl">{l.title}</p>
              <p className="text-sm">{l.org}</p>
              <p className="text-sm text-[var(--color-ink-muted)]">{l.dates}</p>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">{l.detail}</p>
              {l.related.map((item) => (
                <Link key={item.id} href={item.href} className="mt-1 block text-sm underline underline-offset-2">
                  {item.title}
                </Link>
              ))}
            </div>
          ))}
          <p id="memberships" className="kicker mt-8 mb-3 scroll-mt-6">Also involved</p>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {memberships.join(" · ")}
          </p>
        </div>
      </section>
    </div>
  );
}
