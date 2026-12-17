// The room as a visitor meets it, measured: how big each clickable thing is and how much of it a
// pointer can actually reach, whether a click on each project book opens that book, whether the TV's
// content stays inside the glass (at every channel, during the move, at other window shapes), what
// the open book shows, and where dragging turns the room.   node refine-room.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, nav, settled, move, findPick, lookAround, frames, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/refine/baseline/room");
const { browser, page, errors } = await open();
const record = {};
const shot = (name) => page.screenshot({ path: path.join(dir, `${name}.png`) });
const audit = (fn, arg) => page.evaluate(fn, arg);
const rest = async () => {
  await page.keyboard.press("Escape");
  await move(page, () => page.keyboard.press("Escape"));
};

/** Every pick's box in pixels, and how many of a fine grid of pointer positions inside the box reach it. */
async function reach(filter) {
  return audit((filter) => {
    const a = window.__portfolioAudit.audit;
    const w = innerWidth;
    const h = innerHeight;
    return a
      .pickBounds()
      .filter((entry) => Object.keys(filter).every((key) => entry.pick[key] === filter[key]))
      .map((entry) => {
        if (!entry.box) return { pick: entry.pick, onScreen: false };
        const [x0, y0, x1, y1] = entry.box;
        const px = [(x1 - x0) * w, (y1 - y0) * h];
        let hit = 0;
        let total = 0;
        let cx = 0;
        let cy = 0;
        const others = {};
        const N = 12;
        for (let i = 0; i < N; i += 1) {
          for (let j = 0; j < N; j += 1) {
            const fx = x0 + ((i + 0.5) / N) * (x1 - x0);
            const fy = y0 + ((j + 0.5) / N) * (y1 - y0);
            if (fx < 0 || fx > 1 || fy < 0 || fy > 1) continue;
            total += 1;
            const got = a.pickAt(fx * 2 - 1, 1 - fy * 2);
            if (got && JSON.stringify(got) === JSON.stringify(entry.pick)) {
              hit += 1;
              cx += fx;
              cy += fy;
            } else {
              const key = got ? JSON.stringify(got) : "nothing";
              others[key] = (others[key] || 0) + 1;
            }
          }
        }
        return {
          pick: entry.pick,
          onScreen: total > 0,
          boxPx: px.map((v) => Math.round(v)),
          reachablePx: Math.round((px[0] * px[1] * hit) / (N * N)),
          reachableShare: total ? +(hit / total).toFixed(2) : 0,
          centre: hit ? [Math.round((cx / hit) * w), Math.round((cy / hit) * h)] : null,
          inFront: others,
        };
      });
  }, filter);
}

const padTitle = () => audit(() => (document.querySelector(".book-stage h3") ?? document.querySelector(".pad-stage .pad h3"))?.textContent ?? null);
const focus = () => audit(() => window.__portfolioAudit.audit.focusStatus());

await enterRoom(page);
record.health = await health(page);

// ---- 1. The resting view ------------------------------------------------------------------------
await shot("01-rest");
record.rest = {
  books: await reach({ kind: "book" }),
  journals: await reach({ kind: "journal" }),
  shots: await reach({ kind: "shot" }),
};

// ---- 2. Each project book, clicked directly from the resting view --------------------------------
record.directFromRest = [];
for (let index = 0; index < 5; index += 1) {
  const want = { kind: "book", shelf: "projects", index };
  const spot = await findPick(page, want);
  const row = { index, spot };
  if (spot) {
    await move(page, () => page.mouse.click(spot.x, spot.y));
    await page.waitForTimeout(2600);
    row.focus = (await focus()).focusKey;
    row.opened = await padTitle();
    if (index === 0) await shot("02-rest-click-book-0");
  }
  record.directFromRest.push(row);
  await rest();
}

// ---- 3. The shelf view and its three rows --------------------------------------------------------
for (const [label, name] of [
  ["Projects", "03-shelf-projects"],
  ["Research", "04-shelf-research"],
  ["Reading", "05-shelf-reading"],
]) {
  await nav(page, label);
  await shot(name);
  record[name] = { camera: await audit(() => window.__portfolioAudit.audit.cameraSample()), books: await reach({ kind: "book" }) };
  await rest();
}
// From the shelf view, click each project book.
record.directFromShelf = [];
for (let index = 0; index < 5; index += 1) {
  await nav(page, "Projects");
  const spot = await findPick(page, { kind: "book", shelf: "projects", index });
  const row = { index, spot };
  if (spot) {
    await move(page, () => page.mouse.click(spot.x, spot.y));
    await page.waitForTimeout(2600);
    row.opened = await padTitle();
    if (index === 2) {
      await shot("06-book-open");
      // The baseline had a note pad beside the book; now the writing is on the book's own pages.
      row.pad = await audit(() => {
        const pad = document.querySelector(".pad-stage .pad");
        if (!pad) return { onThePages: Boolean(window.__portfolioAudit.audit.pageCorners?.()) };
        const box = pad.getBoundingClientRect();
        return { pinned: Boolean(document.querySelector(".pad-stage").dataset.pinned), box: [box.left, box.top, box.width, box.height].map(Math.round) };
      });
    }
  }
  record.directFromShelf.push(row);
  await rest();
}

