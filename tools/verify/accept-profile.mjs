// CPU profile of the two seconds around answering the call: where the main thread's time goes.
//   WAIT_MS=1000 [HEADED=1] node accept-profile.mjs
import { open } from "./lib.mjs";
const { browser, page } = await open({ headless: !process.env.HEADED });
await page.waitForTimeout(Number(process.env.WAIT_MS || 1000));
const cdp = await page.context().newCDPSession(page);
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
await cdp.send("Profiler.start");
const clickCost = await page.evaluate(() => {
  const t = performance.now();
  document.querySelector(".accept").click();
  return +(performance.now() - t).toFixed(1);
});
await page.waitForTimeout(2000);
const { profile } = await cdp.send("Profiler.stop");
const self = new Map();
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const dts = profile.timeDeltas;
profile.samples.forEach((id, i) => {
  const n = byId.get(id);
  const f = n.callFrame;
  const key = `${f.functionName || "(anonymous)"} ${f.url.split("/").pop().slice(0, 28)}:${f.lineNumber}:${f.columnNumber}`;
  self.set(key, (self.get(key) || 0) + dts[i] / 1000);
});
const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
console.log("synchronous cost of the click:", clickCost, "ms");
for (const [key, ms] of top) console.log(ms.toFixed(0).padStart(6), "ms ", key);
await browser.close();
