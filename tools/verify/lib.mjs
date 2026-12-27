// Shared helpers for the scripted captures. Uses the installed Google Chrome, headless, on the
// real GPU: animation frames run at the display rate and are never suspended.
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// Chrome itself is the installed one; this path only locates Playwright's ffmpeg for video recording.
const cache = path.join(os.homedir(), "Library/Caches/ms-playwright");
if (fs.existsSync(cache)) process.env.PLAYWRIGHT_BROWSERS_PATH = cache;
const { chromium } = await import("playwright-core");

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const URL = process.env.SITE_URL || "http://localhost:3000/";

export function outDir(name) {
  const dir = path.isAbsolute(name) ? name : path.join(ROOT, name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function open({ width = 1440, height = 900, dpr = 1, video = null, reducedMotion = false, touch = false, cpuCanvas = false, headless = true } = {}) {
  // CDP_URL drives a Chrome that is already running (a Linux box without the Chrome channel installed).
  const browser = process.env.CDP_URL
    ? await chromium.connectOverCDP(process.env.CDP_URL)
    : await chromium.launch({
    channel: "chrome",
    headless,
    args: [
      ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--mute-audio",
      ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(" ") : []),
    ],
  });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
    hasTouch: touch,
    isMobile: touch,
    ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}),
  });
  const page = await context.newPage();
  // Counts lost contexts on every canvas the page makes. cpuCanvas additionally forces CPU-backed 2D
  // canvases, which is only for photographing code that would otherwise take the GPU process down.
  await page.addInitScript((force) => {
    const log = (window.__canvasLoss = { canvases: 0, lost2d: 0, lostWebgl: 0 });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, attrs) {
      const first = !this.__counted;
      const context = original.call(this, kind, force && kind === "2d" && first ? { ...(attrs || {}), willReadFrequently: true } : attrs);
      if (first && context) {
        this.__counted = true;
        log.canvases += 1;
        this.addEventListener("contextlost", () => (log.lost2d += 1));
        this.addEventListener("webglcontextlost", () => (log.lostWebgl += 1));
      }
      return context;
    };
  }, cpuCanvas);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // Vercel's analytics scripts exist only on a Vercel deployment; a local production server answers 404 for them.
    if (message.type() === "error" && !(message.location()?.url || "").includes("/_vercel/")) errors.push(message.text());
  });
  await page.goto(URL, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__portfolioAudit), null, { timeout: 60000 });
  return { browser, context, page, errors };
}

/** Accept the call, then Esc out of the film: the visitor's own route into the room. */
export async function enterRoom(page, { bake = process.env.BAKE !== "0" } = {}) {
  await page.click(".accept");
  // With reduced motion asked for there is no film: answering goes straight to the room.
  await page.waitForSelector('.room[data-phase="arrival"], .room[data-phase="room"]');
  if (await page.$('.room[data-phase="arrival"]')) await page.keyboard.press("Escape");
  await page.waitForSelector('.room[data-phase="room"]');
  // bake: false is for looking at changed geometry before it has been rebaked (the room falls back to live lights).
  await page.waitForFunction(
    (needBake) => {
      const status = window.__portfolioAudit.audit.bakeStatus();
      return (status.loaded === true || !needBake) && status.photosReady !== false;
    },
    bake,
    { timeout: 60000 },
  );
  if (!bake) await page.waitForTimeout(1500);
  await settled(page);
}

