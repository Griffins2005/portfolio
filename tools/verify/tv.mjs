// The television: is its picture on the glass and nowhere else, and can it be read?
//   - the box that carries the picture must land on the glass's four corners (error in pixels);
//   - nothing on the picture may lie outside that box unless a scrolling region inside it clips it;
//   - with the picture switched off and on, no pixel outside the glass may change;
//   - all of that at rest, on every frame of the move in, on every channel, with the head turned,
//     on windows of other shapes, while the window is being resized, and on the way out;
//   - the smallest type on each channel, in screen pixels; channels by click, keys and controller.
//   node tv.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, settled, move, findPick, lookAround, frames, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/refine/tv");
const { browser, page, errors } = await open();
const record = { failures: [] };
const fail = (what) => {
  record.failures.push(what);
  console.log("FAIL", what);
};

/** Everything about the picture and the glass on the frame now showing. */
const state = () =>
  page.evaluate(() => {
    const audit = window.__portfolioAudit.audit;
    const layer = document.querySelector(".tv-layer");
    const style = getComputedStyle(layer);
    const shown = style.visibility !== "hidden" && +style.opacity > 0.01;
    const glass = audit.screenCorners("tv");
    const out = { shown, glassInView: Boolean(glass) };
    if (!glass) return out;
    const W = layer.offsetWidth;
    const H = layer.offsetHeight;
    const q = glass.map(([x, y]) => [x * innerWidth, y * innerHeight]);
    out.glassPx = [Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])].map((v) => Math.round(v));
    out.page = [W, H];
    out.scale = +(out.glassPx[0] / W).toFixed(3);
    out.glassInsideView = q.every(([x, y]) => x >= -0.5 && y >= -0.5 && x <= innerWidth + 0.5 && y <= innerHeight + 0.5);
    if (!shown) return out;
    // Where the box's corners land.
    const m = new DOMMatrix(style.transform);
    const base = layer.offsetParent.getBoundingClientRect();
    out.cornerError = +Math.max(
      ...[
        [0, 0],
        [W, 0],
        [W, H],
        [0, H],
      ].map(([x, y], i) => {
        const p = m.transformPoint(new DOMPoint(x, y, 0, 1));
        return Math.hypot(p.x / p.w + base.left - q[i][0], p.y / p.w + base.top - q[i][1]);
      }),
    ).toFixed(2);
    out.clips = style.overflow === "hidden" || style.contain.includes("paint") || style.contain === "strict";
    // The page as it is laid out, before it is carried onto the glass.
    const held = layer.style.transform;
    layer.style.transform = "none";
    const box = layer.getBoundingClientRect();
    let worst = { over: 0, what: "" };
    let smallest = Infinity;
    let smallestWhat = "";
    for (const el of layer.querySelectorAll(".tv *")) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      // What a scrolling or clipping ancestor inside the page lets through.
      let x0 = r.left;
      let y0 = r.top;
      let x1 = r.right;
      let y1 = r.bottom;
      for (let up = el.parentElement; up && up !== layer; up = up.parentElement) {
        const o = getComputedStyle(up);
        if (o.overflowX === "visible" && o.overflowY === "visible") continue;
        const c = up.getBoundingClientRect();
        x0 = Math.max(x0, c.left);
        y0 = Math.max(y0, c.top);
        x1 = Math.min(x1, c.right);
        y1 = Math.min(y1, c.bottom);
      }
      if (x1 <= x0 || y1 <= y0) continue;
      const over = Math.max(box.left - x0, box.top - y0, x1 - box.right, y1 - box.bottom);
      if (over > worst.over) worst = { over: +over.toFixed(1), what: `${el.tagName.toLowerCase()}.${el.className}` };
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
        const size = parseFloat(getComputedStyle(el).fontSize) * out.scale;
        if (size < smallest) {
          smallest = size;
          smallestWhat = `${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 20)}"`;
        }
      }
    }
    const show = layer.querySelector(".tv-show");
    out.showScrolls = show ? show.scrollHeight > show.clientHeight + 1 : null;
    layer.style.transform = held;
    out.pastTheBox = worst;
    out.smallestType = Number.isFinite(smallest) ? { px: +smallest.toFixed(1), what: smallestWhat } : null;
    return out;
  });

