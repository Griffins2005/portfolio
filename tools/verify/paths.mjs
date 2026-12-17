// The other ways in: a phone-sized touch screen, and a visitor who asks for reduced motion. Each must
// reach the room, open a journal and show its writing on its own pages inside the view, with no page errors.
//   node paths.mjs <out-dir>
import path from "node:path";
import { open, enterRoom, move, nav, clickPick, health, outDir } from "./lib.mjs";
const dir = outDir(process.argv[2] || "audit/work/paths");
const cases = [
  { name: "phone-touch", opts: { width: 390, height: 844, dpr: 2, touch: true } },
  { name: "reduced-motion", opts: { reducedMotion: true } },
  { name: "tablet-portrait", opts: { width: 820, height: 1180 } },
];
let failed = false;
for (const one of cases) {
  const { browser, page, errors } = await open(one.opts);
  const t0 = Date.now();
  await enterRoom(page);
  const ready = Date.now() - t0;
  // On a narrow screen the stack is outside the resting frame: go to it by the menu first, as a visitor would.
  await clickPick(page, { kind: "journal", index: 2 }).catch(async () => {
    await move(page, () => nav(page, "Work"));
    await clickPick(page, { kind: "journal", index: 2 });
  });
  await page.waitForSelector('.book-stage[data-on="1"]', { timeout: 12000 });
  await page.waitForTimeout(600);
  // What the journal says is written on its own pages; the page being read must be wholly in view.
  const pad = await page.evaluate(() => {
    const quads = window.__portfolioAudit.audit.pageCorners();
    const inside = (quad) => quad.every(([x, y]) => x >= -0.002 && y >= -0.002 && x <= 1.002 && y <= 1.002);
    return {
      onThePages: Boolean(quads),
      single: document.querySelector(".book-stage").dataset.single === "1",
      inView: Boolean(quads) && (inside(quads.recto) || inside(quads.verso)),
      bothInView: Boolean(quads) && inside(quads.recto) && inside(quads.verso),
      title: document.querySelector(".book-stage h3")?.textContent,
    };
  });
  await page.screenshot({ path: path.join(dir, `${one.name}.png`) });
  const state = await health(page);
  const ok = pad.inView && errors.length === 0 && state.lost2d === 0 && state.blankTextures.length === 0;
  if (!ok) failed = true;
  console.log(ok ? "PASS" : "FAIL", one.name, JSON.stringify({ roomReadyMs: ready, pad, errors }));
  await browser.close();
}
process.exit(failed ? 1 : 0);
