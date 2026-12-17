// Stills of the arrival at fixed points along it, for looking at the shot rather than timing it.
//   node tools/verify/film-scrub.mjs <out-dir>
import path from "node:path";
import { open, outDir, sheet } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/refine/film-scrub");
const at = [0, 0.08, 0.2, 0.36, 0.5, 0.55, 0.62, 0.78, 0.88, 0.94, 1];
const { browser, page, errors } = await open();
await page.click(".accept");
await page.waitForSelector('.room[data-phase="arrival"]');
await page.evaluate(() => window.__portfolioAudit.audit.filmBegin());
const shots = [];
for (const progress of at) {
  const info = await page.evaluate(async (p) => {
    const audit = window.__portfolioAudit.audit;
    const result = audit.scrubFlight(p);
    const camera = audit.cameraSample();
    return {
      progress: +result.frame.progress.toFixed(3),
      caption: result.frame.caption,
      clear: result.frame.clearAir,
      stage: result.diagnostics.stage,
      maps: result.diagnostics.mapsPending,
      camera: camera.position.map((v) => +v.toFixed(2)),
      fov: +camera.fov.toFixed(1),
    };
  }, progress);
  const file = path.join(dir, `p${String(Math.round(progress * 100)).padStart(2, "0")}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 82 });
  shots.push({ file, label: `${info.progress} s${info.stage} fov${info.fov} maps${info.maps} ${info.caption || ""}` });
  console.log(JSON.stringify(info));
}
await sheet(browser, shots, path.join(dir, "sheet.png"), { columns: 4, cell: 420 });
console.log("errors", errors);
await browser.close();
