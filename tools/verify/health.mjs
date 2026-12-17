// Guard for the black-room failure: no canvas may lose its context and no painted texture may be blank.
//   node health.mjs [headed]
import { open, enterRoom, health } from "./lib.mjs";
const { browser, page, errors } = await open({ headless: process.argv[2] !== "headed" });
await enterRoom(page);
const state = await health(page);
console.log(JSON.stringify(state));
const ok = state.lost2d === 0 && state.lostWebgl === 0 && state.lostTextures === 0 && state.blankTextures.length === 0 && state.luma > 60 && errors.length === 0;
if (errors.length) console.log("page errors:", errors.slice(0, 5));
await browser.close();
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
