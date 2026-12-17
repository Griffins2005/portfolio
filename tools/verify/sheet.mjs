// Lay a folder's stills out as one contact sheet.
//   node tools/verify/sheet.mjs <dir> <prefix> [columns] [cell]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const [dir, prefix = "", columns = "4", cell = "480"] = process.argv.slice(2);
const files = fs
  .readdirSync(dir)
  .filter((name) => name.startsWith(prefix) && /\.(png|jpg)$/.test(name) && !name.startsWith("sheet"))
  .sort();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: Number(columns) * (Number(cell) + 8) + 8, height: 800 } });
const figures = files
  .map((name) => {
    const data = fs.readFileSync(path.join(dir, name)).toString("base64");
    return `<figure><img src="data:image/${name.endsWith(".jpg") ? "jpeg" : "png"};base64,${data}"><figcaption>${name}</figcaption></figure>`;
  })
  .join("");
await page.setContent(
  `<style>body{margin:8px;background:#111;color:#ddd;font:12px/1.3 -apple-system,Helvetica,sans-serif}
   div{display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:8px}figure{margin:0}img{width:${cell}px;display:block}figcaption{padding:2px 0 4px}</style><div>${figures}</div>`,
);
const file = path.join(dir, `sheet-${prefix || "all"}.png`);
await page.screenshot({ path: file, fullPage: true });
await browser.close();
console.log(file);
