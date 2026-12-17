// Stills of the bookcase and of a book being read, for looking at while the work is in hand.
//   node tools/verify/look-shelf.mjs [out] [--nobake]
import path from "node:path";
import { open, enterRoom, settled, move, nav, lookAround, findPick, outDir, frames } from "./lib.mjs";

const args = process.argv.slice(2);
const bake = !args.includes("--nobake");
const out = outDir(args.find((a) => !a.startsWith("--")) || "audit/refine/shelf/look");
const size = (process.env.SIZE || "1440x900").split("x").map(Number);
const { browser, page, errors } = await open({ width: size[0], height: size[1] });
const shot = (name) => page.screenshot({ path: path.join(out, `${name}.png`) });
const status = () => page.evaluate(() => window.__portfolioAudit.audit.readingStatus());

await enterRoom(page, { bake });
await shot("01-rest");
await lookAround(page, -260);
await page.waitForTimeout(300);
await shot("02-rest-turned-right");
await page.keyboard.press("ArrowUp");
await page.keyboard.press("ArrowUp");
await page.waitForTimeout(600);
await shot("03-rest-turned-right-up");

const spot = await findPick(page, { kind: "shot", shot: "shelf" });
console.log("case reachable from the turned rest view:", spot);
if (spot) {
  await move(page, () => page.mouse.click(spot.x, spot.y));
  await shot("04-case");
}
for (const [label, name] of [
  ["Projects", "05-row-projects"],
  ["Research", "06-row-research"],
  ["Reading", "07-row-reading"],
]) {
  await nav(page, label);
  await shot(name);
}

// A book straight from the Projects row.
await nav(page, "Projects");
const book = await findPick(page, { kind: "book", shelf: "projects", index: 1 });
console.log("projects:1 at", book);
if (book) {
  await page.mouse.click(book.x, book.y);
  for (let i = 0; i < 14; i += 1) {
    await page.waitForTimeout(170);
    await shot(`08-take-${String(i).padStart(2, "0")}`);
  }
  await settled(page, 900);
  await shot("09-reading");
  console.log(JSON.stringify((await status()).volumes.filter((v) => v.phase !== "home")));
  console.log("pages", JSON.stringify(await page.evaluate(() => window.__portfolioAudit.audit.pageCorners())));
  await page.keyboard.press("ArrowRight");
  await frames(page, 4);
  await shot("10-reading-page-2");
  await page.keyboard.press("Escape");
  for (let i = 0; i < 12; i += 1) {
    await page.waitForTimeout(170);
    await shot(`11-return-${String(i).padStart(2, "0")}`);
  }
  await settled(page, 600);
  await shot("12-returned");
}
await page.keyboard.press("Escape");
await settled(page, 300);
const journal = await findPick(page, { kind: "journal", index: 0 });
console.log("journal 0 at", journal);
if (journal) {
  await page.mouse.click(journal.x, journal.y);
  await page.waitForTimeout(600);
  await settled(page, 1600);
  await shot("13-journal");
}
console.log("errors", errors);
await browser.close();
