import Image from "next/image";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { education, siteName } from "@/lib/site";
import { directory, memberships, places } from "@/lib/content";

export const metadata = createPageMetadata({
  title: "About",
  description: `${siteName} is a first-generation Cornell Bowers CIS student from Mang’u High School, Kenya, now in Ithaca, New York — building reliable AI and software.`,
  path: "/about",
  keywords: ["Griffins K. Lelgut", "Mang'u High School", "Cornell Ithaca", "first-generation college student"],
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
      />
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-10">
        <p className="kicker">Solve once. A higher local.</p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl mt-2">
          {siteName}
        </h1>
        <p className="mt-2 text-xl italic text-[var(--color-ink-muted)]">The Throughline</p>
      </header>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 items-start">
        <div className="relative aspect-[4/5] overflow-hidden border border-[var(--color-rule)]">
          <Image
            src="/headshot.jpeg"
            alt={`${siteName}, Cornell student from Mang'u High School, Kenya`}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 480px"
          />
        </div>
        <div className="space-y-5 text-lg leading-relaxed">
          <p>
            I&apos;m {siteName}, a first-generation college student at Cornell.
            My path runs from Mang&apos;u High School in Kenya to Cornell in Ithaca,
            New York — and the work is to make technology that is reliable,
            people-centered, and useful in the world it lands in.
          </p>
          <p className="text-[var(--color-ink-muted)]">
            I study {education.degree} with a {education.concentration} concentration and{" "}
            {education.minorDeclared ? "a" : "an intended"} minor in {education.minor}. Recently I interned in
            semiconductor software at Larsen &amp; Toubro Semiconductor
            Technologies, and in full-stack product at CRAIIVE.
          </p>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Also: {memberships.join(" · ")}
          </p>
        </div>
      </div>

      <section className="mt-16" aria-labelledby="places">
        <p className="kicker mb-4" id="places">
          Places
        </p>
        <div className="grid md:grid-cols-3 gap-8">
          {places.map((place) => (
            <article key={place.id} id={place.id} className="border-t-2 border-[var(--color-rule)] pt-4 scroll-mt-6">
              <h2 className="font-[family-name:var(--font-display)] text-3xl">{place.name}</h2>
              {place.chapters.map((chapter) => (
                <div key={chapter.title} className="mt-5">
                  <h3 className="font-semibold">{chapter.title}</h3>
                  {chapter.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {paragraph}
                    </p>
                  ))}
                  {chapter.related.map((item) => (
                    <Link key={item.id} href={item.href} className="mt-2 block text-sm underline underline-offset-2">
                      {item.title}
                    </Link>
                  ))}
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16 scroll-mt-6" id="contact" aria-labelledby="contact-title">
        <p className="kicker mb-4" id="contact-title">
          Directory
        </p>
        <ul className="grid sm:grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-3 text-sm">
          {directory
            .filter((link) => link.href !== "/about")
            .map((link) => (
              <li key={link.href} className="border-t border-[var(--color-rule)] pt-2">
                <a href={link.href} {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {link.label}
                </a>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
