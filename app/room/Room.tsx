"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { fullText, records } from "@/lib/registry";
import {
  directories,
  GEO_CREDIT,
  journals,
  MUSIC_CREDIT,
  places,
  shelves,
  type RoomRef,
  type ShelfId,
  type Volume,
} from "@/lib/room-content";
import "./room.css";
import { Television } from "./screens";
import { decideView, qualityLabel, readQuality, rememberRoom, writeQuality, type Quality, type ViewDecision } from "./quality";
import { createSound, type RoomSound } from "./sound";
import { StillStudy } from "./still-study";
import type { Shot, StudyHandle, StudyPick } from "./study";
import { Terminal } from "./terminal";

type Target = Exclude<Shot, "rest">;
type PadKind = "work" | "projects" | "research" | "reading";

/**
 * What is written in the open book. The study lays each of these two pages onto its own page of
 * the book on the desk: the left one says what the volume is and lists its chapters, its links and
 * the other volumes it stands with; the right one is the chapter being read.
 */
function Book({
  kind,
  title,
  caption,
  indexLabel,
  active,
  entries,
  onSelect,
  onPutDown,
  onGo,
  onSide,
}: {
  kind: PadKind;
  title: string;
  caption: string;
  indexLabel: string;
  active: number;
  entries: {
    title: string;
    meta: string;
    detail?: string;
    paragraphs: readonly string[];
    pages?: Volume["pages"];
    links?: Volume["links"];
    related?: Volume["related"];
  }[];
  onSelect: (index: number) => void;
  onPutDown: () => void;
  onGo: (ref: RoomRef) => void;
  /** On a narrow window the camera holds one page at a time: ask for the other. */
  onSide: (side: "verso" | "recto") => void;
}) {
  const lead = entries[active];
  // A case study is a few short chapters; the right-hand page shows one, and each book starts at its first.
  const [page, setPage] = useState(0);
  const leaf = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setPage(0);
    onSide("recto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, active]);
  useEffect(() => {
    leaf.current?.scrollTo(0, 0);
  }, [kind, active, page]);
  const pages = lead?.pages ?? [];
  const at = Math.min(page, Math.max(0, pages.length - 1));
  const open = pages[at];
  const turn = useCallback(
    (step: number) => {
      setPage((current) => Math.max(0, Math.min(pages.length - 1, current + step)));
      onSide("recto");
    },
    [onSide, pages.length],
  );
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") turn(1);
      else if (event.key === "ArrowLeft" || event.key === "PageUp") turn(-1);
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn]);
  if (!lead) return null;
  return (
    <div className={`book-stage book-${kind}`} data-on="0">
      <section className="book-page verso" aria-label={`${lead.title}: contents`}>
        <div className="book-leaf">
          <p className="book-kicker">
            {title} · {caption}
          </p>
          <h3>{lead.title}</h3>
          {lead.detail && <p className="book-detail">{lead.detail}</p>}
          <p className="book-meta">{lead.meta}</p>
          {pages.length > 0 && (
            <ol className="book-contents" aria-label={`Chapters of ${lead.title}`}>
              {pages.map((item, index) => (
                <li key={item.heading}>
                  <button type="button" aria-current={index === at ? "true" : undefined} aria-label={`Page ${index + 1}: ${item.heading}`} onClick={() => { setPage(index); onSide("recto"); }}>
                    <span>{index + 1}</span>
                    {item.heading}
                  </button>
                </li>
              ))}
            </ol>
          )}
          {lead.links && lead.links.length > 0 && (
            <p className="book-links">
              {lead.links.map((link) => (
                <a key={link.href} href={link.href} {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                  {link.label}
                </a>
              ))}
            </p>
          )}
          {lead.related && lead.related.length > 0 && (
            <p className="book-links book-related">
              <span>See also</span>
              {lead.related.map((ref) => (
                <button key={ref.id} type="button" onClick={() => onGo(ref)}>
                  {ref.label}
                </button>
              ))}
            </p>
          )}
          <div className="book-others">
            <h4>{indexLabel}</h4>
            <ol>
              {entries.map((entry, index) => (
                <li key={entry.title}>
                  <button type="button" aria-current={index === active ? "true" : undefined} onClick={() => onSelect(index)}>
                    {entry.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <footer className="book-foot">
          <button type="button" className="book-down" onClick={onPutDown}>
            Put the book back
          </button>
          <button type="button" className="book-flip" onClick={() => onSide("recto")}>
            Read →
          </button>
        </footer>
      </section>
      <section className="book-page recto" aria-label={open ? `${lead.title}: ${open.heading}` : lead.title}>
        <div className="book-leaf" ref={leaf} tabIndex={0}>
          {open ? (
            <>
              <h4>
                <span>{at + 1}</span>
                {open.heading}
              </h4>
              {open.photos && (
                <span className="book-photos">
                  {open.photos.map((photo) => (
                    <Image key={photo.src} src={photo.src} alt={photo.alt} width={132} height={99} />
                  ))}
                </span>
              )}
              {open.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </>
          ) : (
            lead.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
          )}
        </div>
        <footer className="book-foot">
          <button type="button" className="book-flip" onClick={() => onSide("verso")}>
            ← Contents
          </button>
          {pages.length > 1 && (
            <span className="book-turn">
              <button type="button" disabled={at === 0} onClick={() => turn(-1)} aria-label="Previous page">
                ‹
              </button>
              <em>
                {at + 1} / {pages.length}
              </em>
              <button type="button" disabled={at >= pages.length - 1} onClick={() => turn(1)} aria-label={at < pages.length - 1 ? `Next page: ${pages[at + 1].heading}` : "Next page"}>
                ›
              </button>
            </span>
          )}
        </footer>
      </section>
    </div>
  );
}

function directoryLine(href: string) {
  if (href.startsWith("mailto:")) return href.slice(7);
  if (href.startsWith("/")) return href.endsWith(".pdf") ? "pdf" : "page";
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return href;
  }
}

function Directory({ onPutDown }: { onPutDown: () => void }) {
  return (
    <article className="pad pad-directory" aria-label="Telephone directory">
      <span className="pad-margin" aria-hidden="true" />
      <span className="pad-holes" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <div className="pad-sheet">
        <p className="dir-kicker">Telephone directory</p>
        <header className="pad-head">
          <h2>Directory</h2>
          <p>private exchange</p>
        </header>
        <div className="dir-list">
          {directories.map((link) => (
            <a key={link.href} className="dir-row" href={link.href} {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}>
              <span>{link.label}</span>
              <i />
              <em>{directoryLine(link.href)}</em>
            </a>
          ))}
        </div>
      </div>
      <button type="button" className="pad-down" onClick={onPutDown}>
        Put down notepad
      </button>
    </article>
  );
}

export default function Room() {
  const [phase, setPhase] = useState<"call" | "arrival" | "room">("call");
  const [target, setTarget] = useState<Target | null>(null);
  const [tvOn, setTvOn] = useState(false);
  const [section, setSection] = useState<ShelfId>("projects");
  const [book, setBook] = useState<number | null>(null);
  // The one shelf of the bookcase the camera stands close to; null frames the whole case.
  const [row, setRow] = useState<ShelfId | null>(null);
  const [journal, setJournal] = useState<number | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [chapter, setChapter] = useState(0);
  // Sent to the terminal or the television from somewhere else in the room (a "see also").
  const [command, setCommand] = useState<{ text: string; nonce: number } | null>(null);
  const [episode, setEpisode] = useState<{ id: string; nonce: number } | null>(null);
  const [rainOn, setRainOn] = useState(false);
  const [volume, setVolume] = useState(35);
  const [booted, setBooted] = useState(false);
  const [fromLight, setFromLight] = useState(false);
  const [decision, setDecision] = useState<ViewDecision | null>(null);
  const [quality, setQuality] = useState<Quality>("auto");
  const [clock, setClock] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crtRef = useRef<HTMLDivElement>(null);
  const tvRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const studyRef = useRef<StudyHandle | null>(null);
  const soundRef = useRef<RoomSound | null>(null);
  const pending = useRef<"arrival" | "room" | null>(null);
  const pickRef = useRef<(pick: StudyPick) => void>(() => {});
  const stateRef = useRef({ target, section, book, journal, placeId, row });
  stateRef.current = { target, section, book, journal, placeId, row };

  const ensureSound = useCallback(() => {
    if (!soundRef.current) soundRef.current = createSound();
    void soundRef.current?.ctx.resume();
    return soundRef.current;
  }, []);

  const clear = useCallback(() => {
    setTarget(null);
    setBook(null);
    setJournal(null);
    setPlaceId(null);
  }, []);

  /** Follow a cross-reference: go to the object in the room that keeps the related record, and open it there. */
  const go = useCallback(
    (ref: RoomRef) => {
      ensureSound()?.blip();
      setBook(null);
      setJournal(null);
      setPlaceId(null);
      if (ref.to === "book") {
        setSection(ref.shelf);
        setRow(ref.shelf);
        setBook(ref.index);
        setTarget("shelf");
      } else if (ref.to === "journal") {
        // As when a journal is picked by hand: it opens on the desk, without a flight to the stack.
        setTarget(null);
        setJournal(ref.index);
      } else if (ref.to === "tv") {
        setEpisode({ id: ref.episode, nonce: Date.now() });
        setTarget("tv");
      } else if (ref.to === "globe") {
        setPlaceId(ref.place);
        setTarget("globe");
      } else {
        setCommand({ text: ref.command, nonce: Date.now() });
        setTarget("computer");
      }
    },
    [ensureSound],
  );

  useEffect(() => {
    setChapter(0);
  }, [placeId]);

  const activate = useCallback(
    (next: Target, shelf?: ShelfId) => {
      ensureSound()?.blip();
      const current = stateRef.current;
      if (next === "phone" && current.target === "phone") {
        clear();
        return;
      }
      if (next === "globe" && current.target === "globe") {
        if (current.placeId) setPlaceId(null);
        else clear();
        return;
      }
      if (next === current.target && next !== "shelf" && current.book === null) {
        clear();
        return;
      }
      // The bookcase again while standing at it: asking for the shelf already in view steps back to the
      // room; asking for the case from one shelf steps back to the whole case.
      if (next === "shelf" && current.target === "shelf" && current.book === null && (shelf ?? null) === current.row) {
        clear();
        return;
      }
      if (next !== "globe") setPlaceId(null);
      if (shelf) setSection(shelf);
      if (next === "shelf") setRow(shelf ?? null);
      if (next === "work") {
        // Camera to the stack only — notepad opens when a journal is picked, without stealing focus.
        setBook(null);
        setJournal(null);
      } else if (next === "shelf") {
        // Same: frame the shelf; open a volume on spine/book pick so the pad does not auto-center.
        setJournal(null);
        setBook(null);
      } else {
        setBook(null);
        setJournal(null);
      }
      setTarget(next);
    },
    [clear, ensureSound],
  );

  pickRef.current = (pick) => {
    ensureSound()?.blip();
    if (pick.kind === "book") {
      // Straight to that book, from wherever it was seen: it comes down to the desk and the camera goes with it.
      setSection(pick.shelf);
      setRow(pick.shelf);
      setBook(pick.index);
      setJournal(null);
      setPlaceId(null);
      setTarget("shelf");
      return;
    }
    if (pick.kind === "row") {
      activate("shelf", pick.shelf);
      return;
    }
    if (pick.kind === "power") {
      if (stateRef.current.target === "tv") {
        setTvOn((current) => !current);
        return;
      }
      setTvOn(true);
      activate("tv");
      return;
    }
    if (pick.kind === "journal") {
      // Pad at the stack — keep current shot (usually rest); do not fly to the work close-up.
      setJournal(pick.index);
      setBook(null);
      setPlaceId(null);
      return;
    }
    if (pick.kind === "place") {
      setPlaceId((current) => (current === pick.id ? null : pick.id));
      setBook(null);
      setJournal(null);
      setTarget("globe");
      return;
    }
    if (pick.shot === "rest") {
      clear();
      return;
    }
    // Touching the set anywhere turns it on; at the set, that is all it does. Its button switches it.
    if (pick.shot === "tv") {
      setTvOn(true);
      if (stateRef.current.target === "tv") return;
    }
    activate(pick.shot);
  };

  useEffect(() => {
    setDecision(decideView());
    setQuality(readQuality());
    // Arriving from the penalty: the floodlight's glare is still on screen; the study takes over under it.
    const url = new URL(window.location.href);
    if (url.searchParams.get("from") === "penalty") {
      url.searchParams.delete("from");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      setPhase("room");
      pending.current = "room";
      setFromLight(true);
    } else document.documentElement.classList.remove("from-light");
  }, []);

  useEffect(() => {
    if (!fromLight || !booted) return;
    const id = window.setTimeout(() => {
      document.documentElement.classList.remove("from-light");
      setFromLight(false);
    }, 350);
    return () => window.clearTimeout(id);
  }, [booted, fromLight]);

  const view = decision?.view;
  useEffect(() => {
    if (view === "static") return;
    document.body.classList.add("room-open");
    return () => document.body.classList.remove("room-open");
  }, [view]);

  useEffect(() => {
    const level = volume / 100;
    soundRef.current?.setRain(rainOn, level);
  }, [rainOn, volume]);

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const crt = crtRef.current;
    const tv = tvRef.current;
    const veil = veilRef.current;
    const plate = plateRef.current;
    const caption = captionRef.current;
    const progress = progressRef.current;
    if (view !== "room" || !canvas || !crt || !tv || !veil || !plate || !caption || !progress) return;
    let dead = false;
    let handle: StudyHandle | null = null;
    void import("./study").then(({ mountStudy }) => {
      if (dead) return;
      handle = mountStudy(
        canvas,
        { crt, tv, veil, plate, caption, progress },
        (pick) => pickRef.current(pick),
        () => {
          if (dead) return;
          soundRef.current?.stopIntro();
          setPhase("room");
        },
        { quality: readQuality() },
      );
      studyRef.current = handle;
      setBooted(true);
      const next = pending.current;
      pending.current = null;
      if (next === "arrival") handle.playArrival();
      if (next === "room") handle.showRoom();
    });
    return () => {
      dead = true;
      handle?.dispose();
      studyRef.current = null;
    };
  }, [view]);

  useEffect(() => {
    const study = studyRef.current;
    if (!study || phase !== "room") return;
    study.focus(target ?? "rest", section, target === "shelf" ? row : null);
    study.pullBook(target === "shelf" ? section : null, target === "shelf" ? book : null);
    study.pullJournal(journal);
  }, [booted, book, journal, phase, row, section, target]);

  // At the bookcase the up and down arrows, and the wheel, step from shelf to shelf.
  useEffect(() => {
    if (phase !== "room" || target !== "shelf" || book !== null) return;
    // Top to bottom as they stand in the case.
    const order: ShelfId[] = ["research", "projects", "reading"];
    const step = (down: boolean) => {
      const current = stateRef.current.row;
      // From the whole case, down goes to the top shelf first: the shelves are read from the top.
      const next = current === null ? (down ? order[0] : order[order.length - 1]) : order[Math.max(0, Math.min(order.length - 1, order.indexOf(current) + (down ? 1 : -1)))];
      setRow(next);
      setSection(next);
    };
    function onKey(event: KeyboardEvent) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      step(event.key === "ArrowDown");
    }
    let last = 0;
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaY) < 12 || event.timeStamp - last < 420) return;
      last = event.timeStamp;
      step(event.deltaY > 0);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [book, phase, target]);

  const readSide = useCallback((side: "verso" | "recto") => studyRef.current?.readSide(side), []);

  useEffect(() => {
    if (phase !== "call" || view !== "room") {
      soundRef.current?.stopRing();
      return;
    }
    const start = (event: PointerEvent) => {
      const node = event.target instanceof Element ? event.target : null;
      if (node?.closest(".accept")) return;
      ensureSound()?.ring();
    };
    window.addEventListener("pointerdown", start);
    // Opening the audio device takes the main thread for a third of a second or more. Done in the
    // click that answers the call, the page froze for that long before the film began. It is opened
    // while the call is ringing instead (it stays silent until a click resumes it).
    const idle = (window as unknown as { requestIdleCallback?: (run: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
    const open = () => {
      if (!soundRef.current) soundRef.current = createSound();
    };
    const timer = idle ? 0 : window.setTimeout(open, 600);
    const waiting = idle ? idle(open, { timeout: 2000 }) : 0;
    return () => {
      window.removeEventListener("pointerdown", start);
      window.clearTimeout(timer);
      if (waiting) (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(waiting);
    };
  }, [ensureSound, phase, view]);

  useEffect(() => {
    if (phase !== "arrival") {
      soundRef.current?.wind(0);
      return;
    }
    const sound = soundRef.current;
    sound?.wind(0.035);
    const soften = window.setTimeout(() => sound?.wind(0.012), 9000);
    return () => {
      window.clearTimeout(soften);
      sound?.wind(0);
    };
  }, [phase]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") {
        (document.activeElement as HTMLElement).blur();
        return;
      }
      if (phase === "arrival") {
        event.preventDefault();
        skipIntro();
        return;
      }
      if (phase === "room" && (stateRef.current.book !== null || stateRef.current.journal !== null)) {
        event.preventDefault();
        setBook(null);
        setJournal(null);
        return;
      }
      if (phase === "room" && target) {
        event.preventDefault();
        clear();
        return;
      }
      // Already in the chair: Esc turns the head back to straight ahead.
      if (phase === "room" && studyRef.current?.lookAhead()) event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clear, phase, target]);

  function acceptCall() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("room");
      if (studyRef.current) studyRef.current.showRoom();
      else pending.current = "room";
      return;
    }
    const sound = ensureSound();
    sound?.stopRing();
    sound?.intro();
    setPhase("arrival");
    if (studyRef.current) studyRef.current.playArrival();
    else pending.current = "arrival";
  }

  function declineCall() {}

  function skipIntro() {
    soundRef.current?.stopIntro(0.8);
    studyRef.current?.showRoom();
    setPhase("room");
  }

  function cycleQuality() {
    const order: Quality[] = ["auto", "hifi", "lite"];
    const next = order[(order.indexOf(quality) + 1) % order.length];
    setQuality(next);
    writeQuality(next);
    studyRef.current?.setQuality(next);
  }

  function replay() {
    clear();
    const sound = ensureSound();
    sound?.stopRing();
    sound?.intro();
    setPhase("arrival");
    if (studyRef.current) studyRef.current.playArrival();
    else pending.current = "arrival";
  }

  const openBook = shelves[section][book ?? -1] as Volume | undefined;
  const openJournal = journals[journal ?? -1];
  const openPlace = places.find((place) => place.id === placeId);
  const readingOpen = Boolean(openBook || openJournal);
  const pad = openBook
    ? {
        kind: section,
        title: section === "projects" ? "Projects" : section === "research" ? "Research" : "Reading",
        caption: section === "research" ? "the lab" : "the shelf",
        indexLabel: section === "research" ? "Studies" : "On the shelf",
        active: book ?? 0,
        entries: shelves[section].map((item) => ({
          title: item.title,
          meta: item.kicker,
          detail: item.detail,
          paragraphs: item.paragraphs,
          pages: item.pages,
          links: item.links,
          related: item.related,
        })),
      }
    : openJournal
      ? {
          kind: "work" as const,
          title: "Work",
          caption: "the desk",
          indexLabel: "The stack",
          active: journal ?? 0,
          entries: journals.map((item) => ({
            title: item.title,
            meta: item.dates,
            detail: `${item.kicker} · ${item.place}`,
            paragraphs: item.paragraphs,
            pages: item.pages,
            links: item.links,
            related: item.related,
          })),
        }
      : null;
  const folio =
    readingOpen || !target || target === "phone"
      ? null
      : target === "window"
          ? {
              eyebrow: "Through the glass",
              title: "Uasin Gishu, in the weather",
              paragraphs: [
                "The same weather the arrival comes down through. Broken cloud over the plateau, a shaft of light, green plots and red soil. It is the country in that light, not a claim about one gate or roof.",
                GEO_CREDIT,
              ],
            }
          : openPlace
            ? { eyebrow: "Globe", title: openPlace.name, paragraphs: [...openPlace.paragraphs] }
            : null;
  const openChapter = openPlace?.chapters[Math.min(chapter, openPlace.chapters.length - 1)];

  if (decision?.view === "static") {
    return (
      <StillStudy
        decision={decision}
        onTry={() => {
          rememberRoom();
          setDecision({ view: "room", reason: null, canTry: true });
        }}
      />
    );
  }

  return (
    <div className={`room ${phase}`} data-phase={phase} data-focus={phase === "room" ? (target ?? "rest") : undefined}>
      <a className="room-skip" href="/about">
        Text edition: read this site as plain pages
      </a>
      {/* Every record in the room, as text: what a screen reader or a search engine reads in place of the picture. */}
      <div className="room-index">
        {records
          .filter((item) => item.kind !== "link")
          .map((item) => (
            <article key={item.id}>
              <h2>{item.role && item.kind === "role" ? `${item.role.title}, ${item.role.org}` : (item.fullTitle ?? item.title)}</h2>
              {(item.dates || item.place) && <p>{[item.kicker, item.dates, item.place].filter(Boolean).join(". ")}.</p>}
              {item.pages && <p>{item.summary}</p>}
              {item.geo
                ? item.geo.chapters.flatMap((part) => part.paragraphs).map((paragraph) => <p key={paragraph}>{paragraph}</p>)
                : fullText(item).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {item.route && (
                <a href={item.route} tabIndex={-1}>
                  {item.title} as a page
                </a>
              )}
            </article>
          ))}
      </div>

      <div className="room-stage">
        <canvas ref={canvasRef} aria-label="The study" />
        <div className="room-plate-frame">
          <div className="room-plate-wash" />
          <div className="room-plate" ref={plateRef}>
            <div className="arrival-ray" aria-hidden="true" />
            {phase === "room" && (
              <>
                {target === "phone" && <Directory onPutDown={clear} />}
                {folio && (
                  <aside className={`slip ${target === "phone" ? "slip-phone" : target === "window" ? "slip-window" : "slip-globe"}`} aria-label={folio.title}>
                    <button type="button" className="slip-close" onClick={() => (openPlace ? setPlaceId(null) : clear())} aria-label="Put the paper down">
                      ×
                    </button>
                    <p className="slip-kicker">{folio.eyebrow}</p>
                    <h2>{folio.title}</h2>
                    {openPlace && openChapter ? (
                      <>
                        {openPlace.chapters.length > 1 && (
                          <p className="slip-chapters">
                            {openPlace.chapters.map((part, index) => (
                              <button key={part.title} type="button" aria-current={part === openChapter ? "true" : undefined} onClick={() => setChapter(index)}>
                                {part.title}
                              </button>
                            ))}
                          </p>
                        )}
                        {openChapter.paragraphs.map((paragraph) => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                        {openChapter.related.map((ref) => (
                          <button key={ref.id} type="button" className="slip-go" onClick={() => go(ref)}>
                            {ref.label} →
                          </button>
                        ))}
                        {/* The globe keeps turning: the other stories are a line of names here, so nobody has to catch a pin. */}
                        <p className="slip-chapters slip-places">
                          <span>Also on the globe</span>
                          {places
                            .filter((place) => place.id !== openPlace.id)
                            .map((place) => (
                              <button key={place.id} type="button" onClick={() => setPlaceId(place.id)}>
                                {place.name}
                              </button>
                            ))}
                        </p>
                      </>
                    ) : (
                      folio.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
                    )}
                  </aside>
                )}
              </>
            )}
            <div
              className="screen-layer crt-layer"
              ref={crtRef}
              onPointerDown={() => {
                if (phase === "room" && target !== "computer") activate("computer");
              }}
            >
              <Terminal active={phase === "room" && target === "computer"} command={command} onGo={go} />
            </div>
            <div className="screen-layer tv-layer" ref={tvRef}>
              <Television
                active={phase === "room" && target === "tv"}
                power={tvOn}
                onPower={setTvOn}
                episode={episode}
                onGo={go}
                onBack={clear}
              />
            </div>
          </div>
        </div>
        <div className="room-veil-frame">
          <div className="room-veil" ref={veilRef} />
        </div>
      </div>

      <p className="journey-caption" ref={captionRef} />
      <div className="journey-progress" ref={progressRef} />

      <header className="room-nav">
        <div className="brand">
          GRIFFINS <b>LELGUT</b>
        </div>
        <nav aria-label="Portfolio">
          <button type="button" aria-current={target === "computer" ? "true" : undefined} onClick={() => activate("computer")}>
            About
          </button>
          <button type="button" aria-current={target === "work" || journal !== null ? "true" : undefined} onClick={() => activate("work")}>
            Work
          </button>
          <button type="button" aria-current={target === "shelf" && section === "projects" ? "true" : undefined} onClick={() => activate("shelf", "projects")}>
            Projects
          </button>
          <button type="button" aria-current={target === "shelf" && section === "research" ? "true" : undefined} onClick={() => activate("shelf", "research")}>
            Research
          </button>
          <button type="button" aria-current={target === "shelf" && section === "reading" ? "true" : undefined} onClick={() => activate("shelf", "reading")}>
            Reading
          </button>
          <button type="button" aria-current={target === "phone" ? "true" : undefined} onClick={() => activate("phone")}>
            Contact
          </button>
        </nav>
      </header>

      {phase === "room" && pad && (
        <button
          type="button"
          className="back-room"
          onClick={() => {
            setBook(null);
            setJournal(null);
          }}
        >
          Put the book back · Esc
        </button>
      )}
      {phase === "room" && target && !pad && target !== "phone" && (
        <button type="button" className="back-room" onClick={clear}>
          Back to room · Esc
        </button>
      )}

      {/* The open book's two pages: the study lays each onto its own page of the book on the desk. */}
      {phase === "room" && pad && (
        <Book
          kind={pad.kind}
          title={pad.title}
          caption={pad.caption}
          indexLabel={pad.indexLabel}
          active={pad.active}
          entries={pad.entries}
          onSelect={(index) => (pad.kind === "work" ? setJournal(index) : setBook(index))}
          onPutDown={() => {
            setBook(null);
            setJournal(null);
          }}
          onGo={go}
          onSide={readSide}
        />
      )}

      {phase === "room" && (
        <div className="room-tools">
          {pad ? (
            <span className="room-hint">← → turn the page</span>
          ) : !target ? (
            <span className="room-hint">Drag or arrow keys to look · click a thing to go to it · Esc looks ahead</span>
          ) : target === "shelf" ? (
            <span className="room-hint">Click a book to take it down · ↑ ↓ shelves</span>
          ) : null}
          <button type="button" onClick={replay}>
            Replay arrival
          </button>
          <button
            type="button"
            aria-pressed={rainOn}
            onClick={() => {
              const sound = ensureSound();
              const next = !rainOn;
              setRainOn(next);
              sound?.setRain(next, volume / 100);
            }}
          >
            {rainOn ? "Rain on" : "Rain off"}
          </button>
          <input type="range" min={0} max={100} value={volume} aria-label="Rain volume" onChange={(event) => setVolume(Number(event.target.value))} />
          <button type="button" onClick={cycleQuality} title="Picture quality: Auto lowers the resolution when frames run slow">
            Quality: {qualityLabel[quality]}
          </button>
          <a href="/about">Text edition</a>
        </div>
      )}

      {phase === "arrival" && (
        <>
          <button type="button" className="skip-intro" onClick={skipIntro}>
            Skip intro <kbd>Esc</kbd>
          </button>
          <p className="intro-credit">{MUSIC_CREDIT}</p>
        </>
      )}

      {phase === "call" && (
        <section className="call" aria-label="Incoming call">
          <div className="call-rain" aria-hidden="true" />
          <div className="phone">
            <p className="phone-clock">{clock}</p>
            <div>
              <img className="caller-photo" src="/headshot.jpeg" alt="Griffins Lelgut" />
              <p className="caller-name">THE BIG LEAGUES</p>
              <p>incoming call</p>
            </div>
            <div className="call-actions">
              <button type="button" className="decline" onClick={declineCall}>
                <i>×</i>Decline
              </button>
              <button type="button" className="accept" onClick={acceptCall}>
                <i>☎</i>Accept
              </button>
            </div>
          </div>
        </section>
      )}
      <div className="arrive-light" aria-hidden="true" />
    </div>
  );
}
