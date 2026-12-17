// Root-cause check: do many per-shape ctx.filter blurs on a large GPU-backed canvas take Chrome's GPU process down?
import os from "node:os"; import path from "node:path";
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(os.homedir(), "Library/Caches/ms-playwright");
const { chromium } = await import("playwright-core");
const run = async (label, opts) => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage();
  await page.goto("http://localhost:3000/robots.txt");
  const out = await page.evaluate(async (opts) => {
    let lost = 0;
    const witness = document.createElement("canvas"); witness.width = 64; witness.height = 64;
    const wg = witness.getContext("2d"); wg.fillStyle = "#fff"; wg.fillRect(0, 0, 64, 64);
    witness.addEventListener("contextlost", () => { lost += 1; });
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
    const g = c.getContext("2d", opts.cpu ? { willReadFrequently: true } : undefined);
    c.addEventListener("contextlost", () => { lost += 1; });
    const t0 = performance.now();
    g.scale(2, 2);
    g.fillStyle = "#89a"; g.fillRect(0, 0, 1024, 512);
    const paint = (target) => { for (let i = 0; i < opts.shapes; i += 1) { target.fillStyle = `rgb(${40 + (i % 20)}, 60, 40)`; target.beginPath(); target.arc((i * 37) % 1024, 250 + (i % 90), 4 + (i % 7), 0, Math.PI * 2); target.fill(); } };
    if (opts.grouped) {
      const s = document.createElement("canvas"); s.width = 2048; s.height = 1024;
      const sg = s.getContext("2d", opts.cpu ? { willReadFrequently: true } : undefined);
      sg.scale(2, 2); paint(sg);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = "blur(4px)"; g.drawImage(s, 0, 0); g.restore();
    } else { g.filter = "blur(2px)"; paint(g); g.filter = "none"; }
    const pixel = g.getImageData(700, 600, 1, 1).data[1];
    const ms = Math.round(performance.now() - t0);
    await new Promise((r) => setTimeout(r, 2500));
    return { ms, pixel, lost, lostNow: g.isContextLost() };
  }, opts).catch((e) => ({ error: String(e).slice(0, 120) }));
  console.log(label, JSON.stringify(out));
  await browser.close();
};
await run("GPU canvas, 300 blurred shapes ", { shapes: 300 });
await run("GPU canvas, 1500 blurred shapes", { shapes: 1500 });
await run("CPU canvas, 1500 blurred shapes", { shapes: 1500, cpu: true });
await run("CPU canvas, 1500 shapes, one blur", { shapes: 1500, cpu: true, grouped: true });
await run("GPU canvas, 1500 shapes, one blur", { shapes: 1500, grouped: true });
