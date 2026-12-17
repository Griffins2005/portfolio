// Writes CONTENT_COVERAGE.md and public/llms.txt from the content registry.
//
//   node tools/content-coverage.mjs
//
// The matrix has one row for every record in lib/registry.ts. Three of its columns are read from the
// registry (where the record came from, where it lives now, what is still unconfirmed), one from the
// last run of tools/verify/content.mjs (was it actually reached in a browser), and one from the table
// below: what the room held before the registry existed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { records, order, identity, get } = await import(path.join(ROOT, "lib/registry.ts"));

// ── What the room showed before this work. Read from the room's own content file and terminal as
// they stood on 25 November 2026 (the editor's last saved copies before the registry), not from memory.
const BEFORE = {
  profile: ["full", "the terminal's `about` answer"],
  now: ["none", ""],
  "ai-innovation-lab": ["partial", "a journal with the one-sentence summary"],
  ltsct: ["partial", "a journal with the one-sentence summary; named in the Bengaluru story"],
  craiive: ["partial", "a journal with the one-sentence summary"],
  "info1300-ta": ["partial", "a journal with the one-sentence summary"],
  smart: ["partial", "title and dates inside the SMART research book; no record of its own"],
  amrc: ["none", ""],
  "east-treasurer": ["none", ""],
  ai4all: ["none", ""],
  codepath: ["none", ""],
  "capital-one": ["none", ""],
  colorstack: ["none", ""],
  rotaract: ["none", ""],
  fgsu: ["none", ""],
  nsbe: ["none", ""],
  urmc: ["none", ""],
  "cornell-blockchain": ["partial", "a journal stating the membership only"],
  orca: ["partial", "a book with three paragraphs"],
  noteleaf: ["partial", "a book with two paragraphs"],
  nestopia: ["partial", "a book with two paragraphs"],
  "town-simulator": ["partial", "a book with two paragraphs"],
  streamswap: ["partial", "a book with two paragraphs, naming five services"],
  mandategraph: ["none", "new: a public repository on neither site"],
  counterpoint: ["none", "new: a public repository on neither site"],
  "go-no-go": ["none", "new: a public repository on neither site"],
  "cf-ai-api-copilot": ["none", ""],
  "news-summarizer": ["none", ""],
  "bank-marketing": ["none", ""],
  "ai-debate": ["partial", "a book stating the question; no method, no result"],
  "smart-carbonwatch": ["partial", "a book with text and links; no photographs"],
  "note-carbon-markets-kenya": ["partial", "title and link in the Field Notes volume and the SMART book"],
  "note-afrotech-2025": ["partial", "title and link in the Field Notes volume"],
  "story-afrotech": ["none", ""],
  "story-blockchain-conf": ["none", ""],
  "story-smart-fieldwork": ["none", ""],
  "story-east": ["none", ""],
  "story-redbud": ["none", ""],
  "skills-languages": ["none", ""],
  "skills-ai-data": ["none", ""],
  "skills-backend-product": ["none", ""],
  "skills-infrastructure": ["none", ""],
  "coursework-math": ["none", ""],
  "coursework-computing": ["none", ""],
  "place-kenya": ["partial", "one globe story (Uasin Gishu); no school, no fieldwork"],
  "place-ithaca": ["partial", "one globe story"],
  "place-bengaluru": ["full", "one globe story"],
  "reading-journal": ["full", "a volume left blank on purpose"],
  "poetry-quotes": ["full", "a volume left blank on purpose"],
  "field-notes": ["full", "a contents volume"],
  "github-activity": ["none", ""],
  "link-github": ["full", "telephone directory"],
  "link-linkedin": ["full", "telephone directory"],
  "link-email": ["full", "telephone directory"],
  "link-gmail": ["full", "telephone directory"],
  "link-x": ["full", "telephone directory"],
  resume: ["full", "telephone directory"],
  "link-site": ["full", "telephone directory"],
  "link-text-edition": ["none", "new: there was no way from the room to the plain pages"],
};

