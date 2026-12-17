// Books: can every one be taken straight from where it stands, does it travel to the desk as one
// object, is what it says written on its own pages and nowhere else, and does it go back?
//   - a direct click on every shelf book (from the case and from its shelf) and on every journal;
//   - on every frame of the way there and back: the shut book and the open one are never both drawn
//     and never both missing, no more than one volume is on the desk or in the air, the shut book
//     never jumps, and nothing is written until the book lies open;
//   - the two pages of text land on the book's two pages (corner error in pixels), clip, and hold
//     their content; with the text switched off and on, no pixel off the pages changes;
//   - type size on screen; every link and button on the pages can be hit; pages turn; text scrolls;
//   - the place a book came from stays empty and its neighbour leans into it;
//   - a second book asked for while one is open; windows of other shapes.
//   node book.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, settled, move, nav, findPick, frames, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/refine/book");
const { browser, page, errors } = await open();
const record = { failures: [], books: {}, journals: {}, shapes: {} };
const fail = (what) => {
  record.failures.push(what);
  console.log("FAIL", what);
};
const shot = (name) => page.screenshot({ path: path.join(dir, `${name}.png`) });

/** The pages of text against the pages of the book, on the frame now showing. */
const pages = () =>
  page.evaluate(() => {
    const audit = window.__portfolioAudit.audit;
    const stage = document.querySelector(".book-stage");
    if (!stage) return { stage: false, shown: false };
    const style = getComputedStyle(stage);
    const shown = stage.dataset.on === "1" && style.visibility !== "hidden";
    const quads = audit.pageCorners();
    const reading = audit.readingStatus();
    const out = { stage: true, shown, open: reading.open, quads: Boolean(quads), single: stage.dataset.single === "1", title: stage.querySelector("h3")?.textContent ?? null };
    if (!shown || !quads) return out;
    const base = stage.getBoundingClientRect();
    out.pages = {};
    for (const side of ["verso", "recto"]) {
      const el = stage.querySelector(`.book-page.${side}`);
      const q = quads[side].map(([x, y]) => [x * innerWidth, y * innerHeight]);
      const W = el.offsetWidth;
      const H = el.offsetHeight;
      const m = new DOMMatrix(getComputedStyle(el).transform);
      const to = (x, y) => {
        const p = m.transformPoint(new DOMPoint(x, y, 0, 1));
        return [p.x / p.w + base.left, p.y / p.w + base.top];
      };
      const corners = [
        [0, 0],
        [W, 0],
        [W, H],
        [0, H],
      ].map(([x, y]) => to(x, y));
      const info = {};
      info.cornerError = +Math.max(...corners.map((c, i) => Math.hypot(c[0] - q[i][0], c[1] - q[i][1]))).toFixed(2);
      info.clips = getComputedStyle(el).contain === "strict" || getComputedStyle(el).overflow === "hidden";
      // How big a page pixel is on screen, where the page is smallest (its far edge).
      info.scale = +(Math.min(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])) / W).toFixed(3);
      info.inView = q.every(([x, y]) => x >= -1 && y >= -1 && x <= innerWidth + 1 && y <= innerHeight + 1);
      // The page as it is laid out, before it is carried onto the paper.
      const held = el.style.transform;
      el.style.transform = "none";
      const box = el.getBoundingClientRect();
      let worst = { over: 0, what: "" };
      let smallest = { px: Infinity, what: "" };
      const controls = [];
      for (const node of el.querySelectorAll("*")) {
        const r = node.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || getComputedStyle(node).display === "none") continue;
        let x0 = r.left;
        let y0 = r.top;
        let x1 = r.right;
        let y1 = r.bottom;
        for (let up = node.parentElement; up && up !== el; up = up.parentElement) {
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
        if (over > worst.over) worst = { over: +over.toFixed(1), what: `${node.tagName.toLowerCase()}.${node.className}` };
        if ([...node.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
          const size = parseFloat(getComputedStyle(node).fontSize) * info.scale;
          if (size < smallest.px) smallest = { px: +size.toFixed(1), what: `${node.tagName.toLowerCase()} "${node.textContent.trim().slice(0, 24)}"` };
        }
        if ((node.tagName === "A" || node.tagName === "BUTTON") && !node.disabled) {
          controls.push({ node, at: [(x0 + x1) / 2 - box.left, (y0 + y1) / 2 - box.top], size: [(x1 - x0) * info.scale, (y1 - y0) * info.scale] });
        }
      }
      const leaf = el.querySelector(".book-leaf");
      info.scrolls = leaf.scrollHeight > leaf.clientHeight + 1;
      info.words = leaf.textContent.trim().split(/\s+/).length;
      el.style.transform = held;
      // Each control, where it is drawn: does a pointer there reach it?
      let missed = 0;
      let smallestTarget = Infinity;
      const missedWhat = [];
      for (const control of controls) {
        const [x, y] = to(control.at[0], control.at[1]);
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(hit === control.node || control.node.contains(hit))) {
          missed += 1;
          missedWhat.push(`${control.node.textContent.trim().slice(0, 20)} -> ${hit ? hit.tagName + "." + hit.className : "nothing"}`);
        }
        smallestTarget = Math.min(smallestTarget, control.size[1]);
      }
      info.pastTheBox = worst;
      info.smallestType = smallest;
      info.controls = controls.length;
      info.controlsMissed = missed;
      info.missedWhat = missedWhat.slice(0, 3);
      info.smallestTarget = +smallestTarget.toFixed(1);
      info.links = [...el.querySelectorAll("a")].map((a) => a.getAttribute("href"));
      out.pages[side] = info;
    }
    return out;
  });

