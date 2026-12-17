// Can every record in the content registry be reached? Twice over: in the room, on the object that
// is meant to hold it, and outside the room, on a plain page with its own address.
//
// For each record the full text is looked for, not just a title: every page of a book is turned,
// every chapter of a place is opened, every photograph must have loaded.
//
//   node content.mjs [out-dir]        (dev or production server on SITE_URL, default localhost:3000)
//
// Writes <out-dir>/reachability.json, which tools/content-coverage.mjs reads for the report.
import fs from "node:fs";
import path from "node:path";
import { open, enterRoom, move, nav, clickPick, findPick, settled, outDir, ROOT, URL as SITE } from "./lib.mjs";

const { records, order, get, identity } = await import(path.join(ROOT, "lib/registry.ts"));
const dir = outDir(process.argv[2] || "audit/content");
const base = SITE.replace(/\/$/, "");

const squash = (text) => text.replace(/\s+/g, " ").trim();
const began = Date.now();
/** Progress goes to stderr, so a run that stalls says where. */
const step = (text) => process.stderr.write(`[${((Date.now() - began) / 1000).toFixed(1)}s] ${text}\n`);
/** What a visitor must be able to read for this record to count as shown. */
const texts = (item) => {
  if (item.pages) return item.pages.flatMap((page) => [page.heading, ...page.paragraphs]);
  if (item.geo) return item.geo.chapters.flatMap((part) => [part.title, ...part.paragraphs]);
  return item.body ?? [item.summary];
};
/** The part of a full title that a spine has no room for; the open book must show it under the title. */
const beyondSpine = (item) => {
  if (!item.fullTitle || item.fullTitle === item.title) return null;
  const rest = item.fullTitle.startsWith(item.title) ? item.fullTitle.slice(item.title.length).trim() : "";
  return rest.startsWith("(") ? rest : item.fullTitle;
};
const missingFrom = (haystack, needles) => {
  const hay = squash(haystack);
  return needles.filter((needle) => !hay.includes(squash(needle)));
};

const result = Object.fromEntries(records.map((item) => [item.id, { room: [], page: null }]));
const note = (id, via, missing, extra = {}) => result[id].room.push({ via, ok: missing.length === 0, missing, ...extra });