// ── Statements that were changed because a primary record said otherwise.
const CORRECTIONS = [
  ["SMART fieldwork date", "January 2025", "January 2026", "The Cornell article is dated 22 April 2026 and reports the symposium that spring; the photographs entered the repository on 4 February 2026; the `carbon` repository was created on 2 February 2026. The month is the owner's own."],
  ["Treasurer: organisation name", "Cornell East Africans Together", "East Africans Students Together (EAST)", "The résumé and the original Journey page both use this name; the Experience page had a third wording."],
  ["CF AI API Copilot: repository link", "github.com/Griffins2005/cf-ai-api-copilot", "github.com/Griffins2005/cf_ai_api_copilot", "The first address does not exist. The live deployment named in the README was added."],
  ["Noteleaf: transcription", "\"On-device transcription\"", "Audio is streamed to NVIDIA speech recognition, with the browser's recogniser as fallback", "The repository's README describes the audio path."],
  ["Bank Marketing: size and method", "\"models on 40,000+ banking customers\"", "11,162 customers, one baseline logistic regression (AUC 0.907, 83% accuracy)", "The notebook in the repository: row count and the single model it fits."],
  ["StreamSwap: services", "Implied working transfer across Spotify, Apple Music, YouTube, Tidal and Deezer", "Spotify ↔ YouTube works end to end; the others are adapters in progress", "The repository's README."],
  ["AI Debate: results", "\"No accuracy figure is printed on this page\"", "The four measured accuracies, the confidence interval, the sample size (40 questions), the co-author, and the report's own disclosure of ChatGPT assistance", "The course report (PDF) in the repository."],
  ["Toolkit", "—", "Added OCaml, Fastify, Durable Objects and the course Intro to AI Safety and Alignment", "The résumé and the CS 1998 report."],
  ["Minor", "\"a minor in Interactive Technology and AI\"", "\"an intended minor\", not yet declared", "The owner, 1 December 2026."],
  ["Fourth project book: name", "Town Simulator", "Eidolon Society Lab (Town Simulator)", "The repository's own name, with the site's in brackets: the owner, 1 December 2026."],
];

const NOT_CARRIED = [
  ["\"1,200+ GitHub contributions\" (home page statistic)", "No source. The live feed shows what is public; a contribution total could not be reproduced."],
  ["Nestopia's image `/redbud-1.jpg`", "It is a photograph of the Red Bud camping trip, not of Nestopia. It stays with the Red Bud story."],
  ["The three other home-page statistics (2 internships, 1 TA, 1 research role)", "Not lost: they were counts of role records, and those records are all present."],
];

const WITHHELD = [
  "AI Innovation Lab project write-ups (a MOWIP assistant, EJT, a Cornell Transportation chatbot)",
  "Elsie Bot, DirectEd, PLP",
  "Cornell Blockchain engineering contributions (the membership and the conference photographs are in; no contribution is on record)",
  "Mang'u High School leadership and other stories from those years",
  "Elliptic-curve work (no report, repository or course record was found; it is not presented as research)",
  "Reading notes, poems and quotations (the two volumes stay blank rather than being filled)",
];

// ── What the owner settled on 1 December 2026, and what was done about each answer.
const OWNER_ANSWERS = [
  ["Is the minor in Interactive Technology and AI declared?", "Intended, not yet declared: say so.", "The profile, the About page and the Ithaca story on the globe now say \"intended minor\". One flag in the registry (`identity.education.minorDeclared`) turns the wording back when it is declared."],
  ["AI Innovation Lab title: \"AI Engineer\" (résumé) or \"Applied AI Engineer\" (site)?", "Applied AI Engineer.", "Kept, and no longer flagged. The résumé PDF still says \"AI Engineer\"; the PDF is the owner's to change."],
  ["The fourth project book: \"Town Simulator\" (site) or \"Eidolon Society Lab\" (repository)?", "Eidolon Society Lab (Town Simulator).", "The spine reads \"Eidolon Society Lab\", which fits it; the note pad adds \"(Town Simulator)\" under the title, and the terminal, the Work page and the project's page give the name in full. The address `/work/town-simulator` is unchanged, so existing links hold."],
  ["Three public repositories on neither site: include them?", "All three, in the terminal's project archive; no new books.", "MandateGraph, Counterpoint and GO / NO-GO are records now, written only from their READMEs and docs. They are on the terminal (`projects --all`, `open <name>`) and each has a page under `/work`. The shelf still holds five books."],
];