export async function frames(page, count = 3) {
  await page.evaluate(
    (n) =>
      new Promise((done) => {
        let left = n;
        const tick = () => (--left <= 0 ? done() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    count,
  );
}

/** Wait until the camera has stopped and the room says its content may show. */
export async function settled(page, extraMs = 250) {
  await page.waitForFunction(
    () => {
      const status = window.__portfolioAudit.audit.focusStatus();
      return status.settled && status.contentVisible;
    },
    null,
    // A software renderer (no GPU) needs far longer than 15 s for a camera move.
    { timeout: Number(process.env.SETTLE_MS) || 15000 },
  );
  await page.waitForTimeout(extraMs);
  await frames(page, 2);
}

/**
 * Do something that should move the camera, and wait for that move to finish. Waiting on "settled"
 * alone returns at once, because the camera is still settled in the frame the input arrives.
 */
export async function move(page, action, extraMs = 250) {
  const before = await page.evaluate(() => window.__portfolioAudit.audit.focusStatus().generation);
  const result = await action();
  const started = await page
    .waitForFunction((g) => window.__portfolioAudit.audit.focusStatus().generation !== g, before, { timeout: 2500 })
    .then(() => true)
    .catch(() => false);
  await settled(page, extraMs);
  return { result, moved: started };
}

export async function nav(page, label) {
  return move(page, () => page.click(`header.room-nav nav button:text-is("${label}")`));
}

/** Where on the canvas a pointer would hit this pick; null if it is not in view. */
export async function findPick(page, want) {
  return page.evaluate((target) => {
    const audit = window.__portfolioAudit.audit;
    const canvas = document.querySelector(".room-stage canvas");
    const bounds = canvas.getBoundingClientRect();
    let sx = 0;
    let sy = 0;
    let n = 0;
    const hits = [];
    for (let y = -0.98; y <= 0.98; y += 0.04) {
      for (let x = -0.98; x <= 0.98; x += 0.04) {
        const pick = audit.pickAt(x, y);
        if (!pick) continue;
        const same = Object.keys(target).every((key) => pick[key] === target[key]);
        if (same) {
          hits.push([x, y]);
          sx += x;
          sy += y;
          n += 1;
        }
      }
    }
    if (!n) return null;
    // The centroid can fall in a hole; use the hit nearest to it.
    const cx = sx / n;
    const cy = sy / n;
    let best = hits[0];
    for (const hit of hits) {
      if (Math.hypot(hit[0] - cx, hit[1] - cy) < Math.hypot(best[0] - cx, best[1] - cy)) best = hit;
    }
    return {
      x: bounds.left + ((best[0] + 1) / 2) * bounds.width,
      y: bounds.top + ((1 - best[1]) / 2) * bounds.height,
      cells: n,
    };
  }, want);
}

/** Drag across empty wall the way a visitor looks around from the resting view. */
export async function lookAround(page, dx) {
  const y = 150;
  const x = dx > 0 ? 500 : 900;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 12 });
  await page.mouse.up();
  await frames(page, 4);
}

/** Click a pick; if it is out of frame, look around first. Returns how it was reached. */
export async function clickPick(page, want) {
  let spot = await findPick(page, want);
  let looked = 0;
  for (const dx of [-110, 220]) {
    if (spot) break;
    await lookAround(page, dx);
    looked += dx;
    spot = await findPick(page, want);
  }
  if (!spot) throw new Error(`nothing on screen picks ${JSON.stringify(want)}`);
  await page.mouse.click(spot.x, spot.y);
  return { ...spot, lookedAround: looked };
}

/** Has the page lost any canvas, and is any painted texture blank? Both must be zero. */
export async function health(page) {
  return page.evaluate(() => {
    const report = window.__portfolioAudit.audit.textureReport();
    return {
      ...window.__canvasLoss,
      paintedTextures: report.length,
      lostTextures: report.filter((t) => t.lost).length,
      blankTextures: report.filter((t) => t.mean < 1).map((t) => `${t.name || "?"} ${t.width}x${t.height}`),
      luma: +window.__portfolioAudit.audit.frameStats().luma.toFixed(1),
    };
  });
}

export async function sample(page) {
  return page.evaluate(() => {
    const audit = window.__portfolioAudit.audit;
    return { camera: audit.cameraSample(), focus: audit.focusStatus(), bake: audit.bakeStatus().loaded };
  });
}

/** Lay images out in a grid with captions and save the sheet (for reviewing many frames at once). */
export async function sheet(browser, items, file, { columns = 4, cell = 480, title = "" } = {}) {
  const page = await browser.newPage({ viewport: { width: columns * (cell + 8) + 8, height: 800 } });
  const figures = items
    .map((item) => {
      const data = fs.readFileSync(item.file).toString("base64");
      return `<figure><img src="data:image/${item.file.endsWith(".jpg") ? "jpeg" : "png"};base64,${data}"><figcaption>${item.label}</figcaption></figure>`;
    })
    .join("");
  await page.setContent(
    `<style>body{margin:8px;background:#111;color:#ddd;font:12px/1.3 -apple-system,Helvetica,sans-serif}
     h1{font-size:14px;margin:0 0 8px}div{display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:8px}
     figure{margin:0}img{width:${cell}px;display:block}figcaption{padding:2px 0 4px}</style>
     ${title ? `<h1>${title}</h1>` : ""}<div>${figures}</div>`,
  );
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}