function judge(label, s, { minType = 11, single = false } = {}) {
  if (!s.shown) return fail(`${label}: nothing is written in the open book`);
  for (const side of ["verso", "recto"]) {
    const p = s.pages[side];
    if (p.cornerError > 0.75) fail(`${label} ${side}: the text misses its page by ${p.cornerError} px`);
    if (!p.clips) fail(`${label} ${side}: the page of text does not clip`);
    if (p.pastTheBox.over > 0.5) fail(`${label} ${side}: ${p.pastTheBox.what} runs ${p.pastTheBox.over} px past the page`);
    if (p.smallestType.px < minType) fail(`${label} ${side}: type as small as ${p.smallestType.px} px (${p.smallestType.what})`);
    if (p.controlsMissed) fail(`${label} ${side}: ${p.controlsMissed} of ${p.controls} links and buttons cannot be hit (${p.missedWhat.join("; ")})`);
    if (!single && !p.inView) fail(`${label} ${side}: part of the page is outside the window`);
  }
  if (single && !s.pages.verso.inView && !s.pages.recto.inView) fail(`${label}: neither page is wholly in the window`);
}

/** Record every frame until the camera and the books have come to rest. */
async function recordUntilStill(action, { maxFrames = 600 } = {}) {
  await page.evaluate((max) => {
    const audit = window.__portfolioAudit.audit;
    const rec = (window.__bookRec = { rows: [], done: false });
    const stage = () => document.querySelector(".book-stage");
    let still = 0;
    const tick = (now) => {
      const reading = audit.readingStatus();
      const focus = audit.focusStatus();
      const el = stage();
      rec.rows.push({
        t: now,
        on: Boolean(el && el.dataset.on === "1"),
        open: reading.open,
        settled: focus.settled,
        volumes: reading.volumes.filter((v) => v.phase !== "home" || v.tipped > 0.001 || Math.hypot(v.at[0] - v.home[0], v.at[1] - v.home[1], v.at[2] - v.home[2]) > 0.0005),
        all: rec.rows.length === 0 ? reading.volumes : undefined,
      });
      const moving = reading.volumes.some((v) => v.phase === "carry" || (v.phase === "read" && v.opened > 0 && v.opened < 1) || (v.phase === "out" && true));
      const waiting = !focus.settled || moving;
      still = waiting ? 0 : still + 1;
      if ((still > 20 && rec.rows.length > 30) || rec.rows.length >= max) rec.done = true;
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, maxFrames);
  await action();
  await page.waitForFunction(() => window.__bookRec.done, null, { timeout: 30000 });
  return page.evaluate(() => window.__bookRec.rows);
}

/** What the frames of a journey say. */
function journey(label, rows) {
  const out = { frames: rows.length, seconds: +((rows.at(-1).t - rows[0].t) / 1000).toFixed(2) };
  let bothOrNeither = 0;
  let crowded = 0;
  let wroteEarly = 0;
  let biggestStep = 0;
  let fastest = 0;
  const last = new Map();
  let previous = null;
  for (const row of rows) {
    const busy = row.volumes.filter((v) => v.phase === "carry" || v.phase === "read");
    if (busy.length > 1) crowded += 1;
    for (const v of row.volumes) {
      if (v.closedShown === v.openShown) bothOrNeither += 1;
      const before = last.get(v.id);
      if (before && before.closedShown && v.closedShown && previous) {
        const step = Math.hypot(v.at[0] - before.at[0], v.at[1] - before.at[1], v.at[2] - before.at[2]);
        const dt = Math.max(1, row.t - previous.t) / 1000;
        biggestStep = Math.max(biggestStep, step);
        // A dropped frame makes a long step; speed is what shows a jump.
        fastest = Math.max(fastest, step / dt);
      }
      last.set(v.id, v);
    }
    const reading = row.volumes.find((v) => v.phase === "read");
    if (row.on && !(reading && reading.opened >= 1)) wroteEarly += 1;
    previous = row;
  }
  out.bothOrNeither = bothOrNeither;
  out.crowded = crowded;
  out.wroteEarly = wroteEarly;
  out.biggestStep = +biggestStep.toFixed(4);
  out.fastest = +fastest.toFixed(2);
  out.framesWritten = rows.filter((r) => r.on).length;
  if (bothOrNeither) fail(`${label}: on ${bothOrNeither} frames a book was drawn both shut and open, or not at all`);
  if (crowded) fail(`${label}: on ${crowded} frames more than one volume was on the desk or in the air`);
  if (wroteEarly) fail(`${label}: on ${wroteEarly} frames text was drawn before the book lay open`);
  if (fastest > 4) fail(`${label}: a shut book moved at ${out.fastest} m/s (step ${out.biggestStep} m)`);
  return out;
}

const status = () => page.evaluate(() => window.__portfolioAudit.audit.readingStatus());
const titles = () => page.evaluate(() => [...document.querySelectorAll(".book-others ol button")].map((b) => b.textContent.trim()));

/** Pixels that change when the writing is switched off: all of them must be on the two pages. */
async function pixelsOffPages(name) {
  const hide = (on) => page.evaluate((on) => (document.querySelector(".book-stage").style.display = on ? "none" : ""), on);
  await hide(true);
  const off = await page.screenshot({ type: "png" });
  await hide(false);
  const on = await page.screenshot({ type: "png" });
  await hide(true);
  const off2 = await page.screenshot({ type: "png" });
  await hide(false);
  const quads = await page.evaluate(() => {
    const q = window.__portfolioAudit.audit.pageCorners();
    return [q.verso, q.recto].map((quad) => quad.map(([x, y]) => [x * innerWidth, y * innerHeight]));
  });
  const helper = await browser.newPage();
  const result = await helper.evaluate(
    async ({ a, b, c, quads }) => {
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
      const data = (image) => {
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, ia.width, ia.height).data;
      };
      const da = data(ia);
      const db = data(ib);
      const dc = data(ic);
      const differ = (p, q, i) => Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) >= 24;
      const outside = (quad, px, py) => {
        let worst = -Infinity;
        for (let i = 0; i < 4; i += 1) {
          const [ax, ay] = quad[i];
          const [bx, by] = quad[(i + 1) % 4];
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
          const d = Math.min(outside(quads[0], x + 0.5, y + 0.5), outside(quads[1], x + 0.5, y + 0.5));
          if (d > 1) {
            off += 1;
            furthest = Math.max(furthest, d);
          }
        }
      }
      return { changed, off, furthest: +furthest.toFixed(1) };
    },
    { a: on.toString("base64"), b: off.toString("base64"), c: off2.toString("base64"), quads },
  );
  await helper.close();
  if (name) fs.writeFileSync(path.join(dir, `${name}.png`), on);
  return result;
}

