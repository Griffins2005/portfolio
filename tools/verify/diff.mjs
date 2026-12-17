// Pixel difference between two same-size PNGs.   node diff.mjs a.png b.png [out.png] [threshold]
import fs from "node:fs";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
const [a, b, out, threshold = "0.1"] = process.argv.slice(2);
const A = PNG.sync.read(fs.readFileSync(a));
const B = PNG.sync.read(fs.readFileSync(b));
if (A.width !== B.width || A.height !== B.height) throw new Error(`sizes differ: ${A.width}x${A.height} vs ${B.width}x${B.height}`);
const D = new PNG({ width: A.width, height: A.height });
const changed = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: Number(threshold) });
let sum = 0;
let peak = 0;
for (let i = 0; i < A.data.length; i += 4) {
  const d = (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2])) / 3;
  sum += d;
  if (d > peak) peak = d;
}
if (out) fs.writeFileSync(out, PNG.sync.write(D));
console.log(JSON.stringify({ changedPixels: changed, share: +((changed / (A.width * A.height)) * 100).toFixed(3), meanAbs: +(sum / (A.data.length / 4)).toFixed(3), peak: +peak.toFixed(1) }));
