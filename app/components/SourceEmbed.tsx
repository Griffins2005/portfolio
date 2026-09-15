import type { FieldNote } from "@/lib/content";

export default function SourceEmbed({ source }: { source: FieldNote["source"] }) {
  return (
    <aside className="my-10 border-2 border-[var(--color-rule)] bg-[var(--color-paper-deep)]/40">
      <p className="kicker border-b border-[var(--color-rule)] px-5 py-3">
        As published · {source.publication} · {source.date}
      </p>
      {source.iframe && (
        <div className="border-b border-[var(--color-rule)] bg-white">
          <iframe
            src={source.url}
            title={source.label}
            className="h-[28rem] w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}
      {source.quote && (
        <blockquote className="px-5 pt-5 font-[family-name:var(--font-display)] text-xl leading-snug italic">
          “{source.quote}”
        </blockquote>
      )}
      <div className="p-5">
        <p className="font-semibold leading-snug">{source.label}</p>
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block kicker"
        >
          Open original article →
        </a>
      </div>
    </aside>
  );
}