const closeBook = () =>
  recordUntilStill(async () => {
    await page.keyboard.press("Escape");
  });

await enterRoom(page);

// ---- Straight from the chair --------------------------------------------------------------------
// No navigation bar: turn the head to the bookcase and click a book on the top shelf.
{
  for (let i = 0; i < 2; i += 1) await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 4; i += 1) await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(900);
  await shot("00-chair-turned-to-the-case");
  const reach = {};
  for (const [shelf, count] of [
    ["projects", 5],
    ["research", 2],
    ["reading", 3],
  ]) {
    for (let index = 0; index < count; index += 1) reach[`${shelf}:${index}`] = (await findPick(page, { kind: "book", shelf, index }))?.cells ?? 0;
  }
  record.fromChair = { reach };
  const unreachable = Object.entries(reach).filter(([, cells]) => !cells);
  if (unreachable.length) fail(`from the chair: ${unreachable.map(([id]) => id).join(", ")} cannot be clicked after turning to the case`);
  const spot = await findPick(page, { kind: "book", shelf: "projects", index: 0 });
  if (spot) {
    const rows = await recordUntilStill(() => page.mouse.click(spot.x, spot.y));
    record.fromChair.journey = journey("from the chair", rows);
    await page.waitForTimeout(400);
    const s = await pages();
    judge("from the chair", s);
    record.fromChair.title = s.title;
    await shot("01-from-the-chair-open");
    await closeBook();
    await page.keyboard.press("Escape");
    await settled(page);
  }
  // In the chair again, Esc turns the head back to straight ahead.
  const turnedBy = () => page.evaluate(() => { const f = window.__portfolioAudit.audit.focusStatus(); return [f.name, +f.roomYaw.toFixed(3), +f.roomPitch.toFixed(3)]; });
  record.fromChair.leftLooking = await turnedBy();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  record.fromChair.afterEsc = await turnedBy();
  if (record.fromChair.afterEsc[0] !== "rest" || Math.abs(record.fromChair.afterEsc[1]) > 0.002 || Math.abs(record.fromChair.afterEsc[2]) > 0.002) fail(`Esc in the chair did not look straight ahead again: ${record.fromChair.afterEsc}`);
}

