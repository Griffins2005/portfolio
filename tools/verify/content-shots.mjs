// Pictures of the content surfaces: a project book's pages, a journal, the terminal archive, the
// Community channel and a globe story. For looking at, not for pass/fail (content.mjs does that).
//   node content-shots.mjs <out-dir>
import path from "node:path";
import { open, enterRoom, move, nav, clickPick, settled, outDir } from "./lib.mjs";
const dir = outDir(process.argv[2] || "audit/content/shots");
const { browser, page, errors } = await open({ width: 1440, height: 900 });
await enterRoom(page);
const shot = (name) => page.screenshot({ path: path.join(dir, `${name}.png`) });
const typed = () => page.waitForFunction(() => !document.querySelector(".term input").disabled, null, { timeout: 15000 });

await nav(page, "Projects");
await move(page, () => clickPick(page, { kind: "book", shelf: "projects", index: 0 }));
await page.waitForSelector('.book-stage[data-on="1"]');
await page.waitForTimeout(900);
await shot("book-orca-1");
await page.click('.book-contents button[aria-label^="Page 3"]');
await page.waitForTimeout(300);
await shot("book-orca-3");
await page.click('.book-contents button[aria-label^="Page 4"]');
await page.waitForTimeout(300);
await shot("book-orca-4");
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await settled(page);

// The fourth book: a short name on the spine, the rest of it inside the book.
await nav(page, "Projects");
await shot("shelf-projects");
await move(page, () => clickPick(page, { kind: "book", shelf: "projects", index: 3 }));
await page.waitForSelector('.book-stage[data-on="1"]');
await page.waitForTimeout(900);
await shot("book-eidolon-1");
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await settled(page);

await nav(page, "Research");
await move(page, () => clickPick(page, { kind: "book", shelf: "research", index: 1 }));
await page.waitForSelector('.book-stage[data-on="1"]');
await page.waitForTimeout(1200);
await shot("book-smart-1");
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await settled(page);

await move(page, () => clickPick(page, { kind: "journal", index: 0 }));
await page.waitForSelector('.book-stage[data-on="1"]');
await page.waitForTimeout(900);
await shot("journal-ltsct-1");
await page.keyboard.press("Escape");
await settled(page);

await nav(page, "About");
await shot("crt-start");
await page.click('.term-keys button:text-is("skills")');
await typed();
await shot("crt-skills");
await page.click('.term-keys button:text-is("work")');
await typed();
await shot("crt-work");
await page.fill(".term input", "projects --all");
await page.press(".term input", "Enter");
await page.waitForTimeout(100);
await typed();
await shot("crt-projects-all");
await page.fill(".term input", "open mandategraph");
await page.press(".term input", "Enter");
await page.waitForTimeout(100);
await typed();
await shot("crt-mandategraph");
await page.click('.term-keys button:text-is("activity")');
await page.waitForTimeout(2500);
await typed();
await shot("crt-activity");
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await settled(page);

await move(page, () => clickPick(page, { kind: "shot", shot: "tv" }));
await shot("tv-home");
await page.click('.tv-channels button:text-is("Community")');
await page.waitForTimeout(1500);
await shot("tv-community-1");
await page.click('.tv-controls button[aria-label="Next episode"]');
await page.click('.tv-controls button[aria-label="Next episode"]');
await page.waitForTimeout(1500);
await shot("tv-community-3");
await page.keyboard.press("Escape");
await settled(page);

// The globe turns, so go to Kenya the way the SMART book sends a reader there.
await nav(page, "Research");
await move(page, () => clickPick(page, { kind: "book", shelf: "research", index: 1 }));
await page.waitForSelector('.book-stage[data-on="1"]');
await move(page, () => page.click('.book-related button:text-is("Kenya · globe")'));
await page.waitForSelector(".slip-globe h2");
await page.waitForTimeout(600);
await shot("globe-kenya");
await page.click('.slip-chapters:not(.slip-places) button:text-is("Laikipia and Nairobi")');
await page.waitForTimeout(300);
await shot("globe-kenya-3");
console.log(JSON.stringify({ errors }));
await browser.close();
