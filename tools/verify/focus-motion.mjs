// Camera motion between the room's views, stepped at 1/60 s through the room's own update: from
// rest, from another view, and interrupted part-way.   node focus-motion.mjs <out.json>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, ROOT } from "./lib.mjs";

const out = path.resolve(ROOT, process.argv[2] || "audit/baseline/focus-motion.json");
const DT = 1 / 60;
const HOLD = 150;
const cases = [
  ["rest -> computer", [{ shot: "rest", frames: 30 }, { shot: "computer", frames: HOLD }]],
  ["rest -> work", [{ shot: "rest", frames: 30 }, { shot: "work", frames: HOLD }]],
  ["rest -> shelf", [{ shot: "rest", frames: 30 }, { shot: "shelf", frames: HOLD }]],
  ["rest -> tv", [{ shot: "rest", frames: 30 }, { shot: "tv", frames: HOLD }]],
  ["rest -> phone", [{ shot: "rest", frames: 30 }, { shot: "phone", frames: HOLD }]],
  ["rest -> globe", [{ shot: "rest", frames: 30 }, { shot: "globe", frames: HOLD }]],
  ["rest -> window", [{ shot: "rest", frames: 30 }, { shot: "window", frames: HOLD }]],
  ["computer -> shelf", [{ shot: "computer", frames: HOLD }, { shot: "shelf", frames: HOLD }]],
  ["shelf -> open book", [{ shot: "shelf", frames: HOLD }, { shot: "shelf", frames: HOLD, book: ["projects", 2] }]],
  ["work -> tv", [{ shot: "work", frames: HOLD }, { shot: "tv", frames: HOLD }]],
  ["rest -> shelf, interrupted for computer at 0.3 s", [{ shot: "rest", frames: 30 }, { shot: "shelf", frames: 18 }, { shot: "computer", frames: HOLD }]],
  ["rest -> computer, interrupted back to rest at 0.4 s", [{ shot: "rest", frames: 30 }, { shot: "computer", frames: 24 }, { shot: "rest", frames: HOLD }]],
];
const { browser, page } = await open();
await enterRoom(page, { bake: false });
const report = [];
for (const [name, steps] of cases) {
  // Start every case from a settled first view.
  await page.evaluate((first) => window.__portfolioAudit.audit.focusTrace([{ shot: first.shot, frames: 200, book: first.book }]), steps[0]);
  const rows = await page.evaluate(({ steps, dt }) => window.__portfolioAudit.audit.focusTrace(steps, dt), { steps, dt: DT });
  const lead = steps[0].frames;
  const speed = [];
  const turn = [];
  for (let i = 1; i < rows.length; i += 1) {
    const a = rows[i - 1];
    const b = rows[i];
    speed.push(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / DT);
    const dot = Math.max(-1, Math.min(1, a[3] * b[3] + a[4] * b[4] + a[5] * b[5]));
    turn.push((Math.acos(dot) * 180) / Math.PI / DT);
  }
  const accel = speed.slice(1).map((v, i) => (v - speed[i]) / DT);
  const turnAccel = turn.slice(1).map((v, i) => (v - turn[i]) / DT);
  const moving = speed.map((v, i) => (v > 1e-4 || turn[i] > 1e-3 ? i : -1)).filter((i) => i >= 0);
  const first = moving[0] ?? 0;
  const last = moving[moving.length - 1] ?? 0;
  const travelled = speed.reduce((sum, v) => sum + v * DT, 0);
  const seconds = (last - first + 1) * DT;
  // After the move reports settled, nothing may move at all.
  const settledAt = rows.findIndex((row, i) => i > lead && row[7] === 1);
  const residual = settledAt < 0 ? null : Math.max(0, ...speed.slice(settledAt + 1));
  const peak = Math.max(...speed);
  report.push({
    name,
    seconds: +seconds.toFixed(3),
    metres: +travelled.toFixed(3),
    peakSpeed: +peak.toFixed(3),
    peakOverMean: +(peak / (travelled / seconds)).toFixed(2),
    peakAccel: +Math.max(...accel.map(Math.abs)).toFixed(2),
    // The largest change of speed between two frames, as a share of the peak speed: a jolt.
    worstStep: +(Math.max(...accel.map(Math.abs)) * DT / peak).toFixed(3),
    peakTurn: +Math.max(...turn).toFixed(1),
    peakTurnAccel: +Math.max(...turnAccel.map(Math.abs)).toFixed(0),
    residualSpeedAfterSettle: residual === null ? null : +residual.toFixed(6),
    fovRange: [Math.min(...rows.map((r) => r[6])), Math.max(...rows.map((r) => r[6]))].map((v) => +v.toFixed(1)),
  });
}
await page.evaluate(() => window.__portfolioAudit.audit.focusTrace([{ shot: "rest", frames: 200 }]));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2));
for (const row of report) console.log(`${row.name.padEnd(52)} ${row.seconds}s ${row.metres}m peak ${row.peakSpeed}m/s (${row.peakOverMean}x mean) accel ${row.peakAccel} jolt ${row.worstStep} turn ${row.peakTurn}deg/s turnAccel ${row.peakTurnAccel} residual ${row.residualSpeedAfterSettle}`);
await browser.close();