// ---- Every shelf book, by a click on the book ---------------------------------------------------
const shelves = [
  ["projects", "Projects", 5],
  ["research", "Research", 2],
  ["reading", "Reading", 3],
];
for (const [shelf, label, count] of shelves) {
  for (let index = 0; index < count; index += 1) {
    const id = `${shelf}:${index}`;
    // Odd ones from the whole case, even ones from their own shelf: both ways in are tested.
    const fromCase = index % 2 === 1;
    await page.keyboard.press("Escape");
    await settled(page, 100);
    if (fromCase) {
      await nav(page, label);
      await move(page, () => page.keyboard.press("Escape"));
      const whole = await findPick(page, { kind: "shot", shot: "shelf" });
      if (!whole) {
        fail(`${id}: the case cannot be clicked from where the chair was left`);
        continue;
      }
      await move(page, () => page.mouse.click(whole.x, whole.y));
    } else {
      await nav(page, label);
    }
    const bounds = await page.evaluate((want) => {
      const all = window.__portfolioAudit.audit.pickBounds();
      const hit = all.find((b) => b.pick.kind === "book" && b.pick.shelf === want.shelf && b.pick.index === want.index);
      return hit?.box ? { width: Math.round((hit.box[2] - hit.box[0]) * innerWidth), height: Math.round((hit.box[3] - hit.box[1]) * innerHeight) } : null;
    }, { shelf, index }).catch(() => null);
    const spot = await findPick(page, { kind: "book", shelf, index });
    const entry = { from: fromCase ? "the whole case" : "its shelf", spine: bounds, cells: spot?.cells ?? 0 };
    record.books[id] = entry;
    if (!spot) {
      fail(`${id}: the book cannot be clicked from ${entry.from}`);
      continue;
    }
    if (id === "projects:1") await shot("02-case-view");
    if (id === "projects:0") await shot("02-row-projects");
    if (id === "research:0") await shot("02-row-research");
    if (id === "reading:0") await shot("02-row-reading");
    const before = (await status()).volumes;
    const rows = await recordUntilStill(() => page.mouse.click(spot.x, spot.y));
    entry.journey = journey(id, rows);
    await page.waitForTimeout(350);
    const s = await pages();
    judge(id, s);
    const list = await titles();
    entry.title = s.title;
    entry.type = s.shown ? Math.min(s.pages.verso.smallestType.px, s.pages.recto.smallestType.px) : null;
    entry.pages = s.pages;
    if (s.open !== id) fail(`${id}: the book that opened is ${s.open}`);
    if (s.title !== list[index]) fail(`${id}: the open book says "${s.title}", the one clicked is "${list[index]}"`);
    // Its place on the shelf is empty, and the book to its right has tipped into the gap.
    const now = (await status()).volumes;
    const self = now.find((v) => v.id === id);
    const right = now.find((v) => v.id === `${shelf}:${index + 1}`);
    entry.away = +Math.hypot(self.at[0] - self.home[0], self.at[1] - self.home[1], self.at[2] - self.home[2]).toFixed(3);
    entry.neighbourTipped = right ? right.tipped : null;
    if (entry.away < 0.3) fail(`${id}: the shut book is still at its place (${entry.away} m away)`);
    if (right && right.tipped < 0.03) fail(`${id}: the book to its right did not lean into the gap`);
    // The open book lies on the desk without running into anything else on it.
    entry.touching = await page.evaluate(() => window.__portfolioAudit.audit.spreadTouching());
    if (entry.touching?.hits.length) fail(`${id}: the open book runs into ${entry.touching.hits.join("; ")}`);
    if (id === "projects:1") {
      entry.pixels = await pixelsOffPages("03-open-noteleaf");
      if (entry.pixels.off > 0) fail(`${id}: ${entry.pixels.off} pixels of writing are off the pages (up to ${entry.pixels.furthest} px)`);
      if (entry.pixels.changed < 3000) fail(`${id}: the writing barely shows (${entry.pixels.changed} px)`);
    }
    const back = await closeBook();
    entry.back = journey(`${id} back`, back);
    const after = (await status()).volumes;
    const moved = after.filter((v, i) => Math.hypot(v.at[0] - before[i].at[0], v.at[1] - before[i].at[1], v.at[2] - before[i].at[2]) > 0.0006 || v.phase !== "home");
    if (moved.length) fail(`${id}: after it was put back, ${moved.map((v) => v.id).join(", ")} not where they started`);
    if ((await pages()).shown) fail(`${id}: writing still drawn after the book was put back`);
  }
}
await page.keyboard.press("Escape");
await settled(page);