// ---- 4. A journal from the resting view ----------------------------------------------------------
{
  const spot = await findPick(page, { kind: "journal", index: 2 });
  await page.mouse.click(spot.x, spot.y);
  await page.waitForTimeout(2800);
  await shot("07-journal-open");
  record.journal = { spot, opened: await padTitle() };
  await rest();
}

// ---- 5. The television ---------------------------------------------------------------------------
/** Is every box of the TV's content inside the glass as the camera sees it? Worst overshoot in pixels. */
const tvBounds = () =>
  audit(() => {
    const a = window.__portfolioAudit.audit;
    const quad = a.screenCorners("tv");
    const layer = document.querySelector(".tv-layer");
    const style = getComputedStyle(layer);
    const shown = style.visibility !== "hidden" && +style.opacity > 0.01;
    if (!quad) return { shown, quad: null };
    const q = quad.map(([x, y]) => [x * innerWidth, y * innerHeight]);
    // Signed distance outside a convex quad given clockwise in screen space (y down): > 0 is outside.
    const outside = (px, py) => {
      let worst = -Infinity;
      for (let i = 0; i < 4; i += 1) {
        const [ax, ay] = q[i];
        const [bx, by] = q[(i + 1) % 4];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        worst = Math.max(worst, -((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / len);
      }
      return worst;
    };
    const over = (box) => Math.max(outside(box.left, box.top), outside(box.right, box.top), outside(box.right, box.bottom), outside(box.left, box.bottom));
    const box = layer.getBoundingClientRect();
    let worstChild = { over: -Infinity, what: "" };
    let smallest = Infinity;
    for (const el of layer.querySelectorAll(".tv *")) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const o = over(r);
      if (o > worstChild.over) worstChild = { over: +o.toFixed(1), what: `${el.tagName.toLowerCase()}.${el.className || ""} "${(el.textContent || "").trim().slice(0, 24)}"` };
      if (el.childElementCount === 0 && (el.textContent || "").trim()) smallest = Math.min(smallest, (parseFloat(getComputedStyle(el).fontSize) * r.height) / (el.offsetHeight || r.height));
    }
    const quadW = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    const quadH = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
    return {
      shown,
      glass: q.map((p) => p.map((v) => +v.toFixed(1))),
      glassPx: [Math.round(quadW), Math.round(quadH)],
      layer: [box.left, box.top, box.right, box.bottom].map((v) => +v.toFixed(1)),
      layerOverGlassPx: +over(box).toFixed(1),
      worstChild,
      smallestTypePx: Number.isFinite(smallest) ? +smallest.toFixed(1) : null,
      scrolls: [...layer.querySelectorAll(".tv, .tv-show, .tv-channels")].filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).map((el) => `${el.className} ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`),
    };
  });