/** Pixels that change when the picture is switched off, and how many of them are off the glass. */
async function pixelsOffGlass(name) {
  // Two pictures without it as well: whatever differs between those is the room moving (rain, the
  // globe turning), not the television.
  const hide = (on) => page.evaluate((on) => (document.querySelector(".tv-layer").style.display = on ? "none" : ""), on);
  await hide(true);
  const off = await page.screenshot({ type: "png" });
  await hide(false);
  const on = await page.screenshot({ type: "png" });
  await hide(true);
  const off2 = await page.screenshot({ type: "png" });
  await hide(false);
  const glass = await page.evaluate(() => window.__portfolioAudit.audit.screenCorners("tv").map(([x, y]) => [x * innerWidth, y * innerHeight]));
  const helper = await browser.newPage();
  const result = await helper.evaluate(
    async ({ a, b, c, glass }) => {
      const load = (data) =>
        new Promise((done) => {
          const image = new Image();
          image.onload = () => done(image);
          image.src = `data:image/png;base64,${data}`;
        });
      const [ia, ib, ic] = await Promise.all([load(a), load(b), load(c)]);
      const canvas = document.createElement("canvas");
      canvas.width = ia.width;
      canvas.height = ia.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(ia, 0, 0);
      const da = ctx.getImageData(0, 0, ia.width, ia.height).data;
      ctx.drawImage(ib, 0, 0);
      const db = ctx.getImageData(0, 0, ia.width, ia.height).data;
      ctx.drawImage(ic, 0, 0);
      const dc = ctx.getImageData(0, 0, ia.width, ia.height).data;
      const differ = (p, q, i) => Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) >= 24;
      const outside = (px, py) => {
        let worst = -Infinity;
        for (let i = 0; i < 4; i += 1) {
          const [ax, ay] = glass[i];
          const [bx, by] = glass[(i + 1) % 4];
          const len = Math.hypot(bx - ax, by - ay) || 1;
          worst = Math.max(worst, -((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / len);
        }
        return worst;
      };
      let changed = 0;
      let off = 0;
      let furthest = 0;
      for (let y = 0; y < ia.height; y += 1) {
        for (let x = 0; x < ia.width; x += 1) {
          const i = (y * ia.width + x) * 4;
          if (!differ(da, db, i) || differ(db, dc, i)) continue;
          changed += 1;
          const d = outside(x + 0.5, y + 0.5);
          // One pixel of grace: the glass's edge runs through pixels.
          if (d > 1) {
            off += 1;
            furthest = Math.max(furthest, d);
          }
        }
      }
      return { changed, off, furthest: +furthest.toFixed(1) };
    },
    { a: on.toString("base64"), b: off.toString("base64"), c: off2.toString("base64"), glass },
  );
  await helper.close();
  if (name) fs.writeFileSync(path.join(dir, `${name}.png`), on);
  return result;
}

function judge(label, s, { needShown = true, minType = 11, mayLeaveView = false } = {}) {
  if (needShown && !s.shown) return fail(`${label}: the picture is not showing`);
  if (!s.shown) return;
  if (!s.glassInsideView && !mayLeaveView) fail(`${label}: part of the glass is outside the window`);
  if (s.cornerError > 0.75) fail(`${label}: the picture's corners miss the glass by ${s.cornerError} px`);
  if (!s.clips) fail(`${label}: the picture's box does not clip`);
  if (s.pastTheBox.over > 0.5) fail(`${label}: ${s.pastTheBox.what} runs ${s.pastTheBox.over} px past the screen`);
  if (s.smallestType && s.smallestType.px < minType) fail(`${label}: type as small as ${s.smallestType.px} px (${s.smallestType.what})`);
}

await enterRoom(page);

// ---- At rest: the set is dark and its picture is not drawn -----------------------------------
record.rest = await state();
if (record.rest.shown) fail("rest: the picture is showing while the camera is elsewhere");

// ---- The move in, every frame -------------------------------------------------------------------
let spot = await findPick(page, { kind: "shot", shot: "tv" });
record.reachedBy = spot ? "in the resting view" : "after turning";
for (const dx of [-160, -160, -160]) {
  if (spot) break;
  await lookAround(page, dx);
  spot = await findPick(page, { kind: "shot", shot: "tv" });
}
if (!spot) throw new Error("the television cannot be reached");
await page.screenshot({ path: path.join(dir, "00-turned-to-the-set.png") });
{
  const samples = await page.evaluate(
    ({ x, y }) =>
      new Promise((done) => {
        const audit = window.__portfolioAudit.audit;
        const layer = document.querySelector(".tv-layer");
        const rows = [];
        const start = audit.focusStatus().generation;
        const canvas = document.querySelector(".room-stage canvas");
        for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, bubbles: true }));
        const tick = () => {
          const style = getComputedStyle(layer);
          const shown = style.visibility !== "hidden" && +style.opacity > 0.01;
          const glass = audit.screenCorners("tv");
          let error = null;
          if (shown && glass) {
            const m = new DOMMatrix(style.transform);
            const W = layer.offsetWidth;
            const H = layer.offsetHeight;
            error = Math.max(
              ...[
                [0, 0],
                [W, 0],
                [W, H],
                [0, H],
              ].map(([px, py], i) => {
                const p = m.transformPoint(new DOMPoint(px, py, 0, 1));
                return Math.hypot(p.x / p.w - glass[i][0] * innerWidth, p.y / p.w - glass[i][1] * innerHeight);
              }),
            );
          }
          rows.push({ shown, error });
          const f = audit.focusStatus();
          if ((f.generation !== start && f.settled && rows.length > 12) || rows.length > 400) done(rows);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    spot,
  );
  const shownRows = samples.filter((r) => r.shown);
  record.moveIn = {
    frames: samples.length,
    framesShowing: shownRows.length,
    firstShownAtFrame: samples.findIndex((r) => r.shown),
    worstCornerError: +Math.max(0, ...shownRows.map((r) => r.error ?? 99)).toFixed(2),
  };
  if (record.moveIn.worstCornerError > 0.75) fail(`move in: the picture left the glass by ${record.moveIn.worstCornerError} px on some frame`);
}
await settled(page);
await page.waitForTimeout(400);
record.camera = await page.evaluate(() => window.__portfolioAudit.audit.cameraSample());

// ---- Every channel ------------------------------------------------------------------------------
record.channels = {};
const names = await page.evaluate(() => [...document.querySelectorAll(".tv-layer .tv-channels button")].map((b) => b.textContent.trim()));
for (const [i, name] of names.entries()) {
  // The frames straight after the click are the channel change.
  await page.click(`.tv-layer .tv-channels button:nth-child(${i + 1})`);
  const during = await state();
  judge(`${name} (changing)`, during);
  await page.waitForTimeout(450);
  const s = await state();
  judge(name, s);
  s.pixels = await pixelsOffGlass(`1-${i + 1}-${name.toLowerCase()}`);
  if (s.pixels.off > 0) fail(`${name}: ${s.pixels.off} pixels of the picture are off the glass (up to ${s.pixels.furthest} px)`);
  if (s.pixels.changed < 2000) fail(`${name}: the picture barely shows (${s.pixels.changed} px)`);
  record.channels[name] = s;
}

// ---- Keys and the controller --------------------------------------------------------------------
const channel = () => page.evaluate(() => document.querySelector(".tv-layer .tv-channels button.on")?.textContent.trim());
await page.click(".tv-layer .tv-channels button:nth-child(1)");
await page.evaluate(() => document.activeElement?.blur());
record.keys = {};
for (const key of ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"]) {
  await page.keyboard.press(key);
  await page.waitForTimeout(120);
  record.keys[key] = await channel();
}
if (record.keys.ArrowDown !== names[1] || record.keys.ArrowRight !== names[2] || record.keys.ArrowUp !== names[1] || record.keys.ArrowLeft !== names[0]) fail(`arrow keys: ${JSON.stringify(record.keys)}`);
await page.keyboard.press("Enter");
await page.waitForTimeout(150);
record.keys.EnterOnHome = await channel();
if (record.keys.EnterOnHome !== "Community") fail(`Enter on Home went to ${record.keys.EnterOnHome}`);
await page.click('.tv-layer .tv-remote button[aria-label="Next channel"]');
await page.waitForTimeout(120);
record.remoteNext = await channel();
if (record.remoteNext !== names[2]) fail(`the controller's next went to ${record.remoteNext}`);
await page.click('.tv-layer .tv-remote button[aria-label="Previous channel"]');
await page.click('.tv-layer .tv-remote button[aria-label="Previous channel"]');
await page.waitForTimeout(120);

// ---- Head turned while watching -----------------------------------------------------------------
{
  await page.mouse.move(120, 120);
  await page.mouse.down();
  await page.mouse.move(120 + 140, 120 + 60, { steps: 10 });
  const mid = await state();
  // Turning the head can carry part of the set out of the window; the picture must stay on the glass.
  judge("head turning", mid, { mayLeaveView: true });
  await page.mouse.up();
  await frames(page, 3);
  const s = await state();
  judge("head turned", s, { mayLeaveView: true });
  s.pixels = await pixelsOffGlass("2-head-turned");
  if (s.pixels.off > 0) fail(`head turned: ${s.pixels.off} pixels off the glass`);
  record.headTurned = s;
  await page.mouse.move(260, 180);
  await page.mouse.down();
  await page.mouse.move(120, 120, { steps: 10 });
  await page.mouse.up();
}

// ---- Other window shapes ------------------------------------------------------------------------
record.shapes = {};
for (const [w, h] of [
  [2560, 1080],
  [1920, 1080],
  [1280, 720],
  [1024, 768],
  [820, 1180],
  [844, 390],
  [390, 844],
]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(250);
  await settled(page, 500);
  for (const name of ["Home", "Community"]) {
    await page.click(`.tv-layer .tv-channels button:nth-child(${names.indexOf(name) + 1})`);
    await page.waitForTimeout(350);
    const s = await state();
    // A phone held upright shows the whole set, so its picture is small: the floor there is lower.
    judge(`${w}x${h} ${name}`, s, { minType: Math.min(w, h) < 500 ? 10 : 11 });
    s.pixels = await pixelsOffGlass(`3-${w}x${h}-${name.toLowerCase()}`);
    if (s.pixels.off > 0) fail(`${w}x${h} ${name}: ${s.pixels.off} pixels off the glass`);
    record.shapes[`${w}x${h} ${name}`] = s;
  }
}

// ---- While the window is being resized ----------------------------------------------------------
{
  let worst = 0;
  let shownFrames = 0;
  for (let w = 1440; w >= 900; w -= 45) {
    await page.setViewportSize({ width: w, height: 900 });
    for (let i = 0; i < 3; i += 1) {
      await frames(page, 1);
      const s = await state();
      if (s.shown) {
        shownFrames += 1;
        worst = Math.max(worst, s.cornerError, s.pastTheBox.over);
      }
    }
  }
  record.resizing = { shownFrames, worstError: worst };
  if (worst > 0.75) fail(`resizing: the picture was ${worst} px off the glass`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await settled(page, 500);
}

// ---- The way out --------------------------------------------------------------------------------
{
  await page.keyboard.press("Escape");
  let worst = 0;
  let showing = 0;
  for (let i = 0; i < 40; i += 1) {
    await frames(page, 1);
    const s = await state();
    if (s.shown && s.cornerError !== undefined) {
      showing += 1;
      worst = Math.max(worst, s.cornerError);
    }
  }
  record.moveOut = { framesShowing: showing, worstCornerError: worst };
  if (worst > 0.75) fail(`move out: the picture was ${worst} px off the glass`);
  await settled(page);
  const s = await state();
  if (s.shown) fail("after leaving: the picture is still showing");
}

record.health = await health(page);
record.errors = errors;
if (errors.length) fail(`page errors: ${errors.join(" | ")}`);
fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 1));

console.log("reached", record.reachedBy, "| move in", JSON.stringify(record.moveIn), "| move out", JSON.stringify(record.moveOut), "| resizing", JSON.stringify(record.resizing));
for (const [name, s] of Object.entries(record.channels)) console.log(`  ${name.padEnd(10)} glass ${s.glassPx} px, page ${s.page.map(Math.round)}, corners ${s.cornerError} px, past box ${s.pastTheBox.over}, type >= ${s.smallestType?.px} px (${s.smallestType?.what}), scrolls ${s.showScrolls}, pixels off glass ${s.pixels.off}/${s.pixels.changed}`);
for (const [name, s] of Object.entries(record.shapes)) console.log(`  ${name.padEnd(20)} glass ${s.glassPx} px, page ${s.page?.map(Math.round)}, corners ${s.cornerError} px, type >= ${s.smallestType?.px} px, scrolls ${s.showScrolls}, pixels off glass ${s.pixels.off}/${s.pixels.changed}`);
console.log("keys", JSON.stringify(record.keys), "remote", record.remoteNext);
console.log(record.failures.length ? `FAILED (${record.failures.length})` : "PASS");
await browser.close();
process.exit(record.failures.length ? 1 : 0);
