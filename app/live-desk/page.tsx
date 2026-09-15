"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import type { LiveDeskItem } from "@/lib/github";

const POLL_MS = 45_000;

type ApiOk = {
  items: LiveDeskItem[];
  fetchedAt: number;
  username: string;
};

type ApiErr = { error: string };

function formatSyncAge(ms: number) {
  const secs = Math.floor((Date.now() - ms) / 1000);
  if (secs < 5) return "just now";
  if (secs < 60) return `${secs}s ago`;
  return `${Math.floor(secs / 60)}m ago`;
}

function formatStamp(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function LiveDeskPage() {
  const [items, setItems] = useState<LiveDeskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "push" | "pr">("all");

  const fetchFeed = useCallback(async (initial = false) => {
    if (!initial) setSyncing(true);
    try {
      const res = await fetch("/api/live-desk", { cache: "no-store" });
      const data = (await res.json()) as ApiOk | ApiErr;
      if (!res.ok || "error" in data) {
        setError("error" in data ? data.error : "Could not load activity.");
        return;
      }
      setError(null);
      setLastFetchedAt(data.fetchedAt);
      setItems(data.items);
    } catch {
      setError("Could not load activity.");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(true);
    const interval = setInterval(() => fetchFeed(false), POLL_MS);
    return () => clearInterval(interval);
  }, [fetchFeed]);

  const visible = useMemo(() => {
    if (filter === "push") return items.filter((i) => i.type === "PushEvent");
    if (filter === "pr") return items.filter((i) => i.type.includes("PullRequest"));
    return items;
  }, [filter, items]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <header className="border-b-2 border-[var(--color-rule)] pb-6 mb-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl">
                Live Desk
              </h1>
              <span className="mb-2 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] font-[family-name:var(--font-sans)] text-[var(--color-crimson)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-crimson)] opacity-50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-crimson)]" />
                </span>
                Live · GitHub
              </span>
            </div>
            <p className="mt-3 max-w-xl text-[var(--color-ink-muted)]">
              A running record of what I am building, testing, learning, and shipping.
            </p>
          </div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
            {syncing ? "Syncing…" : lastFetchedAt ? `Updated ${formatSyncAge(lastFetchedAt)}` : "Connecting"}
            {" · "}
            @Griffins2005
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              ["all", "All activity"],
              ["push", "Commits"],
              ["pr", "Pull requests"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)] border ${
                filter === id
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)] border-[var(--color-ink)]"
                  : "border-[var(--color-rule)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-[1.6fr_0.8fr] gap-10">
        <div>
          {loading && (
            <p className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading dispatches…
            </p>
          )}
          {!loading && error && <p className="text-sm">{error}</p>}
          {!loading && !error && visible.length === 0 && (
            <p className="text-sm text-[var(--color-ink-muted)]">No recent activity.</p>
          )}
          <ol>
            {visible.map((item) => {
              const isRedacted = item.visibility !== "public";
              const href = !isRedacted ? item.link || item.repoUrl : undefined;
              return (
                <li
                  key={item.id}
                  className="grid sm:grid-cols-[7rem_1fr] gap-3 border-b border-[var(--color-rule)] py-6"
                >
                  <time
                    dateTime={item.createdAt}
                    className="text-[11px] uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-crimson)]"
                  >
                    {formatStamp(item.createdAt)}
                  </time>
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-xl leading-snug">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {item.title}
                        </a>
                      ) : (
                        item.title
                      )}
                    </p>
                    {!isRedacted && item.body && (
                      <p className="mt-2 text-sm text-[var(--color-ink-muted)]">{item.body}</p>
                    )}
                    <p className="mt-2 text-[11px] uppercase tracking-[0.12em] font-[family-name:var(--font-sans)] text-[var(--color-ink-muted)]">
                      {isRedacted ? item.visibility.replace("-", " ") : item.repo.split("/")[1] ?? item.repo}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <aside className="border border-[var(--color-rule)] p-5 h-fit">
          <p className="kicker mb-3">Now</p>
          <ul className="space-y-2 text-sm">
            <li>Building: agent evaluation and observability</li>
            <li>Learning: ML systems and AI infrastructure</li>
            <li>Current focus: ORCA, Noteleaf</li>
          </ul>
          <p className="kicker mt-6 mb-2">Latest</p>
          <ol className="space-y-2 text-sm text-[var(--color-ink-muted)]">
            {items.slice(0, 4).map((item) => (
              <li key={`side-${item.id}`}>{item.title}</li>
            ))}
          </ol>
          <button
            onClick={() => fetchFeed(false)}
            className="mt-6 w-full border border-[var(--color-rule)] py-2 text-[11px] uppercase tracking-[0.14em] font-[family-name:var(--font-sans)]"
          >
            Retry
          </button>
        </aside>
      </div>
    </div>
  );
}
