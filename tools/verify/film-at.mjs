// Stills of chosen frames of the arrival film (stepped at exactly 1/60 s), at full size, with the film
// state of each: for looking closely at one passage.
//   node film-at.mjs <out-dir> <frame> [frame…]
import fs from "node:fs";
import path from "node:path";
import { open, sheet, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/work/film-at");
const wanted = process.argv.slice(3).map(Number).sort((a, b) => a - b);
const { browser, page } = await open();
await page.click(".accept");
await page.waitForSelector('.room[data-phase="arrival"]');
await page.evaluate(() => window.__portfolioAudit.audit.filmBegin());

let frame = 0;
const shots = [];
for (const target of wanted) {
  const row = await page.evaluate(
    ({ count }) => {
      const audit = window.__portfolioAudit.audit;
      let state = null;
      for (let i = 0; i < count; i += 1) {
        state = audit.filmStep(1 / 60);
        if (state.done) break;
      }
      const camera = audit.cameraSample();
      return { approach: +state.approach.toFixed(4), u: +state.progress.toFixed(5), wake: state.wake, done: state.done, luma: audit.frameStats().luma, p: camera.position, fov: camera.fov };
    },
    { count: target + 1 - frame },
  );
  frame = target + 1;
  const file = path.join(dir, `f${String(target).padStart(5, "0")}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  shots.push({ file, label: `f${target} · approach ${row.approach} · wake ${row.wake === undefined ? "?" : (+row.wake).toFixed(2)} · luma ${row.luma}` });
  console.log(target, JSON.stringify(row));
  if (row.done) break;
}
fs.writeFileSync(path.join(dir, "frames.json"), JSON.stringify(shots, null, 1));
await sheet(browser, shots, path.join(dir, "sheet.png"), { columns: 3, cell: 640 });
await browser.close();
