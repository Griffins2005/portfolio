// One uninterrupted real-time recording of the arrival film, call screen to settled room, with the
// time of every animation frame and the camera on each.   node film-record.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/baseline/film-realtime");
const { browser, context, page, errors } = await open({ video: dir });
await page.evaluate(() => {
  const log = (window.__frames = []);
  const longTasks = (window.__longTasks = []);
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((e) => longTasks.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) }))).observe({ entryTypes: ["longtask"] });
  } catch {}
  const tick = (now) => {
    const audit = window.__portfolioAudit.audit;
    const camera = audit.cameraSample();
    log.push([+now.toFixed(1), document.querySelector(".room")?.dataset.phase || "", ...camera.position.map((v) => +v.toFixed(3)), +camera.fov.toFixed(2)]);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
// How long the caller is left ringing before Accept (WAIT_MS): a visitor who answers at once gives the page no idle time.
await page.waitForTimeout(Number(process.env.WAIT_MS || 1000));
const accepted = await page.evaluate(() => performance.now());
await page.click(".accept");
await page.waitForSelector('.room[data-phase="room"]', { timeout: 120000 });
await page.waitForTimeout(2500);
const data = await page.evaluate(() => ({ frames: window.__frames, longTasks: window.__longTasks, memory: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null }));
const state = await health(page);
await context.close();
const video = fs.readdirSync(dir).find((name) => name.endsWith(".webm"));
if (video) fs.renameSync(path.join(dir, video), path.join(dir, "arrival.webm"));

const film = data.frames.filter((row) => row[1] === "arrival");
const gaps = film.slice(1).map((row, i) => row[0] - film[i][0]).sort((a, b) => a - b);
const pick = (q) => +gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * q))].toFixed(1);
const summary = {
  filmSeconds: +((film[film.length - 1][0] - film[0][0]) / 1000).toFixed(2),
  frames: film.length,
  frameMs: { median: pick(0.5), p95: pick(0.95), p99: pick(0.99), worst: pick(1) },
  over25ms: gaps.filter((g) => g > 25).length,
  over50ms: gaps.filter((g) => g > 50).length,
  longTasksDuringFilm: data.longTasks.filter((t) => t.at >= accepted),
  jsHeapMB: data.memory,
  health: state,
  pageErrors: errors,
  videoBytes: fs.existsSync(path.join(dir, "arrival.webm")) ? fs.statSync(path.join(dir, "arrival.webm")).size : 0,
};
fs.writeFileSync(path.join(dir, "frames.json"), JSON.stringify(data));
fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
await browser.close();
