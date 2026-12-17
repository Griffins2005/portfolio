// Taking a volume out, reading it and putting it back, as a strip of real-time stills, with the
// inventory's own account of the stack at each step and where the writing is (on the open book's
// own pages; tools/verify/book.mjs measures that to the pixel).
//   node book-strip.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, move, nav, clickPick, sheet, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/work/books");
const { browser, page, errors } = await open();
await enterRoom(page);

const shots = [];
const record = { steps: [] };
const state = (label) =>
  page.evaluate((label) => {
    const audit = window.__portfolioAudit.audit;
    const stage = document.querySelector(".book-stage");
    const quads = audit.pageCorners();
    const reading = audit.readingStatus();
    return {
      label,
      camera: audit.cameraSample(),
      stack: audit.journalStackStatus ? audit.journalStackStatus() : null,
      open: reading.open,
      away: reading.volumes.filter((v) => v.phase !== "home").map((v) => `${v.id} ${v.phase}`),
      pad: stage && {
        written: stage.dataset.on === "1",
        onThePages: Boolean(quads),
        inView: Boolean(quads) && [...quads.verso, ...quads.recto].every(([x, y]) => x >= 0 && y >= 0 && x <= 1 && y <= 1),
        title: stage.querySelector("h3")?.textContent ?? null,
      },
    };
  }, label);

async function strip(name, action, times) {
  await action();
  const start = Date.now();
  for (const at of times) {
    const wait = start + at * 1000 - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    const file = path.join(dir, `${name}-${String(Math.round(at * 100)).padStart(3, "0")}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 86 });
    shots.push({ file, label: `${name} · ${at.toFixed(2)} s` });
  }
  record.steps.push(await state(name));
}

const TIMES = [0.1, 0.3, 0.55, 0.8, 1.1, 1.4, 1.8, 2.8];
// A journal, straight from the resting view.
await strip("journal-out", () => clickPick(page, { kind: "journal", index: 2 }), TIMES);
// Another entry chosen from the list in the open journal: the first comes back, the second goes out.
await strip("journal-swap", () => page.click(".book-others li:nth-child(4) button"), TIMES);
await strip("journal-back", () => page.click(".book-down"), TIMES);
// A book from the shelf.
await move(page, () => nav(page, "Projects"));
await strip("book-out", () => clickPick(page, { kind: "book", shelf: "projects", index: 1 }), TIMES);
await strip("book-back", () => page.click(".book-down"), TIMES);

record.health = await health(page);
record.errors = errors;
fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 1));
await sheet(browser, shots, path.join(dir, "sheet.png"), { columns: 8, cell: 300 });
for (const step of record.steps) console.log(step.label, JSON.stringify(step.pad), JSON.stringify(step.stack?.openIndex ?? step.stack)?.slice(0, 160));
console.log("health", JSON.stringify(record.health), "errors", errors.length);
await browser.close();