step("opening the room");
const { browser, page, errors } = await open({ width: 1440, height: 900 });
// A stall guard: remember the last thing asked of the page, and if nothing answers for a minute say what it was.
const pending = { what: "", at: Date.now() };
const watch = (owner, label, names) => {
  for (const name of names) {
    const original = owner[name].bind(owner);
    owner[name] = (...args) => {
      pending.what = `${label}.${name}(${String(args[0]).replace(/\s+/g, " ").slice(0, 140)})`;
      pending.at = Date.now();
      return original(...args);
    };
  }
};
watch(page, "page", ["evaluate", "click", "fill", "press", "waitForFunction", "waitForSelector", "waitForTimeout", "getAttribute", "$", "$$eval"]);
watch(page.mouse, "mouse", ["click", "move", "down", "up"]);
watch(page.keyboard, "keyboard", ["press"]);
setInterval(async () => {
  if (Date.now() - pending.at < 60000) return;
  step(`STALLED for a minute in ${pending.what}`);
  await Promise.race([page.screenshot({ path: path.join(dir, "stall.png") }), new Promise((done) => setTimeout(done, 5000))]).catch(() => {});
  process.exit(2);
}, 5000).unref();
await enterRoom(page);
step("in the room");
const rest = async () => {
  for (let i = 0; i < 3; i += 1) {
    const focus = await page.getAttribute(".room", "data-focus");
    if (focus === "rest" && !(await page.$(".book-stage"))) break;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
  }
  await settled(page);
};
// What is written in the open book: both of its pages, once it lies open and they are drawn.
const padText = () => page.evaluate(() => document.querySelector('.book-stage[data-on="1"]')?.innerText ?? "");
const padTitle = (title) => page.waitForFunction((want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, title, { timeout: 12000 });

/** Read whatever book is open on the desk: every page turned, every link and cross-reference listed. */
async function readPad(item, via) {
  const missing = [];
  const more = item.role ? null : beyondSpine(item);
  if (more) {
    const shown = await page.evaluate(() => document.querySelector(".book-stage .book-detail")?.textContent ?? "");
    if (squash(shown) !== squash(more)) missing.push(`full title: the book shows "${shown}" under the spine title, not "${more}"`);
  }
  if (item.pages) {
    for (let index = 0; index < item.pages.length; index += 1) {
      await page.click(`.book-contents button[aria-label^="Page ${index + 1}:"]`);
      await page.waitForTimeout(80);
      const want = [item.pages[index].heading, ...item.pages[index].paragraphs];
      missing.push(...missingFrom(await padText(), want));
      const photos = item.pages[index].photos ?? [];
      if (photos.length) {
        await page.waitForFunction(() => [...document.querySelectorAll(".book-photos img")].every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 15000 }).catch(() => {});
        const loaded = await page.evaluate(() => [...document.querySelectorAll(".book-photos img")].filter((img) => img.complete && img.naturalWidth > 0).length);
        if (loaded !== photos.length) missing.push(`photographs: ${loaded} of ${photos.length} loaded`);
      }
    }
  } else if (item.id === "field-notes") {
    // A contents page: each dispatch has its title, its summary and the way to its own page.
    const shown = await padText();
    const ways = await page.evaluate(() => [...document.querySelectorAll(".book-stage .book-links a")].map((a) => a.getAttribute("href")));
    for (const id of item.relatedIds ?? []) {
      const dispatch = get(id);
      const lacks = missingFrom(shown, [dispatch.title, dispatch.summary]);
      if (!ways.includes(dispatch.route)) lacks.push(`link to ${dispatch.route}`);
      note(id, `${via} (contents: title, summary and link to the dispatch)`, lacks);
      missing.push(...lacks);
    }
  } else {
    missing.push(...missingFrom(await padText(), texts(item)));
  }
  const hrefs = await page.evaluate(() => [...document.querySelectorAll(".book-stage .book-links a")].map((a) => a.getAttribute("href")));
  for (const link of item.links ?? []) if (!hrefs.includes(link.href)) missing.push(`link: ${link.label}`);
  const related = await page.evaluate(() => document.querySelectorAll(".book-stage .book-related button").length);
  note(item.id, via, missing, { pages: item.pages?.length ?? 0, links: hrefs.length, crossLinks: related });
}

// ── The shelves: five project books, two research books, three reading volumes.
for (const [shelf, label, ids] of [
  ["projects", "Projects", order.library],
  ["research", "Research", order.researchShelf],
  ["reading", "Reading", order.readingShelf],
]) {
  for (let index = 0; index < ids.length; index += 1) {
    const item = get(ids[index]);
    step(`${label} book ${index + 1}: ${item.id}`);
    await rest();
    await nav(page, label);
    await move(page, () => clickPick(page, { kind: "book", shelf, index }));
    await padTitle(item.title);
    await readPad(item, `${label} shelf, book ${index + 1}`);
  }
}

// ── The five journals on the desk.
for (let index = 0; index < order.journals.length; index += 1) {
  const item = get(order.journals[index]);
  step(`journal ${index + 1}: ${item.id}`);
  await rest();
  await move(page, () => clickPick(page, { kind: "journal", index }));
  await padTitle(item.role?.spine ?? item.title);
  await readPad(item, `desk journal ${index + 1}`);
}