const KIND_ORDER = ["profile", "role", "leadership", "program", "membership", "project", "research", "note", "story", "skill", "coursework", "place", "reading", "activity", "link"];
const KIND_TITLE = {
  profile: "Profile",
  role: "Experience",
  leadership: "Leadership",
  program: "Programs",
  membership: "Memberships",
  project: "Projects",
  research: "Research",
  note: "Field notes",
  story: "Community and journey",
  skill: "Skills",
  coursework: "Coursework",
  place: "Places",
  reading: "Reading shelf",
  activity: "Live activity",
  link: "Résumé and links",
};
const CHECK = {
  verified: "verified",
  owner: "owner's statement",
  open: "question open",
};

const reachPath = path.join(ROOT, "audit/content/reachability.json");
const reach = fs.existsSync(reachPath) ? JSON.parse(fs.readFileSync(reachPath, "utf8")) : null;

const position = (list, id) => list.indexOf(id) + 1;
function destination(item) {
  const out = [];
  for (const place of item.placements) {
    if (place === "library") out.push(`Projects shelf, book ${position(order.library, item.id)}`);
    else if (place === "research-shelf") out.push(order.researchShelf.includes(item.id) ? `Research shelf, book ${position(order.researchShelf, item.id)}` : "Research shelf (linked from the SMART book)");
    else if (place === "reading-shelf") out.push(order.readingShelf.includes(item.id) ? `Reading shelf, volume ${position(order.readingShelf, item.id)}` : "Reading shelf (in the Field Notes volume)");
    else if (place === "desk-journal") out.push(`Desk journal ${position(order.journals, item.id)}`);
    else if (place === "crt") out.push("Terminal");
    else if (place === "tv") out.push(order.community.includes(item.id) ? `Television, Community ${position(order.community, item.id)}` : "Television (Playlists)");
    else if (place === "globe") out.push(order.places.includes(item.id) ? "Globe pin" : "Globe (in a place's story)");
    else if (place === "phone") out.push("Telephone");
  }
  return out.join("; ") || "—";
}

const cell = (text) => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
const label = (item) => (item.role ? `${item.role.title}, ${item.title}` : item.kind === "leadership" ? `${item.kicker}, ${item.title}` : (item.fullTitle ?? item.title));
function tested(item) {
  if (!reach) return "not run";
  const row = reach.records[item.id];
  if (!row) return "not in last run";
  const parts = [];
  if (row.room.length) parts.push(row.room.every((visit) => visit.ok) ? "room ✓" : "room ✗");
  if (row.page) parts.push(row.page.ok ? "page ✓" : "page ✗");
  return parts.join(" · ") || "—";
}

const count = (test) => records.filter(test).length;
const before = (status) => count((item) => BEFORE[item.id]?.[0] === status);
for (const item of records) if (!BEFORE[item.id]) throw new Error(`content-coverage: no baseline entry for ${item.id}`);

const lines = [];
const say = (...text) => lines.push(...text);

