// Write the scene the room is showing to tools/bake/.cache/room-scene.json, ready for bake-room.py.
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, ROOT } from "./lib.mjs";
const { browser, page, errors } = await open();
await enterRoom(page, { bake: false });
const scene = await page.evaluate(() => window.__portfolioAudit.audit.exportBakeScene());
const status = await page.evaluate(() => window.__portfolioAudit.audit.bakeStatus());
const file = path.join(ROOT, "tools/bake/.cache/room-scene.json");
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, scene);
console.log(JSON.stringify({ bytes: scene.length, meshes: status.meshes, occluders: status.occluders, charts: status.charts, texelsPerMeter: status.texelsPerMeter, errors }));
await browser.close();
