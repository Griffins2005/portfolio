// Does the camera pass through anything on its way between views? Asks the room's own sweep
// (straight lines between every pair of views against every solid's bounds) and lists the hits.
//   node sweep.mjs [margin=0.06]
import { open, enterRoom } from "./lib.mjs";
const { browser, page } = await open();
await enterRoom(page);
const hits = await page.evaluate((margin) => window.__portfolioAudit.audit.sweepFocus(margin), Number(process.argv[2] || 0.06));
console.log(JSON.stringify(hits, null, 1).slice(0, 6000));
await browser.close();