// ---- Pages, scrolling, links --------------------------------------------------------------------
{
  await nav(page, "Projects");
  const spot = await findPick(page, { kind: "book", shelf: "projects", index: 0 });
  await recordUntilStill(() => page.mouse.click(spot.x, spot.y));
  await page.waitForTimeout(350);
  const heading = () => page.evaluate(() => document.querySelector(".book-page.recto h4")?.textContent.trim() ?? null);
  const count = await page.evaluate(() => document.querySelectorAll(".book-contents button").length);
  const seen = [await heading()];
  let worstType = Infinity;
  let scrolled = null;
  for (let i = 1; i < count; i += 1) {
    await page.keyboard.press("ArrowRight");
    await frames(page, 3);
    seen.push(await heading());
    const s = await pages();
    judge(`ORCA page ${i + 1}`, s);
    worstType = Math.min(worstType, s.pages.recto.smallestType.px);
    if (s.pages.recto.scrolls && scrolled === null) {
      // The wheel over the right-hand page moves its text.
      const at = await page.evaluate(() => {
        const q = window.__portfolioAudit.audit.pageCorners().recto;
        return { x: ((q[0][0] + q[2][0]) / 2) * innerWidth, y: ((q[0][1] + q[2][1]) / 2) * innerHeight };
      });
      await page.mouse.move(at.x, at.y);
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(250);
      scrolled = await page.evaluate(() => document.querySelector(".book-page.recto .book-leaf").scrollTop);
      const s2 = await pages();
      judge(`ORCA page ${i + 1} scrolled`, s2);
      await shot("04-page-scrolled");
    }
  }
  await page.keyboard.press("ArrowLeft");
  await frames(page, 3);
  const backOne = await heading();
  // The contents list goes to a page by a click on its name.
  await page.click(".book-contents li:nth-child(1) button");
  await frames(page, 3);
  const first = await heading();
  record.pages = { count, seen, distinct: new Set(seen).size, backOne, first, scrolledTo: scrolled, smallestType: worstType };
  if (new Set(seen).size !== count) fail(`pages: ${count} chapters but ${new Set(seen).size} different headings seen`);
  if (backOne !== seen[count - 2]) fail("pages: the left arrow did not turn back one page");
  if (first !== seen[0]) fail("pages: the contents list did not go to the first page");
  if (scrolled !== null && scrolled < 20) fail("pages: the wheel did not scroll a page with more text than fits");
  const s = await pages();
  record.pages.links = s.pages.verso.links;
  if (!s.pages.verso.links.length || s.pages.verso.links.some((href) => !href)) fail("pages: the book's links are missing");

  // ---- Another book while this one is open ----------------------------------------------------
  const rows = await recordUntilStill(() => page.click(".book-others li:nth-child(3) button"));
  record.second = journey("second book", rows);
  await page.waitForTimeout(350);
  const then = await pages();
  judge("second book", then);
  record.second.title = then.title;
  record.second.open = then.open;
  if (then.open !== "projects:2") fail(`second book: ${then.open} is open, projects:2 was asked for`);
  // The first went all the way home before the second set off for the desk.
  const firstHome = rows.findIndex((r) => !r.volumes.some((v) => v.id === "projects:0" && v.phase !== "home"));
  const secondCarried = rows.findIndex((r) => r.volumes.some((v) => v.id === "projects:2" && (v.phase === "carry" || v.phase === "read")));
  const firstLeftDesk = rows.findIndex((r) => !r.volumes.some((v) => v.id === "projects:0" && (v.phase === "carry" || v.phase === "read")));
  record.second.order = { firstLeftDeskAtFrame: firstLeftDesk, secondSetOffAtFrame: secondCarried, firstHomeAtFrame: firstHome };
  if (secondCarried < firstLeftDesk) fail("second book: it set off before the first had left the desk");
  await shot("05-second-book");
  await closeBook();
  await page.keyboard.press("Escape");
  await settled(page);
}

