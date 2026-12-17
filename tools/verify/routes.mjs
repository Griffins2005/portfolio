// The camera's path between every pair of views: which bend, and whether any is left blocked.
//   node tools/verify/routes.mjs [--nobake]
import { open, enterRoom } from "./lib.mjs";
const { browser, page } = await open();
await enterRoom(page, { bake: !process.argv.includes("--nobake") });
const report = await page.evaluate(() => window.__portfolioAudit.audit.sweepFocus());
console.log(JSON.stringify({ ...report, bent: `${report.bent.length} of ${report.pairs}` }, null, 1));
console.log("bent:", report.bent.join(" | "));
await browser.close();
process.exit(report.blocked.length ? 1 : 0);
