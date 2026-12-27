"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { decideView, readQuality } from "../room/quality";
import type { PitchHandle } from "./pitch";
import "./penalty.css";

const STUDY_ASSETS = ["/room/bake/room-lm.json", "/room/bake/room-lm-lamp.webp", "/room/bake/room-lm-sky.webp"];

export default function Penalty() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const whiteRef = useRef<HTMLDivElement>(null);
  const pitchRef = useRef<PitchHandle | null>(null);
  const [stage, setStage] = useState<"loading" | "aim" | "shot">("loading");

  const leave = () => {
    document.documentElement.classList.add("from-light");
    router.push("/?from=penalty");
  };

  useEffect(() => {
    document.body.classList.add("room-open");
    return () => document.body.classList.remove("room-open");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (decideView().view === "static") {
      router.replace("/" + window.location.search);
      return;
    }
    router.prefetch("/");
    let dead = false;
    let handle: PitchHandle | null = null;
    void import("./pitch").then(({ mountPitch }) => {
      if (dead) return;
      handle = mountPitch(canvas, {
        quality: readQuality(),
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onScored: () => {
          // The study's lighting downloads while the celebration plays; nothing is drawn with it yet.
          for (const href of STUDY_ASSETS) void fetch(href).catch(() => {});
        },
        onFade: (white) => {
          if (whiteRef.current) whiteRef.current.style.opacity = String(white);
        },
        onLeave: leave,
      });
      pitchRef.current = handle;
      void handle.ready.then(() => {
        if (!dead) setStage("aim");
      });
    });
    return () => {
      dead = true;
      handle?.dispose();
      pitchRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        leave();
        return;
      }
      const pitch = pitchRef.current;
      if (!pitch || stage !== "aim") return;
      const step: Record<string, [number, number]> = { ArrowLeft: [-0.45, 0], ArrowRight: [0.45, 0], ArrowUp: [0, 0.35], ArrowDown: [0, -0.35] };
      if (step[event.key]) {
        event.preventDefault();
        pitch.nudge(...step[event.key]);
      } else if ((event.key === "Enter" || event.key === " ") && !(event.target as Element | null)?.closest?.("button, a")) {
        event.preventDefault();
        if (pitch.shoot()) setStage("shot");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const onMove = (event: React.PointerEvent) => {
    if (stage !== "aim" || event.pointerType !== "mouse") return;
    const hit = pitchRef.current?.pickGoal(event.clientX, event.clientY);
    if (hit) pitchRef.current?.setTarget(hit.x, hit.y);
  };
  const onUp = (event: React.PointerEvent) => {
    const pitch = pitchRef.current;
    if (stage !== "aim" || !pitch) return;
    const hit = pitch.pickGoal(event.clientX, event.clientY);
    if (!hit) return;
    pitch.setTarget(hit.x, hit.y);
    if (pitch.shoot()) setStage("shot");
  };

  return (
    <main className="penalty" data-stage={stage}>
      <canvas ref={canvasRef} className="penalty-canvas" onPointerMove={onMove} onPointerUp={onUp} aria-label="Penalty: choose a point inside the goal" />
      <p className="penalty-prompt" aria-live="polite">
        {stage === "aim" ? "Choose where to score." : ""}
      </p>
      {stage === "aim" && <p className="penalty-keys">Arrow keys to aim · Enter to shoot</p>}
      <button type="button" className="penalty-skip" onClick={leave}>
        Skip <kbd>Esc</kbd>
      </button>
      <div ref={whiteRef} className="penalty-white" aria-hidden="true" />
    </main>
  );
}
