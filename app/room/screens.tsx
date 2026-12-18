"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Github, Linkedin, Mail, Power } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { aboutLines, directories, episodes, GEO_CREDIT, get, journals, MUSIC_CREDIT, projects, refFor, SPACE_CREDIT, type RoomRef } from "@/lib/room-content";
import { identity } from "@/lib/registry";
import { gradYear, siteName } from "@/lib/site";

const channels = ["About Me", "Skills", "Experience", "Community"] as const;
type Channel = (typeof channels)[number];

const skillAreas = ["skills-languages", "skills-ai-data", "skills-backend-product", "skills-infrastructure"].map((id) => {
  const item = get(id);
  return { id, area: item.title, items: item.skills?.items ?? [] };
});

const latest = journals.find((item) => /present/i.test(item.dates)) ?? journals[0];

export function Workstation() {
  const base = useMemo(() => {
    const files: Record<string, string> = {
      "about.md": aboutLines.join("\n\n"),
      "projects.txt": projects.map((item) => `${item.title} — ${item.kicker}\n${item.paragraphs[0]}`).join("\n\n"),
      "work.txt": journals
        .map((item) => `${item.title}\n${item.kicker} · ${item.dates} · ${item.place}\n${item.paragraphs[0]}`)
        .join("\n\n"),
      "contact.txt": directories.map((item) => `${item.label}  ${item.href}`).join("\n"),
      "readme.md": `Commands: help, ls, cat <file>, whoami, projects, work, note <text>, clear\n\n${GEO_CREDIT}\n\n${SPACE_CREDIT}\n\n${MUSIC_CREDIT}`,
      "notes.txt": "Local notes stay in this browser.\n",
    };
    return files;
  }, []);
  const [files, setFiles] = useState(base);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("griffins-room-notes");
      if (saved) setFiles((current) => ({ ...current, "notes.txt": saved }));
    } catch {
      /* private mode */
    }
  }, []);
  const [log, setLog] = useState("GRIFFINS.OS\nThe glass is the terminal. Type help.\n");
  const [line, setLine] = useState("");
  const logRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo(0, logRef.current.scrollHeight);
  }, [log]);

  function run(event: React.FormEvent) {
    event.preventDefault();
    const text = line.trim();
    setLine("");
    if (!text) return;
    const lower = text.toLowerCase();
    let reply = "Unknown command. Type help.";
    if (lower === "help") reply = "help, ls, cat <file>, whoami, projects, work, note <text>, clear";
    else if (lower === "ls") reply = Object.keys(files).join("   ");
    else if (lower === "whoami") reply = `${siteName} · Information Science · Cornell '${gradYear.slice(-2)}`;
    else if (lower === "projects") reply = projects.map((item) => item.title).join(" · ");
    else if (lower === "work") reply = journals.map((item) => item.title).join(" · ");
    else if (lower.startsWith("cat ")) {
      const name = text.slice(4).trim();
      reply = files[name] ?? "No such file.";
    } else if (lower.startsWith("note ")) {
      const next = `${files["notes.txt"] ?? ""}${text.slice(5).trim()}\n`;
      setFiles((current) => ({ ...current, "notes.txt": next }));
      try {
        localStorage.setItem("griffins-room-notes", next);
      } catch {
        /* private mode */
      }
      reply = "Saved to notes.txt on this browser.";
    } else if (lower === "clear") {
      setLog("");
      return;
    }
    setLog((current) => `${current}\n$ ${text}\n${reply}\n`);
  }

  return (
    <div className="crt">
      <pre ref={logRef}>{log}</pre>
      <form onSubmit={run}>
        <span>visitor@study:~$</span>
        <input
          value={line}
          onChange={(event) => setLine(event.target.value)}
          aria-label="Terminal command"
          autoFocus
          autoComplete="off"
        />
      </form>
    </div>
  );
}