// ---- The journals on the desk -------------------------------------------------------------------
for (let index = 0; index < 5; index += 1) {
  const id = `journal:${index}`;
  const spot = await findPick(page, { kind: "journal", index });
  const entry = { cells: spot?.cells ?? 0 };
  record.journals[id] = entry;
  if (!spot) {
    fail(`${id}: cannot be clicked from the chair`);
    continue;
  }
  const rows = await recordUntilStill(() => page.mouse.click(spot.x, spot.y));
  entry.journey = journey(id, rows);
  await page.waitForTimeout(350);
  const s = await pages();
  judge(id, s);
  entry.title = s.title;
  entry.type = s.shown ? Math.min(s.pages.verso.smallestType.px, s.pages.recto.smallestType.px) : null;
  if (s.open !== id) fail(`${id}: ${s.open} opened`);
  entry.stack = await page.evaluate(() => window.__portfolioAudit.audit.journalStackStatus().assert);
  entry.touching = await page.evaluate(() => window.__portfolioAudit.audit.spreadTouching());
  if (entry.touching?.hits.length) fail(`${id}: the open journal runs into ${entry.touching.hits.join("; ")}`);
  if (index === 0) await shot("06-journal-open");
  if (index === 1) {
    // Straight to another journal from the list in the open one.
    const swap = await recordUntilStill(() => page.click(".book-others li:nth-child(4) button"));
    entry.swap = journey("journal to journal", swap);
    await page.waitForTimeout(300);
    const t = await pages();
    judge("journal to journal", t);
    if (t.open !== "journal:3") fail(`journal to journal: ${t.open} opened`);
  }
  const back = await closeBook();
  entry.back = journey(`${id} back`, back);
  const stack = await page.evaluate(() => window.__portfolioAudit.audit.journalStackStatus());
  entry.stackAfter = stack.assert;
  if (stack.openIndex !== null) fail(`${id}: the stack still has a journal out after it was put back`);
  await settled(page);
}

