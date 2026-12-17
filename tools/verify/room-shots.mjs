// Stills of every room view, reached the way a visitor reaches them (nav buttons and pointer picks),
// with the camera transform for each.   node room-shots.mjs <out-dir> [dpr]
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, nav, settled, move, clickPick, findPick, sample, health, outDir } from "./lib.mjs";

const dir = outDir(process.argv[2] || "audit/baseline/room");
const dpr = Number(process.argv[3] || 1);
const { browser, page, errors } = await open({ dpr });
const record = {};

async function shot(name) {
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  record[name] = await sample(page);
  console.log(name, JSON.stringify(record[name].camera.position.map((v) => +v.toFixed(3))), record[name].camera.fov.toFixed(1));
}

async function rest() {
  await page.keyboard.press("Escape");
  await move(page, () => page.keyboard.press("Escape"));
}

await enterRoom(page);
record.health = await health(page);
console.log("health", JSON.stringify(record.health));
await shot("01-rest");

await nav(page, "About");
await shot("02-computer");
await rest();

await nav(page, "Work");
await shot("03-work");
record.journalPick = await findPick(page, { kind: "journal", index: 2 });
await clickPick(page, { kind: "journal", index: 2 });
await page.waitForTimeout(2200);
await shot("04-work-journal-2-open");
record.journalStack = await page.evaluate(() => window.__portfolioAudit.audit.journalStackStatus());
await rest();

// A journal picked straight from the resting view, which is what the room invites.
await clickPick(page, { kind: "journal", index: 1 });
await page.waitForTimeout(2200);
await shot("05-rest-journal-1-open");
await rest();

for (const [label, name] of [
  ["Projects", "06-shelf-projects"],
  ["Research", "07-shelf-research"],
  ["Reading", "08-shelf-reading"],
]) {
  await nav(page, label);
  await shot(name);
  await rest();
}
await nav(page, "Projects");
await move(page, () => clickPick(page, { kind: "book", shelf: "projects", index: 2 }));
await page.waitForTimeout(2600);
await shot("09-shelf-book-open");
await rest();

record.tvReach = (await move(page, () => clickPick(page, { kind: "shot", shot: "tv" }))).result;
await shot("10-tv");
await rest();

await move(page, () => clickPick(page, { kind: "shot", shot: "globe" }));
await shot("11-globe");
await rest();

await nav(page, "Contact");
await shot("12-phone");
await rest();

await move(page, () => clickPick(page, { kind: "shot", shot: "window" }));
await shot("13-window");
await rest();

record.errors = errors;
fs.writeFileSync(path.join(dir, "cameras.json"), JSON.stringify(record, null, 2));
if (errors.length) console.log("page errors:", errors);
await browser.close();
