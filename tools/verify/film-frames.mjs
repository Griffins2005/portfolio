// The arrival film stepped at exactly 1/60 s per frame: every frame's camera, picture brightness and
// film state, stills at a fixed interval, and a list of the frames where something jumps.
//   node film-frames.mjs <out-dir> [still-every-n-frames=30]
import fs from "node:fs";
import path from "node:path";
import { open, frames, sheet, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/baseline/film");
const every = Number(process.argv[3] || 30);
const stills = outDir(path.join(dir, "frames"));
const DT = 1 / 60;
const { browser, page, errors } = await open();

await page.click(".accept");
await page.waitForSelector('.room[data-phase="arrival"]');
await page.evaluate(() => window.__portfolioAudit.audit.filmBegin());

const telemetry = [];
const shots = [];
let done = false;
let frame = 0;
let lastCaption = null;
while (!done && frame < 60 * 180) {
  // Step until the next still is due, or the caption changes, whichever is first.
  const batch = await page.evaluate(
    ({ dt, count, from, caption }) => {
      const audit = window.__portfolioAudit.audit;
      const rows = [];
      for (let i = 0; i < count; i += 1) {
        const state = audit.filmStep(dt);
        const camera = audit.cameraSample();
        const stats = audit.frameStats();
        rows.push({
          f: from + i,
          u: +state.progress.toFixed(5),
          clear: state.clearAir,
          approach: +state.approach.toFixed(4),
          caption: state.caption,
          p: camera.position.map((v) => +v.toFixed(4)),
          l: camera.look.map((v) => +v.toFixed(4)),
          fov: +camera.fov.toFixed(3),
          exposure: camera.exposure,
          luma: stats.luma,
          cells: stats.cells,
          done: state.done,
        });
        if (state.done || state.caption !== caption) break;
      }
      return rows;
    },
    { dt: DT, count: every - (frame % every), from: frame, caption: lastCaption },
  );
  telemetry.push(...batch);
  const last = batch[batch.length - 1];
  frame = last.f + 1;
  done = last.done;
  const captionChanged = last.caption !== lastCaption;
  lastCaption = last.caption;
  if (frame % every === 0 || captionChanged || done) {
    const file = path.join(stills, `f${String(last.f).padStart(5, "0")}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 82 });
    shots.push({ file, f: last.f, u: last.u, t: +(last.f * DT).toFixed(2), caption: last.caption, done: last.done });
  }
}

// The room's own first frame, for the handoff.
await page.evaluate(() => window.__portfolioAudit.audit.settle("rest"));
await frames(page, 3);
const roomFile = path.join(stills, "room-first.jpg");
await page.screenshot({ path: roomFile, type: "jpeg", quality: 82 });
const room = await page.evaluate(() => ({ camera: window.__portfolioAudit.audit.cameraSample(), stats: window.__portfolioAudit.audit.frameStats() }));
const state = await health(page);

// ---- What jumps ---------------------------------------------------------------------------------
const sub = (a, b) => a.map((v, i) => v - b[i]);
const len = (a) => Math.hypot(...a);
const dirOf = (row) => { const d = sub(row.l, row.p); const n = len(d) || 1; return d.map((v) => v / n); };
const motion = [];
for (let i = 1; i < telemetry.length; i += 1) {
  const a = telemetry[i - 1];
  const b = telemetry[i];
  const speed = len(sub(b.p, a.p)) / DT;
  const dot = Math.max(-1, Math.min(1, dirOf(a).reduce((s, v, k) => s + v * dirOf(b)[k], 0)));
  motion.push({ f: b.f, u: b.u, t: +(b.f * DT).toFixed(2), speed, turn: (Math.acos(dot) * 180) / Math.PI / DT, luma: b.luma, dLuma: b.luma - a.luma, dFov: (b.fov - a.fov) / DT, exposure: b.exposure, clear: b.clear });
}
for (let i = 1; i < motion.length; i += 1) {
  motion[i].accel = (motion[i].speed - motion[i - 1].speed) / DT;
  motion[i].turnAccel = (motion[i].turn - motion[i - 1].turn) / DT;
  // Relative speed change frame to frame: a film camera should not change speed by more than a few percent in 1/60 s.
  motion[i].jerk = Math.abs(motion[i].speed - motion[i - 1].speed) / Math.max(1e-3, Math.max(motion[i].speed, motion[i - 1].speed));
}
const top = (key, n = 8, abs = true) => [...motion].filter((m) => m[key] !== undefined).sort((a, b) => (abs ? Math.abs(b[key]) - Math.abs(a[key]) : b[key] - a[key])).slice(0, n).map((m) => ({ f: m.f, t: m.t, u: m.u, [key]: +m[key].toFixed(3) }));
const changes = [];
for (let i = 1; i < telemetry.length; i += 1) {
  const a = telemetry[i - 1];
  const b = telemetry[i];
  if (a.clear !== b.clear) changes.push({ f: b.f, t: +(b.f * DT).toFixed(2), u: b.u, what: `grade ${a.clear ? "room" : "space"} -> ${b.clear ? "room" : "space"}`, lumaBefore: a.luma, lumaAfter: b.luma });
  if (Math.abs(a.exposure - b.exposure) > 0.02) changes.push({ f: b.f, t: +(b.f * DT).toFixed(2), u: b.u, what: `exposure ${a.exposure} -> ${b.exposure}`, lumaBefore: a.luma, lumaAfter: b.luma });
  if (a.caption !== b.caption) changes.push({ f: b.f, t: +(b.f * DT).toFixed(2), u: b.u, what: `caption "${a.caption}" -> "${b.caption}"` });
}
const lastFilm = telemetry[telemetry.length - 1];
const summary = {
  frames: telemetry.length,
  seconds: +(telemetry.length * DT).toFixed(2),
  health: state,
  pageErrors: errors,
  brightnessJumps: top("dLuma"),
  turnRateJumps: top("turnAccel"),
  speedJumps: top("jerk", 8, false),
  fovRatePeaks: top("dFov"),
  changes,
  handoff: {
    filmLast: { p: lastFilm.p, l: lastFilm.l, fov: lastFilm.fov, luma: lastFilm.luma },
    roomFirst: { p: room.camera.position.map((v) => +v.toFixed(4)), l: room.camera.look.map((v) => +v.toFixed(4)), fov: room.camera.fov, luma: room.stats.luma },
    positionGap: +len(sub(room.camera.position, lastFilm.p)).toFixed(4),
    lumaGap: +(room.stats.luma - lastFilm.luma).toFixed(2),
  },
};
fs.writeFileSync(path.join(dir, "telemetry.json"), JSON.stringify({ dt: DT, telemetry, motion }));
fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(dir, "stills.json"), JSON.stringify(shots, null, 2));

const items = shots.map((s) => ({ file: s.file, label: `f${s.f} · ${s.t}s · u=${s.u} ${s.caption ? "· " + s.caption : ""}` }));
items.push({ file: roomFile, label: "room, first frame after the film" });
for (let i = 0; i < items.length; i += 24) {
  await sheet(browser, items.slice(i, i + 24), path.join(dir, `sheet-${String(i / 24 + 1).padStart(2, "0")}.png`), { columns: 4, cell: 400 });
}
console.log(JSON.stringify(summary, null, 1));
await browser.close();
