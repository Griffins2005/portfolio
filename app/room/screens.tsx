"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { aboutLines, directories, episodes, GEO_CREDIT, journals, projects, refFor, SPACE_CREDIT, type RoomRef } from "@/lib/room-content";
import { gradYear, siteName } from "@/lib/site";

const channels = ["Home", "Community", "Games", "Films", "Football", "Playlists", "Settings"] as const;
type Channel = (typeof channels)[number];

function solvedPuzzle() {
  return [1, 2, 3, 4, 5, 6, 7, 8, 0];
}

function shuffledPuzzle() {
  const tiles = solvedPuzzle();
  let blank = 8;
  for (let step = 0; step < 40; step += 1) {
    const row = Math.floor(blank / 3);
    const col = blank % 3;
    const options = [
      row > 0 ? blank - 3 : -1,
      row < 2 ? blank + 3 : -1,
      col > 0 ? blank - 1 : -1,
      col < 2 ? blank + 1 : -1,
    ].filter((index) => index >= 0);
    const swap = options[Math.floor(Math.random() * options.length)];
    [tiles[blank], tiles[swap]] = [tiles[swap], tiles[blank]];
    blank = swap;
  }
  return tiles;
}

export function Workstation() {
  const base = useMemo(() => {
    const files: Record<string, string> = {
      "about.md": aboutLines.join("\n\n"),
      "projects.txt": projects.map((item) => `${item.title} — ${item.kicker}\n${item.paragraphs[0]}`).join("\n\n"),
      "work.txt": journals
        .map((item) => `${item.title}\n${item.kicker} · ${item.dates} · ${item.place}\n${item.paragraphs[0]}`)
        .join("\n\n"),
      "contact.txt": directories.map((item) => `${item.label}  ${item.href}`).join("\n"),
      "readme.md": `Commands: help, ls, cat <file>, whoami, projects, work, note <text>, clear\n\n${GEO_CREDIT}\n\n${SPACE_CREDIT}`,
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
  rainOn,
  onRain,
  onAudible,
  active = true,
  episode,
  onGo,
}: {
  rainOn: boolean;
  onRain: (on: boolean) => void;
  onAudible: (playing: boolean) => void;
  active?: boolean;
  /** An episode asked for from elsewhere in the room; `nonce` changes each time. */
  episode?: { id: string; nonce: number } | null;
  onGo?: (ref: RoomRef) => void;
}) {
  const [channel, setChannel] = useState<Channel>("Home");
  const [show, setShow] = useState(0);
  const [shot, setShot] = useState(0);
  const episodeNow = episodes[show];

  const asked = episode?.nonce;
  useEffect(() => {
    if (!episode) return;
    const index = episodes.findIndex((item) => item.id === episode.id);
    if (index < 0) return;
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
  const [tiles, setTiles] = useState<number[]>(shuffledPuzzle);
  const videoRef = useRef<HTMLVideoElement>(null);
  const time = useRef(0);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!active) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      // The channels are a column on a wide glass and a row on a small one: either pair of arrows steps them.
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        step(-1);
      } else if (event.key === " " && channel === "Films") {
        event.preventDefault();
        toggle();
      } else if ((event.key === " " || event.key === "Enter") && (tag === undefined || tag === "BODY" || tag === "CANVAS")) {
        // The controller's middle button, from the keyboard (a focused button answers for itself).
        event.preventDefault();
        select();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = time.current;
    return () => {
      time.current = video.currentTime;
      video.pause();
      onAudible(false);
    };
  }, [channel, onAudible]);

  function step(direction: number) {
    setChannel((current) => {
      const index = channels.indexOf(current);
      return channels[(index + direction + channels.length) % channels.length];
    });
  }

  /** The controller's middle button: whatever the channel in view does first. */
  function select() {
    if (channel === "Films") toggle();
    else if (channel === "Community" && episodeNow) setShot((current) => (current + 1) % episodeNow.photos.length);
    else if (channel === "Home") setChannel("Community");
    else if (channel === "Games") setTiles(shuffledPuzzle());
    else if (channel === "Settings") onRain(!rainOn);
    else if (channel === "Playlists") onGo?.(refFor("streamswap"));
  }

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      onAudible(true);
    } else {
      video.pause();
      setPlaying(false);
      onAudible(false);
    }
  }

  function move(index: number) {
    setTiles((current) => {
      const blank = current.indexOf(0);
      const row = Math.floor(blank / 3);
      const col = blank % 3;
      const nextRow = Math.floor(index / 3);
      const nextCol = index % 3;
      if (Math.abs(row - nextRow) + Math.abs(col - nextCol) !== 1) return current;
      const copy = current.slice();
      [copy[blank], copy[index]] = [copy[index], copy[blank]];
      return copy;
    });
  }

  const won = tiles.every((value, index) => value === solvedPuzzle()[index]);

  return (
    <div className="tv">
      <div className="tv-channels">
        {channels.map((item) => (
          <button key={item} className={item === channel ? "on" : ""} onClick={() => setChannel(item)} type="button">
            {item}
          </button>
        ))}
      </div>
      <div className="tv-show">
        {channel === "Home" && (
          <>
            <h2>GriffinsTV</h2>
            <p className="tv-hint">The set stays in the room. Pick a channel here, with the arrow keys, or with the controller below.</p>
            <div className="tv-tiles">
              <button type="button" onClick={() => setChannel("Community")}>Community</button>
              <button type="button" onClick={() => setChannel("Films")}>Short film</button>
              <button type="button" onClick={() => setChannel("Games")}>Puzzle</button>
              <button type="button" onClick={() => setChannel("Football")}>Football</button>
              <button type="button" onClick={() => setChannel("Playlists")}>Playlists</button>
              <button type="button" onClick={() => setChannel("Settings")}>Settings</button>
            </div>
          </>
        )}
        {channel === "Community" && episodeNow && (
          <>
            <h2>{episodeNow.title}</h2>
            <p className="tv-meta">
              {episodeNow.where} · {episodeNow.when}
            </p>
            <div className="tv-photo">
              <Image
                key={episodeNow.photos[shot]?.src}
                src={episodeNow.photos[shot]?.src ?? ""}
                alt={`${episodeNow.photos[shot]?.alt}: photograph ${shot + 1} of ${episodeNow.photos.length}`}
                fill
                sizes="(max-width: 760px) 90vw, 40vw"
              />
            </div>
            <p>{episodeNow.text}</p>
            <div className="tv-controls">
              <button type="button" onClick={() => turn(-1)} aria-label="Previous episode">
                ◀
              </button>
              <button type="button" onClick={() => setShot((current) => (current + 1) % episodeNow.photos.length)}>
                Photo {shot + 1}/{episodeNow.photos.length}
              </button>
              <button type="button" onClick={() => turn(1)} aria-label="Next episode">
                {show + 1}/{episodes.length} ▶
              </button>
              {episodeNow.links.map((link) => (
                <a key={link.href} href={link.href} {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                  {link.label}
                </a>
              ))}
              {episodeNow.related.map((ref) => (
                <button key={ref.id} type="button" onClick={() => onGo?.(ref)}>
                  {ref.label}
                </button>
              ))}
            </div>
          </>
        )}
        {channel === "Games" && (
          <>
            <h2>Sliding puzzle</h2>
            <p>{won ? "Solved." : "Slide a neighbor into the blank square."}</p>
            <div className="puzzle">
              {tiles.map((value, index) => (
                <button key={index} type="button" disabled={value === 0} onClick={() => move(index)}>
                  {value || ""}
                </button>
              ))}
            </div>
            <button type="button" className="tv-btn" onClick={() => setTiles(shuffledPuzzle())}>
              Reset
            </button>
          </>
        )}
        {channel === "Films" && (
          <>
            <h2>Somewhere Between Home and Tomorrow</h2>
            <p>A short original reel used as the screen’s picture. It is not match footage.</p>
            <video
              ref={videoRef}
              className="tv-video"
              src="/room/reel.mp4"
              playsInline
              muted={muted}
              onPlay={() => {
                setPlaying(true);
                onAudible(true);
              }}
              onPause={() => {
                setPlaying(false);
                onAudible(false);
              }}
            />
            <div className="tv-controls">
              <button type="button" onClick={toggle}>{playing ? "Pause" : "Play"}</button>
              <button
                type="button"
                onClick={() => {
                  const video = videoRef.current;
                  if (video) video.currentTime = Math.max(0, video.currentTime - 5);
                }}
              >
                −5s
              </button>
              <button
                type="button"
                onClick={() => {
                  const video = videoRef.current;
                  if (video) video.currentTime = Math.min(video.duration || 0, video.currentTime + 5);
                }}
              >
                +5s
              </button>
              <button type="button" onClick={() => setMuted((value) => !value)}>
                {muted ? "Sound off" : "Sound on"}
              </button>
            </div>
          </>
        )}
        {channel === "Football" && (
          <>
            <h2>Chelsea</h2>
            <p>
              The pennant on the wall is the club. This screen does not play broadcast clips, goals, or songs that are not ours to show.
            </p>
          </>
        )}
        {channel === "Playlists" && (
          <>
            <h2>Playlists</h2>
            <p>StreamSwap moves a library on the person’s own machine. This television does not stream commercial tracks.</p>
            <div className="tv-controls">
              <button type="button" onClick={() => onGo?.(refFor("streamswap"))}>
                {refFor("streamswap").label}
              </button>
            </div>
          </>
        )}
        {channel === "Settings" && (
          <>
            <h2>Picture and rain</h2>
            <p>Rain is the room, not the program. The film ducks it while the picture is running.</p>
            <button type="button" className="tv-btn" onClick={() => onRain(!rainOn)}>
              {rainOn ? "Rain on" : "Rain off"}
            </button>
          </>
        )}
      </div>
      <div className="tv-remote">
        <button type="button" onClick={() => step(-1)} aria-label="Previous channel">◀</button>
        <button type="button" onClick={select} aria-label="Select">
          ●
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next channel">▶</button>
        <span>arrow keys change channel</span>
      </div>
    </div>
  );
}