record.tv = { channels: {} };
{
  let spot = await findPick(page, { kind: "shot", shot: "tv" });
  record.tv.reachableFromRest = Boolean(spot);
  // Not in the resting picture: turn the room, as a visitor would have to.
  for (const dx of [-110, 220, -400]) {
    if (spot) break;
    await lookAround(page, dx);
    record.tv.lookedAround = (record.tv.lookedAround || 0) + dx;
    spot = await findPick(page, { kind: "shot", shot: "tv" });
  }
  record.tv.spot = spot;
  fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 1));
  // During the move: is the content ever on screen while off the glass?
  const before = (await focus()).generation;
  await page.mouse.click(spot.x, spot.y);
  const during = [];
  for (let i = 0; i < 90; i += 1) {
    const s = await tvBounds();
    during.push({ shown: s.shown, over: s.layerOverGlassPx ?? null });
    await frames(page, 1);
    const f = await focus();
    if (f.generation !== before && f.settled && f.contentVisible && i > 20) break;
  }
  record.tv.duringMove = { samples: during.length, shownSamples: during.filter((d) => d.shown).length, worstOverWhileShown: Math.max(-999, ...during.filter((d) => d.shown && d.over !== null).map((d) => d.over)) };
  await settled(page);
  record.tv.camera = await audit(() => window.__portfolioAudit.audit.cameraSample());
  const names = await audit(() => [...document.querySelectorAll(".tv-layer .tv-channels button")].map((b) => b.textContent.trim()));
  for (const [i, name] of names.entries()) {
    await page.click(`.tv-layer .tv-channels button:nth-child(${i + 1})`);
    await page.waitForTimeout(350);
    record.tv.channels[name] = await tvBounds();
    await shot(`08-tv-${i + 1}-${name.toLowerCase()}`);
  }
  // Keyboard: arrows step the channels.
  await page.click(".tv-layer .tv-channels button:nth-child(1)");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  record.tv.arrowDown = await audit(() => document.querySelector(".tv-layer .tv-channels button.on")?.textContent.trim());
  // Other window shapes, with the TV still in focus.
  record.tv.shapes = {};
  for (const [w, h] of [
    [1920, 1080],
    [1280, 720],
    [1024, 768],
    [820, 1180],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(700);
    await frames(page, 3);
    record.tv.shapes[`${w}x${h}`] = await tvBounds();
    await shot(`09-tv-${w}x${h}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(600);
  await rest();
}

// ---- 6. Looking around ----------------------------------------------------------------------------
record.look = {};
async function dragYaw(dx) {
  await page.mouse.move(700, 150);
  await page.mouse.down();
  await page.mouse.move(700 + dx, 150, { steps: 20 });
  await page.mouse.up();
  await frames(page, 6);
  return (await focus()).roomYaw;
}
record.look.restLeft = await dragYaw(-600);
await shot("10-rest-turned-one-way");
record.look.restRight = await dragYaw(1200);
await shot("11-rest-turned-other-way");
await dragYaw(-600);
await rest();
for (const [label, key] of [
  ["About", "computer"],
  ["Projects", "shelf"],
  ["Contact", "phone"],
]) {
  await nav(page, label);
  const a = await audit(() => window.__portfolioAudit.audit.cameraSample());
  await dragYaw(-300);
  const b = await audit(() => window.__portfolioAudit.audit.cameraSample());
  record.look[`dragIn_${key}`] = { cameraMoved: JSON.stringify(a) !== JSON.stringify(b), focus: (await focus()).focusKey };
  await rest();
}
// Keyboard and wheel at rest.
{
  const a = await audit(() => window.__portfolioAudit.audit.cameraSample());
  for (const key of ["ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowUp"]) await page.keyboard.press(key);
  await page.mouse.wheel(0, 300);
  await frames(page, 6);
  const b = await audit(() => window.__portfolioAudit.audit.cameraSample());
  record.look.keysOrWheelAtRest = JSON.stringify(a) !== JSON.stringify(b);
}

record.errors = errors;
record.healthEnd = await health(page);
fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 1));

// ---- A short account ----------------------------------------------------------------------------
const line = (label, value) => console.log(label.padEnd(34), typeof value === "string" ? value : JSON.stringify(value));
console.log("REST");
for (const b of record.rest.books) line(`  ${b.pick.shelf} ${b.pick.index}`, b.onScreen ? `box ${b.boxPx} px, reachable ${b.reachableShare} (${b.reachablePx} px²) in front: ${JSON.stringify(b.inFront)}` : "off screen");
for (const j of record.rest.journals) line(`  journal ${j.pick.index}`, j.onScreen ? `box ${j.boxPx} px, reachable ${j.reachableShare}` : "off screen");
for (const s of record.rest.shots) line(`  ${s.pick.shot}`, s.onScreen ? `box ${s.boxPx} px, reachable ${s.reachableShare}` : "off screen");
console.log("DIRECT CLICK FROM REST");
for (const r of record.directFromRest) line(`  projects ${r.index}`, r.spot ? `cells ${r.spot.cells} -> focus ${r.focus}, opened "${r.opened}"` : "no reachable point");
console.log("SHELF VIEW");
for (const name of ["03-shelf-projects", "04-shelf-research", "05-shelf-reading"]) {
  console.log(" ", name, JSON.stringify(record[name].camera.position.map((v) => +v.toFixed(2))));
  for (const b of record[name].books) line(`    ${b.pick.shelf} ${b.pick.index}`, b.onScreen ? `box ${b.boxPx} px, reachable ${b.reachableShare}` : "off screen");
}
for (const r of record.directFromShelf) line(`  click projects ${r.index}`, r.spot ? `opened "${r.opened}"` : "no reachable point");
console.log("TV");
line("  during move", record.tv.duringMove);
for (const [name, c] of Object.entries(record.tv.channels)) line(`  ${name}`, `glass ${c.glassPx} px, layer over glass ${c.layerOverGlassPx} px, worst child ${c.worstChild.over} px (${c.worstChild.what}), smallest type ${c.smallestTypePx} px, overflow ${JSON.stringify(c.scrolls)}`);
for (const [name, c] of Object.entries(record.tv.shapes)) line(`  ${name}`, c.quad === null ? "glass not in view" : `shown ${c.shown}, glass ${c.glassPx} px, layer over glass ${c.layerOverGlassPx} px, worst child ${c.worstChild.over} px, smallest type ${c.smallestTypePx} px`);
line("  arrow down ->", record.tv.arrowDown);
console.log("LOOK");
line("  ", record.look);
line("errors", errors);
await browser.close();
