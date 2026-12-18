"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveDeskItem } from "@/lib/github";
import { get, ofKind, order, records, type ContentRecord } from "@/lib/registry";
import { aboutLines, directories, nowLines, places, refFor, type RoomRef } from "@/lib/room-content";

/** Something to follow from an answer: a web link, another command, or another object in the room. */
type Jump = { label: string; href?: string; external?: boolean; command?: string; go?: RoomRef };
type Out = { text: string; jumps?: Jump[]; live?: "activity" };
type Entry = { id: number; kind: "in" | "out"; text: string; jumps?: Jump[] };

// The keys under the screen: the archive's sections, one press each.
const KEYS: [string, string][] = [
  ["about", "about"],
  ["work", "work"],
  ["projects", "projects --all"],
  ["research", "research"],
  ["skills", "skills --evidence"],
  ["courses", "coursework"],
  ["programs", "programs"],
  ["community", "community"],
  ["places", "places"],
  ["activity", "activity"],
  ["résumé", "resume"],
  ["contact", "contact"],
];

const HELP = [
  "about               who I am",
  "work                every role, newest first",
  "projects [--all]    the five on the shelf; --all adds the rest",
  "research            AI Debate, SMART Cornell",
  "skills [--evidence] what I use, and the work that used it",
  "coursework          Cornell courses",
  "programs            AI4ALL, CodePath, Capital One",
  "community           clubs, leadership, the television",
  "places              the three pins on the globe",
  "activity            recent GitHub activity, live",
  "resume · contact",
  "open <name>         one record in full, e.g. open orca",
  "ls · clear",
  "",
  "Or ask in a sentence. I only answer from what is on record.",
].join("\n");

// Words a visitor is likely to type for a record whose title is something else.
const ALIASES: Record<string, string> = {
  carbonwatch: "smart-carbonwatch",
  carbon: "smart-carbonwatch",
  debate: "ai-debate",
  lab: "ai-innovation-lab",
  "innovation lab": "ai-innovation-lab",
  ta: "info1300-ta",
  "info 1300": "info1300-ta",
  "l&t": "ltsct",
  larsen: "ltsct",
  amrc: "amrc",
  east: "east-treasurer",
  afrotech: "story-afrotech",
  redbud: "story-redbud",
  "red bud": "story-redbud",
  blockchain: "cornell-blockchain",
  copilot: "cf-ai-api-copilot",
  cloudflare: "cf-ai-api-copilot",
  summarizer: "news-summarizer",
  bank: "bank-marketing",
  eidolon: "town-simulator",
  "town simulator": "town-simulator",
  town: "town-simulator",
  mandate: "mandategraph",
  "go no go": "go-no-go",
  "go/no-go": "go-no-go",
  gonogo: "go-no-go",
  kenya: "place-kenya",
  uasin: "place-kenya",
  "mang'u": "place-kenya",
  mangu: "place-kenya",
  ithaca: "place-ithaca",
  cornell: "place-ithaca",
  bengaluru: "place-bengaluru",
  bangalore: "place-bengaluru",
  india: "place-bengaluru",
};

const name = (item: ContentRecord) => item.role?.spine ?? item.title;