// ── The terminal: every record filed there, opened by name; then each key under the screen.
await rest();
await nav(page, "About");
const typed = () => page.waitForFunction(() => !document.querySelector(".term input").disabled, null, { timeout: 20000 });
const answer = () => page.evaluate(() => [...document.querySelectorAll(".term .chat-him")].pop()?.innerText ?? "");
const ask = async (text) => {
  await typed();
  await page.fill(".term input", text);
  await page.press(".term input", "Enter");
  await page.waitForTimeout(60);
  await typed();
  return answer();
};
for (const item of records.filter((entry) => entry.placements.includes("crt"))) {
  step(`terminal: open ${item.id}`);
  const out = await ask(`open ${item.id}`);
  const want = [...texts(item), ...(item.fullTitle ? [item.fullTitle] : []), ...(item.skills?.evidence.map((proof) => proof.tech) ?? []), ...(item.courses ?? []), ...(item.links ?? []).map((link) => link.label)];
  note(item.id, `terminal: open ${item.id}`, missingFrom(out, want));
}
// The whole project list: the five on the shelf, the ones with no book, the archive; each under its own heading,
// each by its full name, and nothing recent filed as "earlier work".
step("terminal: projects --all");
const listed = await ask("projects --all");
// A long answer must be on screen from its first line, not left below the fold under an old one.
const listTop = await page.evaluate(() => {
  const log = document.querySelector(".term-log");
  const asked = [...log.querySelectorAll(".chat-you")].pop();
  const answer = [...log.querySelectorAll(".chat-him")].pop();
  return { question: Math.round(asked.getBoundingClientRect().top - log.getBoundingClientRect().top), answerOnScreen: answer.getBoundingClientRect().top < log.getBoundingClientRect().bottom - 40 };
});
const projectList = {
  questionOffset: listTop.question,
  startsOnScreen: listTop.answerOnScreen && Math.abs(listTop.question) < 24,
  missing: missingFrom(listed, order.work.flatMap((id) => [get(id).fullTitle ?? get(id).title, get(id).summary])),
  headings: missingFrom(listed, ["On the shelf", "Also built", "Archive"]),
  misfiled: (() => {
    const flat = squash(listed);
    const cut = flat.indexOf("Archive —");
    return order.work.filter((id) => {
      const at = flat.indexOf(squash(get(id).fullTitle ?? get(id).title));
      return at >= 0 && cut >= 0 && Boolean(get(id).project.archived) !== at > cut;
    });
  })(),
  byName: [],
};
// A visitor types names, not ids.
for (const [typedName, id] of [["Town Simulator", "town-simulator"], ["Eidolon Society Lab", "town-simulator"], ["GO / NO-GO", "go-no-go"], ["MandateGraph", "mandategraph"], ["Counterpoint", "counterpoint"]]) {
  const out = await ask(`open ${typedName}`);
  if (!squash(out).includes(squash(get(id).fullTitle ?? get(id).title)) || !squash(out).includes(squash(get(id).summary))) projectList.byName.push(typedName);
}
const keys = {};
for (const label of await page.$$eval(".term-keys button", (buttons) => buttons.map((button) => button.textContent))) {
  step(`terminal key: ${label}`);
  await typed();
  await page.click(`.term-keys button:text-is("${label}")`);
  await page.waitForTimeout(60);
  if (label === "activity") await page.waitForFunction(() => ![...document.querySelectorAll(".term .chat-him")].pop()?.innerText.includes("Reading the feed"), null, { timeout: 20000 }).catch(() => {});
  await typed();
  const out = await answer();
  keys[label] = { chars: out.length, firstLine: squash(out).slice(0, 70) };
}
// The live feed must name nothing that is not public.
step("live feed");
const feed = await page.evaluate(async () => {
  const res = await fetch("/api/live-desk", { cache: "no-store" });
  const data = await res.json();
  return { status: res.status, error: data.error ?? null, items: (data.items ?? []).map((item) => ({ visibility: item.visibility, repo: item.repo, hasLink: Boolean(item.link || item.repoUrl), hasBody: Boolean(item.body) })) };
});
const hidden = feed.items.filter((item) => item.visibility !== "public");
const activityOut = keys.activity ? await ask("activity").then(async (first) => {
  await page.waitForFunction(() => ![...document.querySelectorAll(".term .chat-him")].pop()?.innerText.includes("Reading the feed"), null, { timeout: 20000 }).catch(() => {});
  await typed();
  return answer();
}) : "";
// The feed at this moment may hold nothing private, so the redaction is also given events made up for
// the purpose: private work, someone else's private work, someone else's public work. Nothing that
// identifies them may come out the other side.
const { parseGitHubEvents } = await import(path.join(ROOT, "lib/github.ts"));
const secrets = ["secret-repo", "hidden-branch", "confidential message", "other-person", "their-private", "Sensitive PR title", "their-public", "Quiet issue title", "deadbeef"];
const made = [
  { id: "1", type: "PushEvent", created_at: "2026-12-01T00:00:00Z", public: false, repo: { name: "Griffins2005/secret-repo", url: "" }, payload: { ref: "refs/heads/hidden-branch", head: "deadbeef", commits: [{ sha: "deadbeef", message: "confidential message" }] } },
  { id: "2", type: "CreateEvent", created_at: "2026-12-01T00:00:00Z", public: true, repo: { name: "Griffins2005/secret-repo", url: "" }, payload: { ref_type: "branch", ref: "hidden-branch" } },
  { id: "3", type: "PullRequestEvent", created_at: "2026-12-01T00:00:00Z", public: false, repo: { name: "other-person/their-private", url: "" }, payload: { action: "opened", pull_request: { title: "Sensitive PR title", html_url: "https://github.com/other-person/their-private/pull/1", number: 1 } } },
  { id: "4", type: "IssuesEvent", created_at: "2026-12-01T00:00:00Z", public: true, repo: { name: "other-person/their-public", url: "" }, payload: { action: "opened", issue: { title: "Quiet issue title", html_url: "https://github.com/other-person/their-public/issues/2", number: 2 } } },
];
// Event 2 is marked public by the events API but the repository list says private: the list wins.
const redacted = parseGitHubEvents(made, { privateRepos: new Set(["Griffins2005/secret-repo"]), username: "Griffins2005" });
const leaked = secrets.filter((secret) => JSON.stringify(redacted).includes(secret));
const privacy = {
  redactionCases: made.length,
  redactionLeaks: leaked,
  redactedAs: redacted.map((item) => item.title),
  feedStatus: feed.status,
  feedError: feed.error,
  items: feed.items.length,
  nonPublic: hidden.length,
  // A redacted item carries a label in place of a repository name, and no link or message.
  redactedCarryDetail: hidden.filter((item) => item.repo.includes("/") || item.hasLink || item.hasBody).length,
  terminalShowsSlashName: /\w+\/\w+/.test(activityOut.split("GitHub")[1] ?? ""),
};
note("github-activity", "terminal: activity", feed.status === 200 || feed.error ? [] : ["no answer from the feed"], { privacy });

