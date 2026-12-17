# GRIFFINS LELGUT Portfolio — Current Report

**Later record:** `WORK_RECORD.md` (December 17, 2026) is the account of the flight, the pasture, and the shorter cloud. Where this file still mentions the note pad, a flight without planets, two landscapes, or a 16.1 second film, that record is the later one.

**Written:** December 1, 2026
**Covers:** everything from the November 23 prototype to the working tree today
**Replaces:** the November 30 progress report, the production quality audit, the "vision, research and struggles" brief and three research notes. Their findings that still hold are in this file.

**Rule of this document:** it reports what was measured or seen in a browser, and says so when something was not checked. Nothing here claims the room "looks real".

## The documents, after the clean-up

| File | What it is |
|---|---|
| `PORTFOLIO_PROGRESS.md` | This report: status, numbers, open work, decisions. |
| `GRIFFINS_LELGUT_PORTFOLIO_CONSOLIDATED_BLUEPRINT.md` | The specification: the master vision (parts I–XII) and the engineering blueprint (part XIII). |
| `CONTENT_COVERAGE.md` | Generated. Every content record, where it lives, how far it was checked, and the open questions. Do not edit by hand. |
| `docs/research/REA_REFERENCE_INVESTIGATION.md` | The study of how felixrieseberg.com is built. |
| `tools/*/README.md` | How to run each isolated experiment. |

---

## 1. Where we are, in short

The portfolio is a real 3D study you fly into. The room is lit by a bake of its own scene. The arrival is one flight: the Sun, past Mercury and Venus, down onto Kenya, through a short cloud, in through the open window and onto the CRT, and the camera it ends on is the room's camera. Reading happens on the open book's own pages. The television's picture is the glass.

Measured on the dev server, December 1, in real Chrome, after this pass:

- **Books.** `tools/verify/book.mjs` passed. All ten shelf books and five journals travel to the desk and open with the writing on the pages. At 1440×900 the type stays at least 14.8 px; across the seven window sizes in the test, at least 11.1 px. No frame shows two copies of a book, or writing before the book is open.
- **Shelves.** From the chair, after turning, every book can be clicked. The case does not intersect the desk or the monitor (`caseClearance`).
- **Camera routes.** 12 views, 132 ordered pairs, none blocked, none needing a bend.
- **Television.** `tools/verify/tv.mjs` passed. During the move onto the set the picture's corners stay within 0.59 px of the glass. No channel puts pixels outside the glass. Smallest type found was 11.3 px, on a 390×844 window.
- **The film.** Stepped at 1/60 s it runs 16.12 s (967 frames) and ends on the room's rest pose with a position gap of 0. The first frame is the Sun, already moving; Mercury, Venus and Earth are in the flight; the cloud is about a second; the window, not the whole house, is what the descent arrives at. The field through the room window is the same field the flight crosses.
- **Production build.** `npm run build` succeeded. On `next start`, the room health check passed (no lost canvases, no blank textures) and a real-time recording of the film ran 16.13 s: median frame 16.7 ms, 99th percentile 33.3 ms, worst gap 66.7 ms, four long tasks between 52 and 95 ms. No page errors. That is one dropped frame at times, not a stall after Accept.
- **Typecheck.** `npx tsc --noEmit` is clean. Page errors during these runs: none.

Still open, and not claimed:

- The cloud is layered cards, not a volume, and it is still a grey passage, only a short one.
- The house, the trees and most props are still built from simple shapes.
- Sound, a screen reader, keyboard-only use of every screen, and a machine other than this one have not been checked.
- Nothing here is committed (section 8).

Sections 3 to 7 below describe the work up to the afternoon of December 1. Where they mention the note pad, the static side shot of Earth, or the television type being too small, this section is the later one.

---

## 2. The vision

From the blueprint, unchanged:

> The portfolio must feel like entering Griffins Lelgut's world, not scrolling through another engineer's resume. The magic is not that the interface is flashy; the magic is that the room itself is the interface.

**The arc.** An incoming call from THE BIG LEAGUES. On Accept, a ray of light leaves the Sun, reaches Earth, comes down over Africa, Kenya and Uasin Gishu, through rain cloud over farmland, in through the open window, and wakes the computer on the desk.

