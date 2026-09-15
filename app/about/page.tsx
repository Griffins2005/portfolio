import Image from "next/image";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { memberships } from "@/lib/content";

export const metadata = createPageMetadata({
  title: "About",
  description: `The throughline — ${siteName}, first-generation Cornell student. Path from Mang'u High School in Kenya to Cornell in Ithaca, New York.`,
  path: "/about",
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
          The Throughline
        </h1>
      </header>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 items-start">
        <div className="relative aspect-[4/5] overflow-hidden border border-[var(--color-rule)]">
          <Image
            src="/headshot.jpeg"
            alt="Griffins Kiptanui Lelgut Too"
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 480px"
          />
        </div>
        <div className="space-y-5 text-lg leading-relaxed">
          <p>
            I&apos;m Griffins Lelgut, a first-generation college student at Cornell.
            My path runs from Mang&apos;u High School in Kenya to Cornell in Ithaca,
            New York — and the work is to make technology that is reliable,
            people-centered, and useful in the world it lands in.
          </p>
          <p className="text-[var(--color-ink-muted)]">
            I study Information Science with a Data Science concentration and a
            minor in Interactive Technology and AI. Recently I interned in
            semiconductor software at Larsen &amp; Toubro Semiconductor
            Technologies, and in full-stack product at CRAIIVE.
          </p>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Also: {memberships.join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}
