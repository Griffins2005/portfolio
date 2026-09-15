import { Github, Linkedin, Mail, Twitter } from "lucide-react";
import { email, siteName, socialUrls } from "@/lib/site";

const links = [
  { href: `mailto:${email}`, label: email, Icon: Mail, external: false },
  { href: socialUrls.linkedin, label: "LinkedIn", Icon: Linkedin, external: true },
  { href: socialUrls.github, label: "GitHub", Icon: Github, external: true },
  { href: socialUrls.twitter, label: "X", Icon: Twitter, external: true },
] as const;

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--color-rule)] bg-[var(--color-paper)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <p className="masthead-title text-center text-2xl sm:text-3xl mb-3">
          From Kenya to Cornell
        </p>
        <p className="text-center text-sm italic text-[var(--color-ink-muted)] mb-8">
          The throughline is building useful systems.
        </p>

        <nav
          aria-label="Contact"
          className="flex flex-wrap items-center justify-center gap-5 sm:gap-8 text-sm"
        >
          {links.map(({ href, label, Icon, external }) => (
            <a
              key={href}
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-flex items-center gap-2.5 hover:text-[var(--color-crimson)]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center border border-[var(--color-rule)]">
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
              </span>
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <p className="mt-8 text-center text-[11px] text-[var(--color-ink-muted)] font-[family-name:var(--font-sans)] tracking-wide">
          Designed and engineered by {siteName} · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}