**The room.** One continuous place: a window onto rainy highland farmland, a work desk with a CRT, five work journals and a globe, a bookshelf with Projects, Research and Reading rows, a TV desk, and an old telephone. Every object is the way into a part of the portfolio.

**The quality bar.** A visitor should believe the room before clicking anything. The reference for ambition, not for content, is [felixrieseberg.com](https://felixrieseberg.com/).

**The standing rules.**

- No invented biography, metrics, poems, photos or footage. The Reading Journal and Poetry volumes stay blank until there is real material.
- No framework rewrite: Next.js, TypeScript, Three.js, Blender.
- No cloning of Felix's assets.
- No decorative effects to hide bad materials.
- Evidence over "looks better": verify in the browser.
- No git commits, and nothing written to GitHub, unless asked.
- Content: each record has one source; objects are entry points into it; no new furniture; nothing private from the GitHub feed.

---

## 3. What has been done

### 3.1 Timeline

| When | State |
|---|---|
| Nov 23 | Prototype (`index (1).html`): one photograph of a room with hotspots and a 2D intro. The master vision was written against it. |
| Nov 27 | Consolidated blueprint and engineering appendix. |
| By Nov 28 | A Three.js room built in code, a real-time flight, and a first Blender bake of the shell only. It still looked fake. |
| Nov 28–29 | Audit: the bake barely showed, the flight was a series of layer swaps, the camera never reached its rest pose. Reference study of Felix's site. Focus director shipped. |
| Nov 29 | Lighting pipeline replaced. Film reworked. House exterior, field, trees. |
| Nov 30 – Dec 1 | Fidelity pass: props, camera, books, film, measured on a production build. Verification harness. |
| Dec 1 | Content recovery: registry, coverage report, reachability test. Owner's four answers applied. |

### 3.2 Lighting: one scene, one bake

- The Three.js scene is the only description of the room. The browser exports it and `tools/bake/bake-room.py` bakes it in Blender Cycles as it is.
- Every opaque mesh has its own lightmap charts on a second UV set. Two layers, sky and lamp, are mixed at runtime (`app/room/world/lightmap.ts`).
- The fake contact shadows, lamp pool and screen glow were deleted. Shadows come from the bake.
- Current bake (Nov 30, after the prop changes): two 2048 px layers, about 330 KB shipped.

### 3.3 Arrival film

- Nothing is scaled or switched to hide a seam. Stars fade as cloud thickens, the land comes up out of the cloud base, and the last 4.4 seconds are an authored path in through the open casement.
- The ray flies through the window, crosses the room, settles on the CRT glass and sinks in; the tube wakes as it does.
- The pop at the handoff is gone. Its cause was a shadowless sun light shining through the wall until the last frame.
- The look-down after the clouds is shallower and later, so the land is seen and the captions stay up long enough to read.
- The freeze on Accept is gone. It came from opening the audio device inside the click; the device now opens while the call rings.

### 3.4 Room and interaction

- Keyboard rebuilt with sculpted keycaps and printed legends. Journals are bound books with boards and a page block.
- The desk uses photographed mahogany (Poly Haven "Dark Wood", CC0, recorded in `public/room/materials/SOURCES.txt`).
- Camera moves use one eased timeline, set their duration from distance and turn, and carry speed through an interruption.
- Opening any volume moves the camera to a reading pose over the desk. The note pad is a block of paper on the desk with its HTML projected onto the top sheet, so the text stays selectable and the links clickable.
- The shelf view holds all three rows; the TV view holds the whole set.

![Rest view, before and after the fidelity pass](audit/compare/hero-rest.png)

### 3.5 Content

- `lib/registry.ts` holds 59 records, each written once with its sources and how far it was checked. The room, terminal, television, globe, telephone and plain pages all read from it by id.
- Where each kind lives: featured projects in the five shelf books; other and archived projects on the terminal; featured roles in the five desk journals; research in two books; community stories on the television; places on the globe; résumé and links on the telephone and the terminal.
- Seven statements were corrected against primary records (for example the SMART fieldwork year, the Bank Marketing figures, and what StreamSwap actually supports). The "1,200+ GitHub contributions" figure was dropped for lack of a source.
- The live GitHub feed is redacted on the server: private work and other people's repositories become labels with no name, link or message.
- Owner's answers of Dec 1: the minor is "intended"; the lab title is Applied AI Engineer; the fourth book is "Eidolon Society Lab (Town Simulator)"; MandateGraph, Counterpoint and GO / NO-GO were added to the terminal and the Work pages, written only from their repositories.

![The Projects shelf](audit/content/shots/shelf-projects.png)

### 3.6 Verification harness

`tools/verify/` drives real Chrome with the GPU on. It covers room health, the three alternate input paths, film frames and timing, camera motion, and content reachability. It removed the tab-suspension problem that made earlier measurements unreliable.

---

## 4. Numbers

### Content and delivery (production build, Dec 1)

| Check | Result |
|---|---|
| Records reached in the room with their full text | 59 of 59 |
| Records reached as a plain page | 57 of 57 (the two blank reading volumes have no page) |
| Cross-links that land on the right object | 9 of 9 |
| Terminal keys answering | 12 of 12 |
| Page errors during the run | 0 |
| Made-up private GitHub events leaking a name, branch, message or link | 0 of 4 |
| Production build | passes, 31 static pages |
| Type check | clean |
| Room health | 121 painted textures, none lost or blank |
| Phone touch, reduced motion, tablet portrait | pass; room ready in 1.4–1.7 s |
| Journal stack logic | `ok: true` |

Verification status of the records: 32 checked against a primary record, 26 rest on the owner's statement, 1 (`smart`) still has an open question.

### Film and camera (fidelity pass)

| Measure | Before | After |
|---|---|---|
| Worst frame, real-time film | 833 ms | 67 ms |
| Main-thread cost of the Accept click | 772 ms headless, 340 ms headed | 2.9 ms, 3.6 ms |
| Worst brightness jump between frames | −39.5 | +13.4 |
| Film-to-room brightness gap | −6.59 | 0 |
| "Uasin Gishu" caption on screen | 0.23 s | 2.45 s |
| Peak tilt rate after the clouds | 139°/s | 33°/s in clear air |
| Focus move, peak speed over mean | 2.95× | 1.87× |
| Focus move, peak turn rate | 417°/s | 135°/s |
| Interrupted move, speed lost in one frame | 99.9% | 13% |
| Camera paths between views that pass through an object | — | 0 of 36 |

The "before" film figures were recorded on the dev server and the "after" on the production build, so the frame-time rows are not like for like. The film was not re-measured after the content work, which did not touch it.

---

## 5. What we struggled with

**Hiding problems instead of fixing them.** Contact-shadow decals, a shrunk space scene and cloud placed over a low-resolution map were all cover-ups. Each one removed exposed the next flaw. The work converged only once cover-ups were treated as bugs.

**Two descriptions of one room.** The first bake modelled the room separately in Blender and the two drifted. Baking the exported Three.js scene ended that.

**A film made of switches.** Layers turned on and off by position, and every switch was a visible pop. Most film work was replacing switches with gradual, physical changes.

**Code said fixed, screen said broken.** Stale bundles and a dead dev server produced "no change". The answer was a fixed routine: rebuild, capture, read pixels.

**Measuring in the embedded browser.** It suspends the tab for seconds at a time. The scripted harness replaced it.

**Reading a slow test as a hang.** The reachability run takes about seven minutes. Twice a log read too early looked like a stall. The run now logs each step and stops itself if one call takes over a minute.

**Site text that disagreed with its own sources.** Several claims on the old site did not match the repositories or the résumé. Each was checked against the primary record, never changed on a guess, and listed in `CONTENT_COVERAGE.md`.

**The content rules cut both ways.** No invented clutter is the right rule. It also means the room cannot be made to look lived-in with filler.

**The distance to the reference.** Felix's room is built from authored models with layered lightmaps. Ours is mostly primitives. Correct lighting and better hero props narrowed the gap; they did not close it.

---

## 6. Where each part stands

| Area | Status | Notes |
|---|---|---|
| Room lighting | Checked | Rebaked Nov 30; health check passes today |
| Arrival film | Measured Nov 30 – Dec 1 | Not re-measured since; weak opening (section 7.1) |
| Camera moves | Measured | Sweep clean, motion profile improved |
| Desk journals | Checked | All five opened and read by the test; stack logic tested |
| Shelf books | Checked for content | All ten open and read. The pull-out still uses a simpler shift than the journal stack |
| Note pad | Checked | On the desk when the view is at least 760 px wide and 1.25:1; otherwise a card over the picture |
| CRT terminal | Checked | Every record opens; long answers now start at the top of the screen. Type is 9 px |
| Television | Partly checked | Community and Playlists exercised. Games, Films, Football and Settings were not. Type is 7.5 px |
| Globe | Checked | Three pins, chapters and cross-links. It keeps turning with a story open, so the named place may face away |
| Telephone | Checked | Every directory line carries its link |
| Plain pages | Checked | All routes return their text; masthead, Work list and sitemap complete |
| Phone, tablet, reduced motion | Checked narrowly | Room loads and a journal opens in view; not a full pass |
| Sound | Not checked | Rain and wind are filtered noise, not recordings |
| Keyboard-only, screen reader | Not checked | The room carries a text index, a skip link and a "Text edition" link; no assistive-technology run was done |
| First-time visitor test | Not done | Needs a real person |
| Menu entries for TV, globe, window | Missing | Reachable by clicking the object only |

---

## 7. What can be improved

In order of how much each would move the result.

### 7.1 The opening of the film

The space leg is the weakest stretch. The blueprint's solar-system beat does not exist in the running film; an earlier comment records the planets as deliberately removed. It needs a decision on what the first six seconds should show.

### 7.2 Earth and cloud

- The Earth is a painted canvas. One brightness jump of 13.4 remains at the frame where it is dropped inside the cloud.
- Clouds are layered shader planes. The comparison against a ray-marched or pre-rendered segment was not done.

### 7.3 The remaining props

CRT glass and bezel, lamp, mug contact shadow, and the telephone directory covering the keypad were not touched in the fidelity pass. The small real things a desk has must come from you: a list or photos of what is on your desk.

### 7.4 The window and the land

The window shows a painted plate of hills; the film flies over a flat field with a hedgerow. They are not the same place. The ground is a painted tile and the trees are procedural silhouettes.

### 7.5 Interaction

- Bring the shelf books up to the journal stack model.
- Turn the globe to face the place whose story is open.
- Raise the television and terminal type size, or move the camera closer.
- Add menu entries for the TV, globe and window.
- Exercise the remaining TV channels.

### 7.6 Content

The open questions are listed per record in `CONTENT_COVERAGE.md`. The ones that change public claims are in section 9. Content with no source at all (AI Innovation Lab project write-ups, Elsie Bot, DirectEd, PLP, Cornell Blockchain contributions, Mang'u stories, elliptic-curve work, reading notes) is withheld until you supply it.

### 7.7 Sound, access and delivery

- Replace filtered noise with recorded rain and room tone.
- Run keyboard-only and screen-reader passes; do a full phone and tablet pass.
- Measure load on a real connection, cold and warm. Compress textures for the GPU.

### 7.8 Housekeeping

- `audit/work/` (136 MB) is intermediate captures and can be deleted.
- The Nov 23 prototype `index (1).html` (1 MB) is still in the root.
- `tools/legacy-desk-bake/` holds the old bake pipeline, which no longer ships.

---

## 8. Risk: none of this is committed

The last commit is `180f1d2 update resume`. The room, the registry, the tools, the docs and the audit evidence are untracked, and nineteen tracked files are modified. A stray `git clean`, a bad checkout or a disk fault would lose the work. No commit was made because the rule is not to without being asked. Say the word and it can go on a branch.

---

## 9. Decisions that are yours

### Design

| Decision | Why it matters |
|---|---|
| **The film's first six seconds** | Section 7.1. Restore a solar-system beat, shorten the stretch, or leave it. |
| **Reading pose** | Opening a volume now moves the camera over the desk. Earlier you asked for the pad to appear without recentring. Say if you want that back. |
| **Rain haze: keep, reduce or remove** | It is why the far field fades into the sky. It also softens the foliage, which sits close to "no effects to hide bad materials". |
| **Depth of field** | The blueprint lists a subtle depth of field on desktop. It was left out under the no-effects rule. The two conflict. |
| **More CC0 models and textures** | The desk already uses one CC0 wood. Extending this to props would raise quality quickly; the room would be less "made in code". |
| **Satellite imagery for the Earth** | The rule forbids photos in the flight. Public-domain NASA imagery may or may not be what the rule meant. |
| **Pre-rendered arrival** | The live film now lands cleanly, so the case is weaker; offline rendering would still allow real clouds and atmosphere. |
| **Commit** | Section 8. |

### Content

| Decision | Why it matters |
|---|---|
| **MandateGraph's "independent security audit"** | You are the repository's only contributor and no auditor is named, so the site calls it the project's own review. If someone else did it, name them. |
| **Rust and C++** | Both are used in the new projects but are not in your language list. |
| **Résumé PDF** | It says "AI Engineer", and its Noteleaf and Nestopia lines differ from the repositories. |
| **SMART dates** | The site says 2025; the symposium and article are April 2026. Give the start and end months. |
| **Uasin Gishu** | Named as home from your vision document only. Confirm the county should be named in public. |

---

## 10. What the reference does, and what we decided

The study of Felix's site (`docs/research/REA_REFERENCE_INVESTIGATION.md`) found plain Three.js with authored models, several layers of baked lighting mixed in the shader, camera frames computed per page with one eased move, screens painted to canvases, and a still image matched to the first live frame. None of it needs a different framework.

| Decision | Outcome |
|---|---|
| D1. One focus director for camera moves | Shipped; re-eased in the fidelity pass |
| D1b. Remove the doubled room shell after the film | Shipped |
| D2. Second UV set and a readable bake before any effects | Shipped as a full replacement of the bake pipeline |
| D3. Author the last approach segment | Shipped in the live film; handoff brightness gap is 0 |
| D4. Journal motion in the browser, then shelf parity | Journals done; shelf parity not done |
| D5. No engine or framework rewrite | Held |
| D6. Optional subtle depth of field | Not done; your decision (section 9) |

---

## 11. Resources to research

Grouped by the improvement they serve. Links were checked on Nov 30; four sites refused the automated check and are marked, though they are long-standing references.

### Rooms like this one, and how they were made

- [Bruno Simon, "My Room in 3D"](https://my-room-in-3d.vercel.app/) and its [source](https://github.com/brunosimon/my-room-in-3d). A Three.js room lit entirely by a Blender bake. The closest open example of our pipeline.
- [Three.js Journey](https://threejs-journey.com/). Paid course; its chapters on baking in Blender and realistic rendering cover exactly this workflow.
- [Henry Heffernan's portfolio](https://henryheffernan.com/). A desk with a working CRT, baked in Blender, with HTML on the screen.
- [felixrieseberg.com](https://felixrieseberg.com/). The quality bar. Study composition and focus moves, not assets.

### Baked lighting

- [Blender manual: render baking](https://docs.blender.org/manual/en/latest/render/cycles/baking.html).
- [xatlas](https://github.com/jpcy/xatlas). Lightmap UV charting and packing; would give tighter charts than ours.
- [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer). Path tracing of a Three.js scene in the browser. Useful for reference renders of our exact scene, and possibly for baking without Blender.
- [react-three-lightmap](https://github.com/pmndrs/react-three-lightmap). In-browser lightmap baking; worth reading for its approach even without React Three Fiber.
- Directional lightmaps (search "directional lightmaps" and "spherical harmonic lightmaps"). Our bake stores only brightness, so normal maps and speculars on baked surfaces get no directional light. This is the standard fix.

### Materials

- [Google Filament: physically based rendering](https://google.github.io/filament/Filament.html). The clearest written account of the material model Three.js uses.
- [Physically Based](https://physicallybased.info/). Measured values for real materials.
- [Poly Haven](https://polyhaven.com/) and [ambientCG](https://ambientcg.com/). CC0 textures, models and skies.
- [AgX](https://github.com/sobotka/AgX). The tone mapping the room uses; explains why highlights behave as they do.
- Real-Time Rendering, 4th edition, and its resource pages at realtimerendering.com (not auto-checked).
- learnopengl.com, PBR section (not auto-checked).

### Trees, grass and ground

- [ez-tree](https://github.com/dgreenheck/ez-tree). A procedural tree generator for Three.js with real branching and leaf cards.
- [Sapling Tree Gen](https://extensions.blender.org/add-ons/sapling-tree-gen/). Blender's tree generator, based on Weber and Penn's 1995 paper "Creation and Rendering of Realistic Trees".
- [GPU Gems 3, chapter 4: SpeedTree rendering](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering). How game foliage is lit and faded.
- [Procedural Grass in Ghost of Tsushima (GDC)](https://www.gdcvault.com/play/1027214/Advanced-Graphics-Summit-Procedural-Grass). Instanced blades, wind and level of detail.
- Inigo Quilez on [avoiding texture repetition](https://iquilezles.org/articles/texturerepetition/) and [fbm noise](https://iquilezles.org/articles/fbm/). Directly applicable to the field tile.

### Sky, atmosphere and cloud

- [Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique"](https://sebh.github.io/publications/egsr2020.pdf). The current standard for a physically based sky.
- [Bruneton, precomputed atmospheric scattering](https://ebruneton.github.io/precomputed_atmospheric_scattering/). Reference implementation with source.
- [The Real-time Volumetric Cloudscapes of Horizon Zero Dawn](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn). The foundation for ray-marched cloud.
- [Maxime Heckel, real-time cloudscapes with volumetric raymarching](https://blog.maximeheckel.com/posts/real-time-cloudscapes-with-volumetric-raymarching/). The same idea worked through in WebGL.

### Earth and geography

- [NASA Blue Marble](https://visibleearth.nasa.gov/collection/1484/blue-marble). Whole-Earth imagery.
- [Sentinel-2 cloudless](https://s2maps.eu/). High-resolution cloud-free mosaic; the licence differs by year, so check before use.
- [geoBoundaries](https://www.geoboundaries.org/) and [HDX Kenya boundaries](https://data.humdata.org/dataset/cod-ab-ken). County boundaries with clear attribution terms.
- Natural Earth, naturalearthdata.com (already in use; not auto-checked).

### Rain and glass

- [Sébastien Lagarde, "Observe rainy world"](https://seblagarde.wordpress.com/2012/12/10/observe-rainy-world/). A study of how wet surfaces actually look, before any shader.
- "Heartfelt" by Martijn Steinrucken on Shadertoy (shadertoy.com/view/ltffzl, not auto-checked). The well-known rain-on-glass shader.

### Camera and focus

- [Ryan Juckett, damped springs](https://www.ryanjuckett.com/damped-springs/) and [Daniel Holden, the spring roll-call](https://theorangeduck.com/page/spring-roll-call). The maths behind camera moves that settle without overshoot.
- [Theatre.js](https://www.theatrejs.com/). Timeline authoring for Three.js; an alternative to hand-written camera paths.
- [camera-controls](https://github.com/yomotsu/camera-controls). A mature camera rig; useful to read for touch handling.
- [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing). If depth of field is approved, this is the library to use.

### Sound

- [MDN: Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API). Gain buses and positioned sources.
- [Freesound](https://freesound.org/). Field recordings; each has its own licence.
- Recording the rain and the room yourself would be the most faithful to the rules.

### Access, delivery and testing

- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- [Next.js production checklist](https://nextjs.org/docs/app/guides/production-checklist).
- [KTX-Software](https://github.com/KhronosGroup/KTX-Software) and [glTF Transform](https://gltf-transform.dev/). GPU texture compression and asset optimisation.
- [web.dev on Interaction to Next Paint](https://web.dev/articles/inp). For the long tasks at the click and the handoff.
- Playwright (playwright.dev) with an image-diff library, for comparing captures against saved references.

---

## 12. How to run and check

```bash
npm run dev                              # http://localhost:3000
npx tsc --noEmit -p .                    # type check
node tools/test-journal-stack.mjs        # journal stack logic
node tools/content-coverage.mjs          # regenerate CONTENT_COVERAGE.md and public/llms.txt
```

The browser checks run against whatever is on port 3000. For results worth keeping, stop the dev server and use a production build (`npm run build && npm start`).

```bash
cd tools/verify
node health.mjs                          # textures and canvases
node paths.mjs audit/content/paths       # phone touch, reduced motion, tablet portrait
node content.mjs audit/content           # every record, in the room and as a page (about 7 minutes)
node content-shots.mjs audit/content/shots
```

To rebake after changing the shape of anything lit (the room must be running on port 3000):

```bash
node tools/verify/export-bake.mjs        # writes tools/bake/.cache/room-scene.json
/opt/homebrew/bin/blender -b -P tools/bake/bake-room.py -- tools/bake/.cache/room-scene.json --samples 128
```

Evidence is under `audit/`: `baseline/` and `after/` for the fidelity pass, `compare/` for side-by-side sheets, `content/` for the reachability result and screenshots, `captures/` and `nov29-final/` for the earlier work.