// ---- Other window shapes ------------------------------------------------------------------------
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
  await page.waitForTimeout(300);
  await settled(page, 300);
  await nav(page, "Research");
  const spot = await findPick(page, { kind: "book", shelf: "research", index: 0 });
  const key = `${w}x${h}`;
  if (!spot) {
    fail(`${key}: the book cannot be clicked on its shelf`);
    continue;
  }
  const rows = await recordUntilStill(() => page.mouse.click(spot.x, spot.y));
  const entry = { journey: journey(key, rows) };
  await page.waitForTimeout(400);
  let s = await pages();
  judge(key, s, { single: s.single });
  entry.single = s.single;
  entry.recto = { scale: s.pages.recto.scale, type: s.pages.recto.smallestType, inView: s.pages.recto.inView, target: s.pages.recto.smallestTarget };
  entry.verso = { scale: s.pages.verso.scale, type: s.pages.verso.smallestType, inView: s.pages.verso.inView, target: s.pages.verso.smallestTarget };
  await shot(`07-${key}-recto`);
  if (s.single) {
    if (!s.pages.recto.inView) fail(`${key}: the page being read is not wholly in the window`);
    // The other page: the button at the foot swings the camera across.
    await move(page, () => page.click(".book-page.recto .book-flip"));
    await page.waitForTimeout(300);
    s = await pages();
    judge(`${key} contents page`, s, { single: true });
    if (!s.pages.verso.inView) fail(`${key}: the contents page is not wholly in the window after asking for it`);
    await shot(`07-${key}-verso`);
  }
  entry.pixels = await pixelsOffPages();
  if (entry.pixels.off > 0) fail(`${key}: ${entry.pixels.off} pixels of writing are off the pages (up to ${entry.pixels.furthest} px)`);
  if (s.pages.recto.scrolls && !record.scroll) {
    // More text than fits: the wheel over the page moves it, and it stays on the page.
    const at = await page.evaluate(() => {
      const q = window.__portfolioAudit.audit.pageCorners().recto;
      return { x: ((q[0][0] + q[2][0]) / 2) * innerWidth, y: ((q[0][1] + q[2][1]) / 2) * innerHeight };
    });
    await page.mouse.move(at.x, at.y);
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(300);
    const { top, most } = await page.evaluate(() => {
      const leaf = document.querySelector(".book-page.recto .book-leaf");
      return { top: leaf.scrollTop, most: leaf.scrollHeight - leaf.clientHeight };
    });
    record.scroll = { at: key, scrolledTo: top, of: most };
    if (top < Math.min(most, 20) - 1) fail(`${key}: the wheel did not scroll a page with more text than fits`);
    judge(`${key} scrolled`, await pages(), { single: s.single });
    await shot(`08-${key}-scrolled`);
  }
  record.shapes[key] = entry;
  await closeBook();
  await page.keyboard.press("Escape");
  await settled(page);
}
await page.setViewportSize({ width: 1440, height: 900 });

record.health = await health(page);
record.errors = errors;
if (errors.length) fail(`page errors: ${errors.join(" | ")}`);
fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 1));

console.log("from the chair:", JSON.stringify(record.fromChair?.reach), record.fromChair?.title, JSON.stringify(record.fromChair?.journey));
for (const [id, e] of Object.entries(record.books)) console.log(`  ${id.padEnd(11)} from ${e.from.padEnd(14)} spine ${e.spine?.width}x${e.spine?.height} px, "${e.title}", there ${e.journey?.seconds}s back ${e.back?.seconds}s, fastest ${e.journey?.fastest} m/s, type >= ${e.type} px, away ${e.away} m, neighbour tipped ${e.neighbourTipped}`);
for (const [id, e] of Object.entries(record.journals)) console.log(`  ${id.padEnd(11)} "${e.title}", there ${e.journey?.seconds}s back ${e.back?.seconds}s, type >= ${e.type} px, stack ${JSON.stringify(e.stackAfter)}`);
console.log("pages", JSON.stringify(record.pages));
console.log("second", JSON.stringify(record.second));
console.log("scroll", JSON.stringify(record.scroll), "| chair", JSON.stringify(record.fromChair?.leftLooking), "->", JSON.stringify(record.fromChair?.afterEsc));
for (const [key, e] of Object.entries(record.shapes)) console.log(`  ${key.padEnd(10)} single ${e.single}, recto x${e.recto.scale} type >= ${e.recto.type.px}, verso x${e.verso.scale} type >= ${e.verso.type.px}, smallest target ${Math.min(e.recto.target, e.verso.target)} px, pixels off ${e.pixels.off}/${e.pixels.changed}`);
console.log(record.failures.length ? `FAILED (${record.failures.length})` : "PASS");
await browser.close();
process.exit(record.failures.length ? 1 : 0);