say(
  "# Content coverage",
  "",
  `Generated by \`tools/content-coverage.mjs\` from \`lib/registry.ts\`${reach ? ` and the browser run of ${reach.generatedAt.slice(0, 10)} (\`tools/verify/content.mjs\`)` : ""}. Do not edit by hand: change the registry and run the tool again.`,
  "",
  "## Summary",
  "",
  `- **${records.length} content records**, each written once in \`lib/registry.ts\`. The room, the terminal, the television, the globe, the telephone and the plain pages all read from it by id.`,
  `- **Before:** ${before("full")} records were fully in the room, ${before("partial")} partly, ${before("none")} not at all.`,
  `- **Now:** ${count((item) => item.placements.some((place) => place !== "route"))} records have a place in the room and ${count((item) => item.route)} have a plain page with its own address.`,
);
if (reach) {
  const roomRows = records.filter((item) => reach.records[item.id]?.room.length);
  const pageRows = records.filter((item) => reach.records[item.id]?.page);
  say(
    `- **Browser test:** ${roomRows.filter((item) => reach.records[item.id].room.every((visit) => visit.ok)).length} of ${roomRows.length} reached in the room with their full text, ${pageRows.filter((item) => reach.records[item.id].page.ok).length} of ${pageRows.length} reached as a page, ${reach.crossLinks.filter((step) => step.ok).length} of ${reach.crossLinks.length} cross-links landed, ${reach.pageErrors.length} page errors. ${reach.failures.length ? `**${reach.failures.length} failures**, listed at the end.` : "No failures."}`,
  );
}
say(
  `- **Verification:** ${count((item) => item.check === "verified")} records checked against a primary record, ${count((item) => item.check === "owner")} rest on the owner's own statement, ${count((item) => item.check === "open")} still ${count((item) => item.check === "open") === 1 ? "carries" : "carry"} a question that should be answered before publishing (${records.filter((item) => item.check === "open").map((item) => `\`${item.id}\``).join(", ") || "none"}).`,
  "- **Nothing physical was added.** Five project books, two research books, three reading volumes, five journals and three globe pins, as before.",
  "",
  "How to read the matrix: *before* is what the room showed on 25 November 2026; *now* is where the record is placed; *tested* is whether a browser reached it there and on its page; *status* is how far the facts were checked.",
  "",
);

say("## Coverage matrix", "");
for (const kind of KIND_ORDER) {
  const rows = records.filter((item) => item.kind === kind);
  if (!rows.length) continue;
  say(`### ${KIND_TITLE[kind]}`, "", "| Record | Original source | In the room before | In the room now | Plain page | Tested | Status | Missing source information |", "| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const item of rows) {
    const [was, how] = BEFORE[item.id];
    say(
      `| ${[
        `**${cell(label(item))}**<br>\`${item.id}\``,
        cell(item.origin.join("; ")),
        cell(how ? `${was}: ${how}` : was),
        cell(destination(item)),
        item.route ? `\`${item.route}\`` : "—",
        tested(item),
        CHECK[item.check],
        cell((item.open ?? []).join(" ") || "—"),
      ].join(" | ")} |`,
    );
  }
  say("");
}

say("## Corrections made against primary records", "", "| What | The site said | It now says | Evidence |", "| --- | --- | --- | --- |");
for (const row of CORRECTIONS) say(`| ${row.map(cell).join(" | ")} |`);
say("");

say("## Settled by the owner", "", "| Question | Answer | What was done |", "| --- | --- | --- |");
for (const row of OWNER_ANSWERS) say(`| ${row.map(cell).join(" | ")} |`);
say("");

say("## Still open: questions and caveats", "", "Each is attached to its record in the registry. Some are questions no primary record settles; the rest say where a statement comes from and how far it was checked.", "");
for (const item of records) for (const question of item.open ?? []) say(`- **${label(item)}** (\`${item.id}\`): ${question}`);
say("");

say("## Original content not carried over", "");
for (const [what, why] of NOT_CARRIED) say(`- **${what}.** ${why}`);
say("");

say("## Withheld: no source to write from", "", "No account of these was found on the original site, in the résumé or in the public repositories. They are not in the registry, and nothing was written to stand in for them.", "");
for (const what of WITHHELD) say(`- ${what}`);
say("");

say(
  "## How each kind of content is reached",
  "",
  "| Content | In the room | Without 3D |",
  "| --- | --- | --- |",
  "| Featured projects | A book on the Projects shelf: four pages (problem, architecture, engineering decisions, evidence), links, see-also | `/work`, `/work/<slug>` |",
  "| Projects without a book, and archived projects | Terminal: `projects --all`, `open <id>` | `/work`, `/work/<slug>` |",
  "| Featured experience | A journal on the desk: pages, see-also | `/experience#<id>` |",
  "| Other roles, programs, leadership, memberships | Terminal: `work`, `programs`, `open <id>` | `/experience` |",
  "| Research | A book on the Research shelf, with photographs where they exist | `/research`, `/research/<slug>` |",
  "| Field notes | The Field Notes volume links to each | `/field-notes`, `/field-notes/<slug>` |",
  "| Community and journey | Television, Community channel: photographs, date, place, links | `/journey#<id>` |",
  "| Skills and coursework | Terminal: `skills`, `skills --evidence`, `courses` | `/toolkit` |",
  "| Places | Globe pins; each story lists the others by name | `/about#<id>` |",
  "| GitHub activity | Terminal: `activity` | `/live-desk` |",
  "| Résumé and links | Telephone directory; terminal `contact`, `résumé` | `/about#contact`, `/resume.pdf` |",
  "",
  "The room also carries every record as hidden text for assistive technology, a skip link and a visible \"Text edition\" link to the plain pages.",
  "",
);