function lookup(raw: string): ContentRecord | undefined {
  const q = raw.trim().toLowerCase();
  if (!q) return undefined;
  const exact = records.find(
    (item) =>
      item.id === q ||
      item.title.toLowerCase() === q ||
      item.fullTitle?.toLowerCase() === q ||
      item.role?.spine?.toLowerCase() === q ||
      item.project?.slug === q,
  );
  if (exact) return exact;
  if (ALIASES[q]) return get(ALIASES[q]);
  // In a sentence: the longest title that appears in it wins, so "noteleaf api" is not read as "api".
  const named = records
    .filter((item) => item.title.length > 3 && q.includes(item.title.toLowerCase()))
    .sort((a, b) => b.title.length - a.title.length)[0];
  if (named) return named;
  const alias = Object.keys(ALIASES)
    .filter((word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(q))
    .sort((a, b) => b.length - a.length)[0];
  return alias ? get(ALIASES[alias]) : undefined;
}

/** The way to a record from here: its own object in the room if it has one, else its page on this screen. */
function jumpTo(id: string): Jump {
  const ref = refFor(id);
  return ref.to === "crt" ? { label: name(get(id)), command: ref.command } : { label: ref.label, go: ref };
}

function describe(item: ContentRecord): Out {
  const head = item.role && item.kind === "role" ? `${item.role.title} — ${item.role.org}` : `${item.fullTitle ?? item.title}${item.kicker ? ` — ${item.kicker}` : ""}`;
  const meta = [item.dates, item.place].filter(Boolean).join(" · ");
  const lines = [head];
  if (meta) lines.push(meta);
  if (item.project?.archived) lines.push("Archived work: kept on record, not on the shelf.");
  else if (item.project && !item.featured) lines.push("Not one of the five books: on record here and on its page.");
  if (item.pages) {
    lines.push("", item.summary);
    for (const page of item.pages) lines.push("", `[ ${page.heading} ]`, ...page.paragraphs);
  } else if (item.geo) {
    for (const chapter of item.geo.chapters) lines.push("", `[ ${chapter.title} ]`, ...chapter.paragraphs);
  } else {
    lines.push("", ...(item.body ?? [item.summary]));
  }
  if (item.project?.outcome) lines.push("", `Outcome: ${item.project.outcome}`);
  if (item.stack?.length) lines.push("", `Stack: ${item.stack.join(", ")}`);
  if (item.skills) lines.push("", ...evidenceLines(item));
  if (item.courses) lines.push("", ...item.courses.map((course) => `  ${course}`));

  const jumps: Jump[] = [];
  const own = refFor(item.id);
  if (own.to !== "crt") jumps.push({ label: `Go to it: ${own.label}`, go: own });
  for (const link of item.links ?? []) jumps.push({ label: link.label, href: link.href, external: link.external });
  if (item.route && !(item.links ?? []).some((link) => link.href === item.route)) jumps.push({ label: "As a page", href: item.route });
  for (const id of item.relatedIds ?? []) jumps.push(jumpTo(id));
  return { text: lines.join("\n"), jumps };
}

function evidenceLines(item: ContentRecord) {
  return (item.skills?.evidence ?? []).map((proof) =>
    proof.ids.length
      ? `  ${proof.tech} → ${proof.ids.map((id) => name(get(id))).join(", ")}`
      : `  ${proof.tech} — listed, with no project here that shows it`,
  );
}

const roleLine = (item: ContentRecord) =>
  [`${item.role?.title} — ${item.role?.org}`, [item.dates, item.place].filter(Boolean).join(" · "), item.summary].join("\n");

function reply(raw: string): Out {
  const q = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return { text: "" };
  if (q === "clear") return { text: "\0" };
  if (q === "help" || q === "?") return { text: HELP };

  const opened = q.match(/^(?:open|cat|show|read)\s+(.+)$/);
  if (opened) {
    const item = lookup(opened[1]);
    return item ? describe(item) : { text: `Nothing on record is called "${opened[1]}". Type ls to see what is.` };
  }
  if (q === "ls") {
    const groups: [string, ContentRecord[]][] = [
      ["roles", ofKind("role")],
      ["projects", ofKind("project")],
      ["research", ofKind("research")],
      ["notes", ofKind("note")],
      ["community", [...ofKind("leadership"), ...ofKind("membership"), ...ofKind("story")]],
      ["programs", ofKind("program")],
      ["skills", [...ofKind("skill"), ...ofKind("coursework")]],
      ["places", ofKind("place")],
    ];
    return { text: groups.map(([label, items]) => `${label}\n  ${items.map((item) => item.id).join("  ")}`).join("\n") + "\n\nopen <name> reads one." };
  }
  if (/^(about|whoami|who am i|who are you|hello|hi|hey)\b/.test(q)) {
    return {
      text: aboutLines.join("\n\n"),
      jumps: [{ label: "As a page", href: "/about" }, { label: "Résumé", href: "/resume.pdf", external: true }, ...order.places.map(jumpTo)],
    };
  }
  if (/^(work|experience|jobs?|roles?|chronology)\b/.test(q)) {
    const lead = get("east-treasurer");
    return {
      text: [
        "Every role on record, newest first. Five of them are the journals on the desk.",
        ...order.experience.map((id) => roleLine(get(id))),
        `Leadership\n${lead.kicker} — ${lead.title}\n${lead.dates}\n${lead.summary}`,
      ].join("\n\n"),
      jumps: [...order.experience.map(jumpTo), jumpTo("east-treasurer"), { label: "As a page", href: "/experience" }],
    };
  }
  if (/^(projects?|built|build)\b/.test(q)) {
    const all = /--all|\ball\b|archive/.test(q);
    const line = (id: string) => {
      const item = get(id);
      return `${item.fullTitle ?? item.title} — ${item.kicker}\n${item.summary}`;
    };
    // Off the shelf there are two kinds: work with no book of its own, and earlier work kept for the record.
    const shelf: readonly string[] = order.library;
    const rest = order.work.filter((id) => !shelf.includes(id));
    const further = rest.filter((id) => !get(id).project?.archived);
    const archive = rest.filter((id) => get(id).project?.archived);
    return {
      text: [
        "On the shelf",
        ...order.library.map(line),
        ...(all
          ? [...(further.length ? ["Also built — no book of its own", ...further.map(line)] : []), ...(archive.length ? ["Archive — earlier work, kept on record", ...archive.map(line)] : [])]
          : [`projects --all adds ${rest.length} more.`]),
      ].join("\n\n"),
      jumps: [...order.library.map(jumpTo), ...(all ? rest.map(jumpTo) : [{ label: "projects --all", command: "projects --all" }]), { label: "As a page", href: "/work" }],
    };
  }
  if (/^research\b/.test(q)) {
    return {
      text: order.researchShelf
        .map((id) => {
          const item = get(id);
          return `${item.fullTitle ?? item.title}\n${item.kicker} · ${item.dates}\n${item.summary}`;
        })
        .join("\n\n"),
      jumps: [...order.researchShelf.map(jumpTo), jumpTo("smart"), { label: "As a page", href: "/research" }],
    };
  }
  if (/^(skills?|stack|toolkit|tech)\b/.test(q)) {
    const proof = /--evidence|evidence|proof|where/.test(q);
    const areas = ofKind("skill");
    return {
      text: areas
        .map((area) => (proof ? [area.title, ...evidenceLines(area)].join("\n") : `${area.title}\n  ${area.skills?.items.join(", ")}`))
        .concat(proof ? [] : ["skills --evidence shows where each was used."])
        .join("\n\n"),
      jumps: [...(proof ? [] : [{ label: "skills --evidence", command: "skills --evidence" }]), { label: "coursework", command: "coursework" }, { label: "As a page", href: "/toolkit" }],
    };
  }
  if (/^(coursework|courses?|classes)\b/.test(q)) {
    return {
      text: ofKind("coursework")
        .map((group) => [group.title, ...(group.courses ?? []).map((course) => `  ${course}`)].join("\n"))
        .join("\n\n"),
      jumps: [jumpTo("ai-debate"), { label: "As a page", href: "/toolkit" }],
    };
  }
  if (/^programs?\b/.test(q)) {
    return {
      text: order.programs.map((id) => `${get(id).title} — ${get(id).summary}`).join("\n"),
      jumps: [{ label: "As a page", href: "/experience" }],
    };
  }
  if (/^(community|clubs?|memberships?|leadership)\b/.test(q)) {
    const lead = get("east-treasurer");
    return {
      text: [
        `${lead.kicker} — ${lead.title}\n${lead.dates}\n${lead.summary}`,
        `Member\n${order.memberships.map((id) => `  ${get(id).title}`).join("\n")}`,
        "The photographs are on the television, Community channel.",
      ].join("\n\n"),
      jumps: [...order.community.map(jumpTo), jumpTo("cornell-blockchain"), { label: "As a page", href: "/journey" }],
    };
  }
  if (/^(places?|globe|map)\b/.test(q)) {
    return {
      text: places.map((place) => `${place.name}\n  ${place.chapters.map((chapter) => chapter.title).join(" · ")}`).join("\n\n"),
      jumps: order.places.map(jumpTo),
    };
  }
  if (/^(activity|github|commits?|live)\b/.test(q)) return { text: "Reading the feed…", live: "activity" };
  if (q === "now") return { text: nowLines.join("\n"), jumps: [{ label: "activity", command: "activity" }] };
  if (/^(resume|résumé|cv)\b/.test(q)) {
    return { text: get("resume").summary, jumps: [{ label: "Open the résumé", href: "/resume.pdf", external: true }] };
  }
  if (/^(contact|email|reach|links?|linkedin)\b/.test(q)) {
    return {
      text: directories.map((item) => `${item.label.padEnd(13)}${item.href.replace(/^mailto:/, "")}`).join("\n"),
      jumps: directories.map((item) => ({ label: item.label, href: item.href, external: item.external })),
    };
  }
  if (/\b(chelsea|football|soccer)\b/.test(q)) {
    return { text: "Chelsea is the club. This screen does not play matches, broadcast clips, or songs that are not ours to show." };
  }

  // A sentence: a record named in it, or else the section it is about.
  const item = lookup(q);
  if (item) return describe(item);
  if (/\b(intern|interned|job|role|experience|worked)\b/.test(q)) return reply("work");
  if (/\b(project|projects|built|build|made)\b/.test(q)) return reply("projects --all");
  if (/\b(research|paper|study|fieldwork)\b/.test(q)) return reply("research");
  if (/\b(skill|skills|language|languages|stack|tools|know)\b/.test(q)) return reply("skills --evidence");
  if (/\b(course|courses|class|classes|major|degree|school|studies|study)\b/.test(q)) return reply("about");
  if (/\b(club|clubs|community|friends|conference)\b/.test(q)) return reply("community");
  if (/\b(home|where|from)\b/.test(q)) return describe(get("place-kenya"));
  if (/\b(read|reading|book|books|poem|poetry)\b/.test(q)) return describe(get("reading-journal"));
  return { text: "Nothing on record matches that. Type help for the sections, or ls for every record." };
}

const stamp = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/**
 * The live feed, as lines. Work outside a public repository of the owner's is counted and nothing
 * more: the server has already removed its details, and nothing but its redacted title is printed here.
 */
async function activity(): Promise<Out> {
  const now = `Now\n${nowLines.map((line) => `  ${line}`).join("\n")}`;
  try {
    const res = await fetch("/api/live-desk", { cache: "no-store" });
    const data = (await res.json()) as { items?: LiveDeskItem[]; error?: string };
    if (!res.ok || !data.items) return { text: `${now}\n\nGitHub\n  ${data.error ?? "The feed could not be read."}`, jumps: [{ label: "Live Desk page", href: "/live-desk" }] };
    const lines = data.items.slice(0, 10).map((item) => {
      if (item.visibility !== "public") return `  ${stamp(item.createdAt)}  ${item.title}`;
      return `  ${stamp(item.createdAt)}  ${item.title} · ${item.repo.split("/")[1] ?? item.repo}`;
    });
    return {
      text: `${now}\n\nGitHub, latest first\n${lines.length ? lines.join("\n") : "  No recent activity."}`,
      jumps: [{ label: "Live Desk page", href: "/live-desk" }, { label: "GitHub", href: get("link-github").links?.[0].href, external: true }],
    };
  } catch {
    return { text: `${now}\n\nGitHub\n  The feed could not be reached.`, jumps: [{ label: "Live Desk page", href: "/live-desk" }] };
  }
}

export function Terminal({
  active,
  command,
  onGo,
}: {
  active: boolean;
  /** A command sent from elsewhere in the room; `nonce` changes each time so the same one can be sent twice. */
  command?: { text: string; nonce: number } | null;
  onGo?: (ref: RoomRef) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, kind: "out", text: "The archive. Press a key below, or ask in a sentence. I only answer from what is on record." },
  ]);
  const [line, setLine] = useState("");
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const serial = useRef(1);

  // An answer is read from its first line: the question that asked for it goes to the top of the
  // screen and stays there while the answer is typed, however long it runs. The log can only scroll
  // as far as it has text, so the question is moved again as each piece of the answer arrives; once
  // the answer is whole (the draft stops changing) the scroll is the reader's.
  useEffect(() => {
    const log = scroller.current;
    if (!log) return;
    const asked = log.querySelectorAll<HTMLElement>(".chat-you");
    const from = asked[asked.length - 1];
    log.scrollTop = from ? from.offsetTop - log.offsetTop : 0;
  }, [entries, draft]);

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true });
  }, [active]);

  const last = entries[entries.length - 1];
  const typing = Boolean(last && last.kind === "out" && draft.length < last.text.length);

  const typedFrom = useRef(0);
  useEffect(() => {
    if (!last || last.kind !== "out" || draft.length >= last.text.length) return;
    if (draft.length === 0) typedFrom.current = performance.now();
    // Paced by the clock, not by timer ticks, so an answer arrives in about two seconds even when a
    // busy main thread delays the ticks.
    const step = Math.max(2, Math.ceil(last.text.length / 160));
    const id = window.setTimeout(() => {
      const due = Math.ceil(((performance.now() - typedFrom.current) / 2000) * last.text.length);
      setDraft(last.text.slice(0, Math.max(draft.length + step, due)));
    }, 12);
    return () => window.clearTimeout(id);
  }, [draft, last]);

  function send(text: string) {
    const next = reply(text);
    if (next.text === "\0") {
      setEntries([]);
      setDraft("");
      return;
    }
    const id = serial.current;
    serial.current += 2;
    setDraft("");
    setEntries((current) => [...current, { id, kind: "in", text }, { id: id + 1, kind: "out", text: next.text, jumps: next.jumps }]);
    if (next.live === "activity") {
      void activity().then((out) => {
        setDraft("");
        setEntries((current) => current.map((entry) => (entry.id === id + 1 ? { ...entry, text: out.text, jumps: out.jumps } : entry)));
      });
    }
  }

  const sendRef = useRef(send);
  sendRef.current = send;
  const nonce = command?.nonce;
  useEffect(() => {
    if (command) sendRef.current(command.text);
    // Only a new nonce is a new command.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  function run(event: React.FormEvent) {
    event.preventDefault();
    const text = line.trim();
    setLine("");
    if (text) send(text);
  }

  return (
    <div className="term">
      <div className="term-log" ref={scroller}>
        {entries.map((entry, index) => {
          const isLast = index === entries.length - 1;
          const text = entry.kind === "out" && isLast ? draft : entry.text;
          return (
            <div className={entry.kind === "in" ? "chat-you" : "chat-him"} key={entry.id}>
              <span>{entry.kind === "in" ? "you" : "room"}</span>
              {text}
              {entry.kind === "out" && isLast && typing ? "▍" : ""}
              {entry.jumps && entry.jumps.length > 0 && !(isLast && typing) && (
                <p className="term-jumps">
                  {entry.jumps.map((jump) =>
                    jump.href ? (
                      <a key={`${jump.label}-${jump.href}`} href={jump.href} {...(jump.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                        {jump.label}
                      </a>
                    ) : (
                      <button
                        key={`${jump.label}-${jump.command ?? jump.go?.id}`}
                        type="button"
                        onClick={() => {
                          if (jump.go) onGo?.(jump.go);
                          else if (jump.command) send(jump.command);
                        }}
                      >
                        {jump.label}
                      </button>
                    ),
                  )}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="term-keys" role="toolbar" aria-label="Archive sections">
        {KEYS.map(([label, text]) => (
          <button key={label} type="button" disabled={typing} onClick={() => send(text)}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={run}>
        <span>griffins@study:~$</span>
        <input
          ref={inputRef}
          value={line}
          onChange={(event) => setLine(event.target.value)}
          aria-label="Ask the terminal"
          placeholder="ask about the work"
          autoComplete="off"
          spellCheck={false}
          disabled={typing}
        />
      </form>
    </div>
  );
}