export function Television({
  active = true,
  power,
  onPower,
  episode,
  onGo,
  onBack,
}: {
  active?: boolean;
  /** Whether the set is on; left out, the set keeps its own switch. */
  power?: boolean;
  onPower?: (on: boolean) => void;
  /** An episode asked for from elsewhere in the room; `nonce` changes each time. */
  episode?: { id: string; nonce: number } | null;
  onGo?: (ref: RoomRef) => void;
  /** Leave the television for the room. */
  onBack?: () => void;
}) {
  const [ownPower, setOwnPower] = useState(false);
  const on = power ?? ownPower;
  const setOn = (next: boolean | ((current: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(on) : next;
    setOwnPower(value);
    onPower?.(value);
  };
  const [channel, setChannel] = useState<Channel>("About Me");
  const [show, setShow] = useState(0);
  const [shot, setShot] = useState(0);
  const episodeNow = episodes[show];

  const asked = episode?.nonce;
  useEffect(() => {
    if (!episode) return;
    const index = episodes.findIndex((item) => item.id === episode.id);
    if (index < 0) return;
    setOn(true);
    setChannel("Community");
    setShow(index);
    setShot(0);
    // Only a new nonce is a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

  function turn(direction: number) {
    setShow((current) => (current + direction + episodes.length) % episodes.length);
    setShot(0);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!active) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const bare = tag === undefined || tag === "BODY" || tag === "CANVAS";
      if (!on) {
        if ((event.key === " " || event.key === "Enter") && bare) {
          event.preventDefault();
          setOn(true);
        }
        return;
      }
      // The tabs are a column on a wide glass and a row on a small one: either pair of arrows steps them.
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        step(-1);
      } else if ((event.key === " " || event.key === "Enter") && bare) {
        event.preventDefault();
        if (channel === "Community" && episodeNow) setShot((current) => (current + 1) % episodeNow.photos.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function step(direction: number) {
    setChannel((current) => {
      const index = channels.indexOf(current);
      return channels[(index + direction + channels.length) % channels.length];
    });
  }

  const since = latest.dates.split(/\s+[–-]\s+/)[0];

  return (
    // Off, the whole set is the switch: a touch anywhere on it turns it on.
    <div className="tv" data-channel={channel} data-power={on ? "on" : "off"} onClick={on ? undefined : () => setOn(true)}>
      {on ? (
        <div className="tv-picture">
          <div className="tv-main">
            <button type="button" className="tv-card tv-back" onClick={onBack}>
              <span>Go Back</span>
              <i aria-hidden="true">
                <ChevronLeft />
              </i>
            </button>

            {channel === "About Me" && (
              <div className="tv-page tv-about-page">
                <article className="tv-card tv-hero">
                  <div>
                    <p className="tv-tags">
                      <span className="tv-pill">About Me</span>
                      <span className="tv-chip">{identity.availabilityFocus}</span>
                    </p>
                    <h2>{identity.name}</h2>
                    <p>{aboutLines[2]}</p>
                    <p className="tv-compact-only">
                      B.S. {identity.education.degree}, {identity.education.university}, class of {identity.gradYear}. Seeking
                      Summer 2027 internships in software engineering and machine learning.
                    </p>
                  </div>
                  <aside className="tv-highlight">
                    <small>Currently</small>
                    <strong>{latest.title}</strong>
                    <span>
                      {latest.kicker}, since {since}
                    </span>
                  </aside>
                </article>
                <div className="tv-pair">
                  <article className="tv-card">
                    <span className="tv-pill">Education</span>
                    <h3>{identity.education.university}</h3>
                    <p className="tv-sub">Bowers College of Computing and Information Science</p>
                    <p>
                      B.S. in {identity.education.degree}, with a concentration in {identity.education.concentration}.
                    </p>
                    <p className="tv-tags tv-end">
                      <span className="tv-chip tv-chip-grey">Class of {identity.gradYear}</span>
                      <span className="tv-chip">{identity.location}</span>
                    </p>
                  </article>
                  <article className="tv-card">
                    <span className="tv-pill">Availability</span>
                    <h3>Summer 2027 internships</h3>
                    <p className="tv-sub">Software engineering · Machine learning</p>
                    <p>Also available for a co-op term in spring or fall 2027.</p>
                    <p className="tv-score tv-end">
                      <span>Projects built</span>
                      <b>{projects.length}</b>
                    </p>
                  </article>
                </div>
                <article className="tv-card tv-row">
                  <span className="tv-pill">Core Focus</span>
                  <p className="tv-tags">
                    {skillAreas.map((area) => (
                      <span key={area.id} className="tv-chip">
                        {area.area}
                      </span>
                    ))}
                  </p>
                </article>
              </div>
            )}

            {channel === "Skills" && (
              <div className="tv-page tv-grid tv-skills">
                {skillAreas.map((area) => (
                  <article key={area.id} className="tv-card">
                    <span className="tv-pill">{area.area}</span>
                    <p className="tv-tags">
                      {area.items.map((item) => (
                        <span key={item} className="tv-chip">
                          {item}
                        </span>
                      ))}
                    </p>
                    <p className="tv-compact-only">{area.items.join(" · ")}</p>
                  </article>
                ))}
              </div>
            )}

            {channel === "Experience" && (
              <div className="tv-page tv-grid tv-roles">
                {journals.map((item) => (
                  <button key={item.id} type="button" className="tv-card tv-role" onClick={() => onGo?.(refFor(item.id))}>
                    <span className="tv-pill">{item.dates}</span>
                    <strong>{item.title}</strong>
                    <small>{item.kicker}</small>
                    <em>{item.place}</em>
                  </button>
                ))}
                <p className="tv-note">Select a role to open its journal on the desk.</p>
              </div>
            )}

            {channel === "Community" && episodeNow && (
              <div className="tv-page tv-episode">
                <div className="tv-card tv-photo">
                  <Image
                    key={episodeNow.photos[shot]?.src}
                    src={episodeNow.photos[shot]?.src ?? ""}
                    alt={`${episodeNow.photos[shot]?.alt}: photograph ${shot + 1} of ${episodeNow.photos.length}`}
                    fill
                    sizes="(max-width: 760px) 50vw, 40vw"
                  />
                  <div className="tv-photo-bar">
                    <button type="button" onClick={() => turn(-1)} aria-label="Previous episode">
                      <ChevronLeft />
                    </button>
                    <button type="button" onClick={() => setShot((current) => (current + 1) % episodeNow.photos.length)}>
                      Photo {shot + 1} of {episodeNow.photos.length}
                    </button>
                    <button type="button" onClick={() => turn(1)} aria-label="Next episode">
                      <ChevronRight />
                    </button>
                  </div>
                </div>
                <article className="tv-card">
                  <span className="tv-pill">
                    Episode {show + 1} of {episodes.length}
                  </span>
                  <h3>{episodeNow.title}</h3>
                  <p className="tv-sub">
                    {episodeNow.where} · {episodeNow.when}
                  </p>
                  <p className="tv-episode-text">{episodeNow.text}</p>
                  <div className="tv-controls tv-end">
                    {episodeNow.related.map((ref) => (
                      <button key={ref.id} type="button" onClick={() => onGo?.(ref)}>
                        {ref.label}
                      </button>
                    ))}
                    {episodeNow.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        {...(/^https?:/.test(link.href) ? { target: "_blank", rel: "noreferrer" } : {})}
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                </article>
              </div>
            )}

            <footer className="tv-connect" aria-label="Connect">
              <span>Connect</span>
              <a href={identity.social.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                <Linkedin />
              </a>
              <a href={identity.social.github} target="_blank" rel="noreferrer" aria-label="GitHub">
                <Github />
              </a>
              <a href={`mailto:${identity.email}`} aria-label="Email">
                <Mail />
              </a>
              <span className="tv-chip tv-chip-grey">{identity.email}</span>
              <span className="tv-chip">{identity.location}</span>
            </footer>
          </div>

          <nav className="tv-channels" aria-label="Channels">
            <button type="button" className="tv-channels-back" onClick={onBack} aria-label="Go back">
              <ChevronLeft />
            </button>
            {channels.map((item) => (
              <button key={item} className={item === channel ? "on" : ""} onClick={() => setChannel(item)} type="button">
                <span>{item}</span>
              </button>
            ))}
          </nav>
        </div>
      ) : (
        <p className="tv-standby" aria-hidden="true">
          Tap anywhere on the screen, or press the power button, to turn it on.
        </p>
      )}

      <div className="tv-chin">
        <span className="tv-brand">GRIFFINS</span>
        <button
          type="button"
          className="tv-power"
          aria-pressed={on}
          aria-label={on ? "Turn the television off" : "Turn the television on"}
          onClick={(event) => {
            event.stopPropagation();
            setOn((current) => !current);
          }}
        >
          <Power aria-hidden="true" />
          <span>{on ? "Standby" : "Power"}</span>
        </button>
        <i className="tv-led" aria-hidden="true" />
      </div>
    </div>
  );
}
