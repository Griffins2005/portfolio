// Close crops of the resting view's hero objects at 2x, always from the same camera and exposure,
// for before/after comparison.   node hero-crops.mjs <out-dir>
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, nav, move, health, sample, outDir } from "./lib.mjs";
const dir = outDir(process.argv[2]);
const { browser, page, errors } = await open({ dpr: 2 });
await enterRoom(page, { bake: process.argv[3] !== "nobake" });
const record = { health: await health(page), rest: await sample(page) };
const crop = (name, x, y, width, height) => page.screenshot({ path: path.join(dir, `${name}.png`), clip: { x, y, width, height } });
await page.screenshot({ path: path.join(dir, "rest.png") });
await crop("rest-crt-keyboard", 620, 280, 820, 580);
await crop("rest-desk-left", 0, 400, 640, 500);
await crop("rest-lamp-window", 0, 40, 640, 560);
await crop("rest-shelf", 1040, 60, 400, 600);
await nav(page, "About");
await page.screenshot({ path: path.join(dir, "computer.png") });
await page.keyboard.press("Escape");
await move(page, () => page.keyboard.press("Escape"));
await nav(page, "Work");
await page.screenshot({ path: path.join(dir, "work.png") });
record.errors = errors;
fs.writeFileSync(path.join(dir, "record.json"), JSON.stringify(record, null, 2));
console.log(JSON.stringify(record.health), errors.length ? errors : "");
await browser.close();