// ── The television, Community channel.
await rest();
await move(page, () => clickPick(page, { kind: "shot", shot: "tv" }));
await page.click('.tv-channels button:text-is("Community")');
for (let index = 0; index < order.community.length; index += 1) {
  const item = get(order.community[index]);
  step(`television episode ${index + 1}: ${item.id}`);
  await page.waitForFunction((want) => document.querySelector(".tv-show h2")?.textContent === want, item.title, { timeout: 5000 });
  const shown = await page.evaluate(() => document.querySelector(".tv-show").innerText);
  const missing = missingFrom(shown, [item.title, item.summary, item.dates, item.place]);
  for (let photo = 0; photo < item.photos.length; photo += 1) {
    const loaded = await page
      .waitForFunction(() => { const img = document.querySelector(".tv-photo img"); return img && img.complete && img.naturalWidth > 0; }, null, { timeout: 20000 })
      .then(() => true)
      .catch(() => false);
    const src = await page.evaluate(() => decodeURIComponent(document.querySelector(".tv-photo img")?.currentSrc ?? ""));
    if (!loaded || !src.includes(item.photos[photo].src)) missing.push(`photograph ${photo + 1}: ${item.photos[photo].src}`);
    await page.click('.tv-controls button:has-text("Photo")');
    await page.waitForTimeout(120);
  }
  const hrefs = await page.evaluate(() => [...document.querySelectorAll(".tv-controls a")].map((a) => a.getAttribute("href")));
  for (const link of item.links ?? []) if (!hrefs.includes(link.href)) missing.push(`link: ${link.label}`);
  note(item.id, `television, Community, episode ${index + 1}`, missing, { photos: item.photos.length });
  await page.click('.tv-controls button[aria-label="Next episode"]');
}
// StreamSwap is also named on the Playlists channel, with the way to its book.
await page.click('.tv-channels button:text-is("Playlists")');
note("streamswap", "television, Playlists", (await page.$('.tv-controls button:has-text("StreamSwap")')) ? [] : ["no way to the StreamSwap book"]);