if (reach) {
  say("## Browser test detail", "", `Run against \`${reach.site}\` on ${reach.generatedAt.slice(0, 10)}.`, "");
  say("**Cross-links followed**", "");
  for (const step of reach.crossLinks) say(`- ${step.ok ? "✓" : "✗"} ${step.step}`);
  say("", `**Terminal keys pressed:** ${Object.keys(reach.terminalKeys).join(", ")}.`, "");
  if (reach.projectList) {
    const list = reach.projectList;
    say(
      `**Terminal project list (\`projects --all\`):** ${order.work.length} projects expected under three headings (on the shelf, also built, archive); missing: ${list.missing.length || "none"}; headings missing: ${list.headings.length || "none"}; filed under the wrong heading: ${list.misfiled.length || "none"}; names typed that did not open their record: ${list.byName.length || "none"}.`,
      "",
    );
  }
  const privacy = reach.privacy;
  say(
    `**Live feed privacy:** ${privacy.items} items in the feed during the run, ${privacy.nonPublic} of them not public; non-public items carrying a repository name, link or message: ${privacy.redactedCarryDetail}. The redaction itself (\`lib/github.ts\`, on the server, before the response is sent) was also given ${privacy.redactionCases} made-up events — private work, another person's private work, another person's public work — carrying a repository name, branch, commit message, pull-request title and links. Identifying strings that came through: ${privacy.redactionLeaks.length ? privacy.redactionLeaks.join(", ") : "none"}. They came out as: ${privacy.redactedAs.map((title) => `"${title}"`).join(", ")}.`,
    "",
    `**Plain navigation:** the room's text index holds ${reach.plain.indexArticles} of ${reach.plain.expectedArticles} records; masthead sections missing: ${reach.navigation.masthead.length || "none"}; project pages not linked from Work: ${reach.navigation.workDetailLinks.length || "none"}; routes missing from the sitemap: ${reach.navigation.sitemapMissing.length || "none"}.`,
    "",
  );
  if (reach.failures.length) {
    say("**Failures**", "");
    for (const failure of reach.failures) say(`- ${failure}`);
    say("");
  }
}

fs.writeFileSync(path.join(ROOT, "CONTENT_COVERAGE.md"), `${lines.join("\n").trimEnd()}\n`);

// ── public/llms.txt: the same records, as a plain index for machine readers.
const site = identity.site;
const at = (route) => `${site}${route}`;
const roleLine = (id) => {
  const item = get(id);
  return `- ${item.role.title}, ${item.role.org} (${item.dates}): ${at(item.route)}`;
};
const llms = [
  `# ${identity.name}`,
  "",
  `${identity.education.university}, ${identity.education.degree} (${identity.education.concentration} concentration), class of ${identity.gradYear}. Based in ${identity.location}. ${get("profile").body[2]}`,
  "",
  "## Site",
  `- Home (a 3D study; every object opens part of the portfolio): ${site}/`,
  `- Text edition, no 3D: ${at("/about")}`,
  `- Work: ${at("/work")}`,
  `- Research: ${at("/research")}`,
  `- Experience: ${at("/experience")}`,
  `- Journey: ${at("/journey")}`,
  `- Toolkit: ${at("/toolkit")}`,
  `- Field notes: ${at("/field-notes")}`,
  `- Live desk: ${at("/live-desk")}`,
  `- Résumé: ${at("/resume.pdf")}`,
  "",
  "## Work",
  ...order.work.map((id) => {
    const item = get(id);
    return `- ${item.fullTitle ?? item.title}${item.project.archived ? " (archive)" : ""}: ${item.summary} ${at(item.route)}`;
  }),
  "",
  "## Research",
  ...order.researchShelf.map((id) => {
    const item = get(id);
    return `- ${item.fullTitle ?? item.title}: ${item.summary} ${at(item.route)}`;
  }),
  "",
  "## Experience",
  ...order.experience.map(roleLine),
  "",
  "## Contact",
  `- Email: ${identity.email}`,
  `- GitHub: ${identity.social.github}`,
  `- LinkedIn: ${identity.social.linkedin}`,
  "",
];
fs.writeFileSync(path.join(ROOT, "public/llms.txt"), llms.join("\n"));

console.log(
  JSON.stringify({
    records: records.length,
    before: { full: before("full"), partial: before("partial"), none: before("none") },
    reachability: reach ? { generatedAt: reach.generatedAt, failures: reach.failures.length } : null,
    wrote: ["CONTENT_COVERAGE.md", "public/llms.txt"],
  }),
);
