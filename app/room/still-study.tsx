import Image from "next/image";
import Link from "next/link";
import { identity, records } from "@/lib/registry";
import type { ViewDecision } from "./quality";

const pages = [
  { href: "/about", title: "About", note: "Cornell, Kenya, and what I build" },
  { href: "/experience", title: "Experience", note: "Cornell AI Innovation Lab, LTSCT, CRAIIVE" },
  { href: "/work", title: "Projects", note: "ORCA, Noteleaf and the rest of the shelf" },
  { href: "/research", title: "Research", note: "AI debate, SMART Cornell" },
  { href: "/journey", title: "Journey", note: "AfroTech, SMART Kenya, Cornell" },
  { href: "/field-notes", title: "Field notes", note: "CarbonWatch Kenya and AfroTech" },
  { href: "/toolkit", title: "Toolkit", note: "Languages, AI stack, coursework" },
];

/** The room as a photograph and a table of contents, for devices that would stutter through the 3D study. */
export function StillStudy({ decision, onTry }: { decision: ViewDecision; onTry: () => void }) {
  const profile = records.find((item) => item.id === "profile");
  return (
    <main className="still">
      <header className="still-head">
        <p className="still-name">{identity.name}</p>
        <nav aria-label="Elsewhere">
          <a href={identity.social.github}>GitHub</a>
          <a href={identity.social.linkedin}>LinkedIn</a>
          <a href={`mailto:${identity.email}`}>Email</a>
        </nav>
      </header>
      <section className="still-hero">
        <div className="still-copy">
          <p className="still-kicker">
            {identity.education.degree} · {identity.education.university} · {identity.gradYear}
          </p>
          <h1>Hi, I&apos;m Griffins.</h1>
          {profile?.body?.slice(2).map((line) => <p key={line}>{line}</p>)}
          <div className="still-notice" role="note">
            <strong>Static version</strong>
            <p>
              {decision.reason ?? "You asked for the still version."} This is a photograph of the study; everything in it is on the pages
              below.
            </p>
            {decision.canTry && (
              <button type="button" onClick={onTry}>
                Try the 3D room anyway
              </button>
            )}
          </div>
        </div>
        <figure className="still-photo">
          <Image
            src="/room/still.webp"
            width={1440}
            height={772}
            priority
            sizes="(max-width: 900px) 100vw, 58vw"
            alt="The study: a desk with a CRT computer and journals, a bookcase, a television, and a window onto green highland pasture."
          />
        </figure>
      </section>
      <ul className="still-pages">
        {pages.map((page) => (
          <li key={page.href}>
            <Link href={page.href}>
              <strong>{page.title}</strong>
              <span>{page.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