// ── The globe: each pin, each chapter.
await rest();
await move(page, () => clickPick(page, { kind: "shot", shot: "globe" }));
// The globe turns once in about 22 seconds and a pin is a few pixels wide, so a search of the picture
// finds where a pin was, not where it is. Do what a person does: hold the globe still with the pointer,
// turn it by hand if the pin is round the back, find the pin, let go and click it.
const ball = await page.evaluate(() => {
  const audit = window.__portfolioAudit.audit;
  const bounds = document.querySelector(".room-stage canvas").getBoundingClientRect();
  const box = { x0: 1, x1: -1, y0: 1, y1: -1 };
  for (let y = -0.98; y <= 0.98; y += 0.04) {
    for (let x = -0.98; x <= 0.98; x += 0.04) {
      const pick = audit.pickAt(x, y);
      if (pick?.kind !== "shot" || pick.shot !== "globe") continue;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    }
  }
  const px = (x, y) => ({ x: bounds.left + ((x + 1) / 2) * bounds.width, y: bounds.top + ((1 - y) / 2) * bounds.height });
  return { ...box, hold: px((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2) };
});
/** With the globe held still: where this place's pin is in the picture, or null if it is round the back. */
const pinNow = (id) =>
  page.evaluate(
    ({ id, box }) => {
      const audit = window.__portfolioAudit.audit;
      const bounds = document.querySelector(".room-stage canvas").getBoundingClientRect();
      let sx = 0;
      let sy = 0;
      let n = 0;
      // A pin is about 0.06 wide and 0.09 tall in these units: this grid cannot step over one.
      for (let y = box.y0 - 0.04; y <= box.y1 + 0.04; y += 0.03) {
        for (let x = box.x0 - 0.04; x <= box.x1 + 0.04; x += 0.02) {
          const pick = audit.pickAt(x, y);
          if (pick?.kind !== "place" || pick.id !== id) continue;
          sx += x;
          sy += y;
          n += 1;
        }
      }
      if (!n) return null;
      return { x: bounds.left + ((sx / n + 1) / 2) * bounds.width, y: bounds.top + ((1 - sy / n) / 2) * bounds.height, cells: n };
    },
    { id, box: ball },
  );
for (const id of order.places) {
  const item = get(id);
  step(`globe: ${id}`);
  const missing = [];
  let opened = false;
  let seen = 0;
  for (let turn = 0; turn < 8 && !opened; turn += 1) {
    // Press on the globe and move a little: that holds it. Each later try turns it about a radian further.
    await page.mouse.move(ball.hold.x, ball.hold.y);
    await page.mouse.down();
    await page.mouse.move(ball.hold.x + 6, ball.hold.y, { steps: 2 });
    if (turn > 0) await page.mouse.move(ball.hold.x + 6 + 120, ball.hold.y, { steps: 6 });
    const spot = await pinNow(id);
    await page.mouse.up();
    if (!spot) continue;
    seen += 1;
    await page.mouse.click(spot.x, spot.y);
    opened = await page
      .waitForFunction((want) => document.querySelector(".slip-globe h2")?.textContent === want, item.title, { timeout: 2500 })
      .then(() => true)
      .catch(() => false);
    // A click that lands beside the pin is a click on the globe: come back to it if that put it down.
    if (!opened && (await page.getAttribute(".room", "data-focus")) !== "globe") await move(page, () => clickPick(page, { kind: "shot", shot: "globe" }));
  }
  if (!opened) missing.push(seen ? "pin clicked, story did not open" : "pin never came into view");
  else {
    for (const part of item.geo.chapters) {
      if (item.geo.chapters.length > 1) await page.click(`.slip-chapters:not(.slip-places) button:text-is("${part.title}")`);
      await page.waitForTimeout(80);
      const shown = await page.evaluate(() => document.querySelector(".slip-globe").innerText);
      missing.push(...missingFrom(shown, part.paragraphs));
      const ways = await page.evaluate(() => document.querySelectorAll(".slip-globe .slip-go").length);
      if (ways !== (part.relatedIds ?? []).length) missing.push(`chapter ${part.title}: ${ways} of ${(part.relatedIds ?? []).length} cross-links`);
    }
  }
  note(id, "globe pin", missing, { chapters: item.geo.chapters.length, pinClicks: seen });
  // With one story open, the others are a line of names on the same slip: no pin to chase.
  if (opened) {
    for (const other of order.places.filter((entry) => entry !== id)) {
      const there = get(other);
      const went = await page.click(`.slip-places button:text-is("${there.title}")`, { timeout: 3000 }).then(() => true).catch(() => false);
      const shown = went && (await page.waitForFunction((want) => document.querySelector(".slip-globe h2")?.textContent === want, there.title, { timeout: 3000 }).then(() => true).catch(() => false));
      if (!shown) missing.push(`no way from ${item.title} to ${there.title} on the slip`);
    }
    if (missing.length) result[id].room[result[id].room.length - 1] = { via: "globe pin", ok: false, missing, chapters: item.geo.chapters.length, pinClicks: seen };
    await page.click(".slip-close");
    await page.waitForTimeout(150);
  }
}

// ── The telephone directory.
step("telephone directory");
await rest();
await nav(page, "Contact");
await page.waitForSelector(".pad-directory");
const lines = await page.evaluate(() => [...document.querySelectorAll(".dir-row")].map((a) => a.getAttribute("href")));
for (const id of order.directory) {
  const item = get(id);
  note(id, "telephone directory", lines.includes(item.links[0].href) ? [] : [`no line for ${item.title}`]);
}

// ── Cross-references: each kind of "see also" must land on the right object with the right record open.
const cross = [];
const follow = async (from, label, landed, describe) => {
  step(`cross-link: ${describe}`);
  const clicked = await page.click(`${from}:text-is("${label}")`, { timeout: 4000 }).then(() => true).catch(() => false);
  const ok = clicked && (await page.waitForFunction(landed.test, landed.arg, { timeout: 9000 }).then(() => true).catch(() => false));
  cross.push({ step: describe, ok });
  await page.waitForTimeout(400);
};
await rest();
await nav(page, "Projects");
await move(page, () => clickPick(page, { kind: "book", shelf: "projects", index: 0 }));
await padTitle("ORCA");
await follow(".book-related button", "Cornell AI Innovation Lab · desk", { test: (want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, arg: "Cornell AI Innovation Lab" }, "ORCA book → AI Innovation Lab journal");
await follow(".book-related button", "ORCA · shelf", { test: (want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, arg: "ORCA" }, "journal → back to the ORCA book");
await follow(".book-related button", "AI Debate · shelf", { test: (want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, arg: "AI Debate" }, "ORCA book → AI Debate research book");
await rest();
await nav(page, "Research");
await move(page, () => clickPick(page, { kind: "book", shelf: "research", index: 1 }));
await padTitle("SMART Cornell");
await follow(".book-related button", "SMART Program · television", { test: (want) => document.querySelector(".room").dataset.focus === "tv" && document.querySelector(".tv-show h2")?.textContent === want, arg: "SMART Program" }, "SMART research book → fieldwork episode on the television");
await settled(page);
await follow(".tv-controls button", "SMART Cornell · shelf", { test: (want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, arg: "SMART Cornell" }, "television episode → SMART research book");
await follow(".book-related button", "Kenya · globe", { test: (want) => document.querySelector(".slip-globe h2")?.textContent === want, arg: "Kenya" }, "SMART research book → Kenya on the globe");
await settled(page);
await page.click('.slip-chapters:not(.slip-places) button:text-is("Laikipia and Nairobi")').catch(() => {});
await follow(".slip-go", "SMART Cornell · shelf →", { test: (want) => document.querySelector('.book-stage[data-on="1"] h3')?.textContent === want, arg: "SMART Cornell" }, "globe chapter → SMART research book");
await follow(".book-related button", "Research Assistant & Webmaster · terminal", { test: (want) => document.querySelector(".room").dataset.focus === "computer" && [...document.querySelectorAll(".term .chat-him")].pop()?.innerText.includes(want), arg: "Research Assistant & Webmaster — SMART Cornell" }, "SMART research book → SMART role in the terminal's experience record");
await settled(page);
await typed();
await follow(".term-jumps button", "Kenya · globe", { test: (want) => document.querySelector(".slip-globe h2")?.textContent === want, arg: "Kenya" }, "terminal record → Kenya on the globe");

// ── The text behind the picture, and the ways out of it.
await rest();
const plain = await page.evaluate(() => ({
  indexArticles: document.querySelectorAll(".room-index article").length,
  skipLink: document.querySelector("a.room-skip")?.getAttribute("href") ?? null,
  toolsLink: document.querySelector(".room-tools a")?.getAttribute("href") ?? null,
}));
plain.expectedArticles = records.filter((item) => item.kind !== "link").length;

// ── Outside the room: every record's own page.
const decode = (html) =>
  html
    .replace(/<!--.*?-->/gs, "")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
step("plain pages");
const fetched = new Map();
for (const item of records) {
  if (!item.route) continue;
  const [pathname, hash] = item.route.split("#");
  if (!fetched.has(pathname)) {
    const res = await page.request.get(base + pathname);
    const type = res.headers()["content-type"] ?? "";
    fetched.set(pathname, { status: res.status(), type, html: type.includes("html") ? decode(await res.text()) : "" });
  }
  const got = fetched.get(pathname);
  const missing = [];
  if (got.status !== 200) missing.push(`status ${got.status}`);
  else if (got.type.includes("pdf")) {
    /* the résumé: the file itself is the record */
  } else {
    if (hash && !got.html.includes(`id="${hash}"`)) missing.push(`no anchor #${hash}`);
    const flat = squash(got.html.replace(/<[^>]+>/g, " "));
    const want =
      // The About page says who he is in its own (original) words: check the facts, not the wording.
      item.id === "profile" ? [identity.name, identity.education.degree, identity.education.concentration, `${identity.education.minorDeclared ? "" : "intended "}minor in ${identity.education.minor}`, "Mang'u High School", "Ithaca", identity.availability, identity.availabilityFocus] :
      // The text edition is the page itself: opening is the whole test.
      item.id === "link-text-edition" ? [] :
      item.kind === "link" ? [item.title] :
      item.kind === "activity" ? ["Live Desk"] :
      item.kind === "membership" ? [item.title] :
      item.kind === "skill" ? item.skills.items :
      item.kind === "coursework" ? item.courses :
      item.id === "field-notes" ? (item.relatedIds ?? []).map((id) => get(id).title) :
      item.kind === "leadership" || item.kind === "program" ? [item.title, item.summary] :
      [...texts(item), ...(item.fullTitle ? [item.fullTitle] : [])];
    missing.push(...want.filter((needle) => !flat.includes(squash(needle))));
  }
  result[item.id].page = { url: item.route, status: got.status, ok: missing.length === 0, missing };
}

// The plain pages' own navigation: every section in the masthead, every project one click from Work.
const about = await page.request.get(`${base}/about`).then((res) => res.text());
const workList = await page.request.get(`${base}/work`).then((res) => res.text());
const sitemap = await page.request.get(`${base}/sitemap.xml`).then((res) => res.text());
const navigation = {
  masthead: ["/work", "/experience", "/research", "/live-desk", "/journey", "/toolkit", "/field-notes", "/about", "/resume.pdf"].filter((href) => !about.includes(`href="${href}"`)),
  workDetailLinks: order.work.map((id) => get(id).project.slug).filter((slug) => !workList.includes(`href="/work/${slug}"`)),
  sitemapMissing: records.filter((item) => item.route && !item.route.includes("#") && !item.route.endsWith(".pdf")).map((item) => item.route).filter((route) => !sitemap.includes(`${route}<`)),
};

await browser.close();

const failures = [];
for (const item of records) {
  const row = result[item.id];
  const inRoom = item.placements.some((place) => place !== "route");
  if (inRoom && row.room.length === 0) failures.push(`${item.id}: placed in the room but never reached`);
  for (const visit of row.room) if (!visit.ok) failures.push(`${item.id} (${visit.via}): ${visit.missing.join("; ")}`);
  if (item.route && !row.page?.ok) failures.push(`${item.id} page ${item.route}: ${row.page?.missing.join("; ")}`);
}
for (const step of cross) if (!step.ok) failures.push(`cross-link: ${step.step}`);
for (const [label, out] of Object.entries(keys)) if (out.chars < 20) failures.push(`terminal key ${label}: empty answer`);
if (projectList.missing.length) failures.push(`terminal projects --all lacks: ${projectList.missing.map((text) => text.slice(0, 50)).join("; ")}`);
if (projectList.headings.length) failures.push(`terminal projects --all lacks the heading: ${projectList.headings.join(", ")}`);
if (projectList.misfiled.length) failures.push(`terminal projects --all files under the wrong heading: ${projectList.misfiled.join(", ")}`);
if (!projectList.startsOnScreen) failures.push(`terminal projects --all: the answer does not start at the top of the screen (question ${projectList.questionOffset}px from the top)`);
if (projectList.byName.length) failures.push(`terminal does not open by name: ${projectList.byName.join(", ")}`);
if (plain.indexArticles !== plain.expectedArticles) failures.push(`text index: ${plain.indexArticles} of ${plain.expectedArticles} records`);
if (plain.skipLink !== "/about" || plain.toolsLink !== "/about") failures.push("no link from the room to the text edition");
if (navigation.masthead.length) failures.push(`masthead lacks ${navigation.masthead.join(", ")}`);
if (navigation.workDetailLinks.length) failures.push(`Work page lacks ${navigation.workDetailLinks.join(", ")}`);
if (navigation.sitemapMissing.length) failures.push(`sitemap lacks ${navigation.sitemapMissing.join(", ")}`);
if (privacy.redactedCarryDetail || privacy.terminalShowsSlashName) failures.push("live feed: a non-public item carries detail");
if (privacy.redactionLeaks.length || redacted.length !== made.length) failures.push(`live feed redaction leaks: ${privacy.redactionLeaks.join(", ") || "an event was dropped"}`);
if (errors.length) failures.push(`page errors: ${errors.join(" | ")}`);

const report = {
  generatedAt: new Date().toISOString(),
  site: base,
  records: result,
  crossLinks: cross,
  terminalKeys: keys,
  projectList,
  privacy,
  plain,
  navigation,
  pageErrors: errors,
  failures,
};
fs.writeFileSync(path.join(dir, "reachability.json"), JSON.stringify(report, null, 2));

const inRoom = records.filter((item) => result[item.id].room.length > 0);
const onPage = records.filter((item) => result[item.id].page);
console.log(
  JSON.stringify(
    {
      records: records.length,
      reachedInRoom: `${inRoom.filter((item) => result[item.id].room.every((visit) => visit.ok)).length}/${inRoom.length}`,
      reachedAsPage: `${onPage.filter((item) => result[item.id].page.ok).length}/${onPage.length}`,
      crossLinks: `${cross.filter((step) => step.ok).length}/${cross.length}`,
      terminalKeys: Object.keys(keys).length,
      privacy,
      failures,
    },
    null,
    1,
  ),
);
console.log(failures.length ? "FAIL" : "PASS");
process.exit(failures.length ? 1 : 0);
