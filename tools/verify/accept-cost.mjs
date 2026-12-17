// What answering the call costs, piece by piece, on the main thread: starting the film (warm-up of
// shaders and textures if the page has not had the idle time to do it, then the film's own set-up),
// then its first frames.   WAIT_MS=8000 node accept-cost.mjs
import { open } from "./lib.mjs";
const { browser, page } = await open();
await page.waitForTimeout(Number(process.env.WAIT_MS || 1000));
const cost = await page.evaluate(() => {
  const handle = window.__portfolioAudit;
  const t = [performance.now()];
  handle.playArrival();
  t.push(performance.now());
  handle.audit.filmBegin();
  t.push(performance.now());
  for (let i = 0; i < 3; i += 1) {
    handle.audit.filmStep(1 / 60);
    handle.audit.frameStats(); // reads the picture back, so the GPU work of the frame is inside the time
    t.push(performance.now());
  }
  return t.slice(1).map((v, i) => +(v - t[i]).toFixed(1));
});
console.log(JSON.stringify({ waitedMs: Number(process.env.WAIT_MS || 1000), playArrival: cost[0], filmBegin: cost[1], frame1: cost[2], frame2: cost[3], frame3: cost[4] }));
await browser.close();
