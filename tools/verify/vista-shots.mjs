// The window view and the resting view, for comparing the painted distance before and after a change.
//   node vista-shots.mjs <out-dir> [cpu]     ("cpu" forces CPU-backed paint canvases)
import path from "node:path";
import { open, enterRoom, settled, clickPick, health, outDir } from "./lib.mjs";
const dir = outDir(process.argv[2]);
const started = Date.now();
const { browser, page, errors } = await open({ cpuCanvas: process.argv[3] === "cpu" });
await enterRoom(page);
console.log("room ready after", Date.now() - started, "ms");
await page.screenshot({ path: path.join(dir, "rest.png") });
console.log("health", JSON.stringify(await health(page)));
await clickPick(page, { kind: "shot", shot: "window" });
await settled(page);
await page.screenshot({ path: path.join(dir, "window.png") });
if (errors.length) console.log("page errors:", errors.slice(0, 5));
await browser.close();
