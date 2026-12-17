# GRIFFINS LELGUT — IMMERSIVE PORTFOLIO
## Consolidated Vision, Research, Experience Design and Engineering Blueprint

**Edition:** November 27, 2026  
**Purpose:** Single planning and implementation source for the cinematic Sun-to-room arrival and interactive 3D portfolio  
**Status:** Design specification and technical proposal, **not** a claim that the production system has been built  

> **Current direction supersedes old implementation details:** The room must become a physically coherent 3D environment; camera movement must create real parallax; books must be inventory-driven; the arrival should be a cinematic followed by a frame-matched handoff; a grounded CRT chatbot and PS-inspired TV with accessible controls are in scope. If the older vision section below describes a 2D prototype or previous intro duration, treat the later engineering blueprint as the updated production proposal. Explicit user-requested placements, content and interaction intentions remain locked.

### Reading order

- **Parts I–XII:** Original consolidated visual vision, object inventory, narrative, small decorative details, asset requirements, and early prototype snapshot.
- **Parts XIII / §§29–44:** Production-grade implementation architecture, revised cinematic direction, physics-aware object systems, CRT chatbot, TV, HCI, test gates, risk management, and cited research.
- **Final Definition of Done:** What must be demonstrably true before considering the experience finished.

---

# GRIFFINS LELGUT — THE ROOM
## Master Portfolio Vision, Experience Design & Production Specification

**Document status:** Consolidated design vision and implementation brief  
**Updated:** November 23, 2026  
**Primary deliverable:** An immersive, cinematic, interactive portfolio at **griffinslelgut.vercel.app**  
**Current working artifact:** `griffins-room-demo/index.html`  
**Design rule:** *Everything belongs to one convincing room. Every interaction reveals something physically present there.*

---

## 0. How to read this specification

This is the **source-of-truth vision**, not a claim that every detail is already implemented. The instructions below combine the decisions made across the design conversation—including small positioning, animation, paper, camera, audio, typography, and content choices—with the current prototype's observable functionality.

- **LOCKED** = expressly requested, repeated, or settled. Do not casually replace it.
- **DESIRED / PRODUCTION TARGET** = required for the final experience but not necessarily fully built.
- **PROTOTYPE** = present in the current HTML in some form, sometimes as a perspective/2D approximation.
- **OPEN / REQUIRES ASSET** = needs actual material, licensing, confirmation, or a technical decision; never fabricate a personal fact.

An exact reconstruction of a real room, authentic geographic footage, and seamless 3D cinematography cannot be achieved by laying text or fake objects on a single static image. The current prototype is a useful interactive proof of concept; the final product may need actual 3D or layered depth, trackable camera animation, higher-resolution assets, and a real media pipeline.

---

# PART I — THE EXPERIENCE, NOT JUST A WEBSITE

## 1. Creative thesis

The portfolio must feel like **entering Griffins Lelgut's world**, not scrolling through another engineer's resume. It tells a story through a physical place: where he comes from, what he builds, how he thinks, what he researches, where he works, what he reads, what he enjoys, and how to contact him.

The user's desired feeling is the grounded, tactile, visually extraordinary experience of stepping into a real engineer's study: worn dark wood, believable objects, weight and depth, a working CRT, removable books, a functioning television, a globe, paper notes, an old phone, the sound of rain, and farmland outside a real window. The magic is not that the interface is flashy; the magic is that the room itself is the interface.

### Nonnegotiable design principles

1. **Room-first.** The environment remains continuous. Do not switch from a book into a generic full-screen app/page that makes visitors forget they are inside the room.
2. **Object-first navigation.** Physical artifacts lead to portfolio information. Navbar shortcuts perform the **same camera/object actions** as clicking those artifacts.
3. **Photoreal material credibility.** Wood has grain, old brass has patina, books have spines and thickness, paper has texture, screens show light and reflections, and rain behaves as though it is outside and on glass.
4. **Personal specificity.** Uasin Gishu farmland, Cornell, Chelsea/football, actual projects, authentic work, and real research. No arbitrary safari silhouettes, anonymous New York skyline, invented journeys, fabricated photographs, fake hobbies, or random filler.
5. **Spatial continuity.** Click → camera approaches object → object reacts **in the same room** → visitor reads/watches/plays → object closes/returns → camera backs out.
6. **Cinematic restraint.** The entrance is short and purposeful. No long, self-indulgent montage. No overblown movie-style soundtrack after entering the room.
7. **A high-quality default view.** Even without clicking, the room should look like a coherent, beautiful place a person could actually occupy.
8. **Accessibility and performance.** Skip, mute, keyboard access, reduced motion, readable content, mobile fallbacks, and smooth loading matter just as much as the hero visual.

### Reference inspirations

- [felixrieseberg.com](https://felixrieseberg.com/) — an immersive lived-in room; physical tapes, monitor, notes, and scene-based portfolio interaction.
- [gatere.site](https://gatere.site/) — interactive personal-world inspiration.
- [mustafahourani.com](https://mustafahourani.com/) — distinctive personal storytelling and immersive presentation.

**Do not clone these sites.** Borrow spatial realism, depth, tactile interaction, composition discipline, and production ambition; build an original identity rooted in Griffins' own story.

---

# PART II — ARRIVAL: “THE BIG LEAGUES ARE CALLING”

## 2. First interaction: the incoming call (LOCKED)

The visitor lands on a modern smartphone **incoming-call screen**. The caller is **THE BIG LEAGUES**. It should look like an actual incoming phone call—not a standard marketing splash screen.

- Visible **Accept** and **Decline** controls with clear tactile responses.
- A separate **Skip introduction** path for a visitor who wants immediate access.
- Accept triggers the cinematic. It does not send the visitor to another route or page.
- Decline/skip behavior should be deliberate and nonpunitive: the visitor may enter the room without watching the intro.
- A **Replay Intro** action remains accessible from the room so the film isn't a one-time-only experience.
- The phone rings only when allowed by browser/user settings; avoid unexpected audio or an inaccessible autoplay trap.
- The incoming smartphone is **not** the same object as the old wall phone inside the room. They have different purposes.

### Ideas considered and superseded

The earlier proposal was a sports celebration montage: Cole Palmer's cold celebration → Eden Hazard's knee slide → Lionel Messi with the World Cup. That was replaced by the **Sun-to-room light-ray journey**, which is better integrated into the room and avoids dependence on unlicensed sports footage. The football interest still belongs inside the room/TV rather than hijacking the entrance.

## 3. Locked cinematic journey

**Main story:** The call is answered; a ray of light leaves the Sun, travels through a convincing solar system, reaches Earth, focuses geographically on Africa → Kenya → Uasin Gishu, targets the western part of the county, descends through clouds and rain over farmland, enters through the room's open window, awakens the desk, and hands control over without an obvious edit.

**Intended duration:** Short: roughly **8–10 seconds** (the current prototype is ~9.6 seconds). Quality matters more than cramming too many obvious stages into too little time. Avoid a 25-second biography montage.

### Shot-by-shot production sequence

| Beat | Approximate timing | Camera/action | Essential visual rule |
|---|---:|---|---|
| Call accepted | 0.0–0.3 s | Phone interface responds, connection click | Immediate interaction feedback |
| Sun / inner solar system | ~0.3–2.2 s | Start with the Sun in a believable space setting; camera travels toward Earth; see orbital paths and a few intervening planets | **The ray must be visibly traced from the Sun toward Earth**, crossing the visual orbital lanes and passing planets; not a random glowing cursor |
| Earth approaches | ~2.0–4.2 s | Earth becomes the clear focal object, enlarging as the camera travels toward it | **Zoom the globe itself**. No giant screen-covering target reticle or fake floating focus point |
| Africa → Kenya | ~4.0–5.4 s | Globe rotates/orients toward Africa, then continues smoothly toward Kenya | Country boundaries appear accurately and progressively as scale permits; no abrupt replacement by a detached flat map card |
| Kenya → Uasin Gishu | ~5.2–6.7 s | Push closer to Kenya, revealing the **47 county boundaries** on the geographic surface; then highlight actual Uasin Gishu | County borders must be visible and accurate, with surrounding counties; Uasin Gishu must be identifiable, not a generic polygon |
| Western county target | ~6.4–7.0 s | The ray selects a point in the **western part of Uasin Gishu** | Keep the point **inside** the real county boundary; don't invent a precise family/home address |
| Atmosphere/cloud descent | ~6.8–8.1 s | The ray and camera descend through multiple cloud layers toward rolling, rainy highland farmland | Cinematic atmospheric depth/parallax; not flat bands painted across the canvas |
| Window approach and entry | ~8.0–9.2 s | Landscape resolves into the specific view seen through the study's window; rain droplets and frame acquire depth; viewpoint moves through the opening | The same ray persists. The camera must **pass through** the window, not crossfade abruptly into a new page |
| Room ignition/handoff | ~9.1–9.6 s | Warm ray reaches desk/CRT; subtle localized power-up glow; camera eases to the resting room composition | Match final cinematic view to actual interactive room; no full-screen white flash, no Enter Portfolio button |

Times are design targets, not hard-coded intervals for every renderer.

### Solar-system direction: specifics

- The opening should read as a **credible solar system**, not a school infographic: the Sun, dark space, starfield, plausible orbit lanes, Mercury/Venus/Earth in the journey, and other planets subtly in the environment as composition allows.
- An **animated luminous ray/path** should be visible as it travels from the Sun over/past orbits and planets before Earth. Its trajectory should have a coherent origin, progression, speed, and destination. Avoid flickering disconnected streaks.
- Orbital paths are spatial context, not scientific-looking clutter. Their spacing and planet arrangement may be artistically compressed for a sub-10-second narrative; avoid pretending the distances are to scale.
- Sun flare, atmospheric glow, speed, easing, color temperature, and parallax should feel physically inspired. Avoid neon comic-book effects.
- Once Earth becomes prominent, **do not replace it with a stack of floating continent/country/county maps**. Geographic detail should build on the globe as we approach.

### Geographic accuracy and geography assets

- **Africa:** show its true coastline and country borders, rather than a painted generic green landmass.
- **Kenya:** use its authentic country outline and position within East Africa.
- **Counties:** Kenya has **47 counties**. When the camera is sufficiently close, the county divisions must reveal with clear contrast and correct geometry. The visual standard is the user’s comparison: **“Just as Africa shows country boundaries, Kenya must show county boundaries.”**
- **Uasin Gishu:** use the real county outline; emphasize the selected western county area (not the center of the continent and not a random Kenya pin).
- **Local point:** use an illustrative target inside western Uasin Gishu unless a precise location is intentionally supplied later. Do not label it as a confirmed house location.
- Source and attribution: the prototype uses Natural Earth geometry and a locally bundled simplified county mesh adapted from [DebunkTech/kenya-map](https://github.com/DebunkTech/kenya-map), plus experiments with geoBoundaries. Production should retain source/license attributions and verify geometry accuracy.
- In offline/self-contained builds, **bundle the necessary county geometry**; do not depend solely on an external request that might return a Git LFS pointer or fail to load. Never replace missing boundaries with fabricated ones.
- For true high-detail visual quality, use appropriate Earth texture/satellite terrain and 3D projection/camera, not just colored flat polygons extruded into a circle.

### Clouds and rain: cinematic notes

The previous cloud effect looked bad because it resembled a few flat horizontal shapes laid over the scene. Instead:

- Cloud banks should have **depth**, variation, shadow, mist, and relative motion as the camera passes them.
- The ray remains perceivable through the atmosphere but becomes softer, scattered by moisture and partially occluded by clouds.
- At the first atmospheric layer: high-altitude, broad/cloudy horizon; then lower banks and mist; then the green farmland resolves.
- Rain becomes perceptible near the countryside and glass, rather than starting as arbitrary 2D scratches during orbital flight.
- The camera should not appear to teleport to a landscape screenshot.
- Use a cloud/depth asset, physically-inspired shader, actual aerial imagery, or layered video with matched movement. Avoid repeated identical cloud sprites.

### Window entry choreography: tiny details that matter

1. Approach from the **same countryside view already established** outside the portfolio room.
2. The open wooden casements come into view as the camera closes the last distance.
3. Give the physical frame thickness, perspective, and light occlusion; the frame edges must move relative to the background when the camera moves.
4. Rain droplets belong on the **glass**; the opened section of the window has a clear path. Do not unrealistically move through a closed sheet of glass.
5. The ray threads the opening and leaves a fleeting warm glint/reflection on the frame or sill.
6. The camera passes the near plane of the frame; the frame slides out of view naturally.
7. The room interior grows from the correct spatial direction. The camera decelerates toward the final hero composition.
8. Localized warm light reaches the **CRT/work area** and wakes it. No blinding global flash.
9. The intro's rain/wind naturally blends into the **same rain ambience** inside the interactive room.
10. The final rendered frame should closely match the room's first interactive frame: no perceptible snap in scale, angle, color, exposure, or object placement.

### Current prototype versus final target

The latest prototype implements a canvas animation, local county linework, a cloud image layer, and perspective-driven room-image reveal. It is **not yet a true photoreal 3D camera traveling through a physically modeled window**. The final production should upgrade that rather than misrepresent the prototype as finished visual realism.

---

# PART III — THE PHYSICAL ROOM

## 4. Single continuous room: composition (LOCKED)

The **desktop hero** is a wide cinematic shot of an ancient-feeling, highly detailed personal study, mixing antique woodwork and physical books with an old computer and a contemporary television.

**Canonical relative placement (viewer facing into the room):**

- **Left:** window over rainy Uasin Gishu farmland; vintage computer/work desk; CRT and keyboard; five work books/journals; globe positioned on/near this desk.
- **Center:** substantial **freestanding antique library/bookshelf**, visually separate from desks, with three purposeful rows.
- **Right of the library:** a **different desk/media cabinet** with a **modern flat-screen TV**, media console, and game controller. This is not the computer desk.
- **Wall:** real-feeling telephone next to the library/work area, hanging paper contact directory when opened, Chelsea flag/pennant, Cornell pennant, vintage map and restrained personal memorabilia.
- **Foreground:** chair, warm rug, notebook, pencils, optional leather and textiles, lamps, a naturally cluttered but curated lived-in atmosphere.

**Important history:** The TV desk was briefly placed on the wrong side; the corrected layout is **TV/controller to the right of the freestanding bookshelf**, with the computer desk on the left. Do not regress to a TV sitting on the left of the bookshelf or combine the two desks.

## 5. Architectural/material style

The bookshelf must have **ancient-library aesthetics**: richly carved upright columns, dark walnut/mahogany grain, weighty shelves, worn gilt edges, subtle warm recessed lights, antique bookbinding, brass details. It must be **freestanding**, not a floating wall of books or a generic UI grid.

The room should be cinematic and grounded, not an AI-generated collage of miscellaneous unrelated furniture.

Material details to uphold:

- Dark wood and worn varnish: grain direction and texture consistent with the shape.
- Brass: subtle patina and tiny specular highlights; avoid unrealistic chrome shine.
- Antique leather-bound books: legible spine embossing, different thicknesses, believable page blocks, slight wear, physical shelf contact.
- Desk: visible drawers, desk edge thickness, keyboard shadow, mouse cord/placement if stylistically appropriate.
- CRT: thick housing, subtle curved-glass glow, local reflected light, tactile keyboard, period-correct terminal style.
- Television: unmistakably **modern flat-screen**, not an old CRT television. Plausible screen glare and console details.
- Window: wooden casements, actual glass/wet surfaces, outdoor depth and different exposure from interior.
- Lamps: motivated warm tungsten pools, with room corners naturally falling darker.
- Chair/rug/fabric: worn textures, folds, realistic shadows and perspective.
- Do not fill spaces with random floating gadgets, fake brand logos, awkward typography, or impossible room geometry.

## 6. Uasin Gishu outside the window (LOCKED)

The outside scene is **rural Uasin Gishu, Kenya**: lush/patchwork green farmland, maize/crops, tilled red/brown soil, rolling highland slopes, trees, overcast layered clouds, and a distinctive countryside scale.

The user supplied a specific **open-window landscape reference** featuring fields, rolling hills, green crops, a broad view, leafy framing, and a flowerpot. **Use this as the scene's composition reference, while removing the houses visible outside.** Do not replace it with a generic safari savannah, city skyline, mountain postcard, or invented Kenyan house.

**Weather:** It should feel rainy. Some of the window panes have drops and streaks; cloudy light is cool outside while lamps are warm inside. Rain ambience is audible when enabled. The outdoors can have subtle natural motion—foliage, rain, shifting clouds—but must not look like a looping stock GIF pasted into the window.

**Production asset rule:** A visual derived from the reference is an artistic rendition, not proof of a particular real address or literal camera footage of Griffins' home. Real location footage may replace it later.

---

# PART IV — CONTENT AS OBJECTS

## 7. Freestanding library: three shelves only (LOCKED)

The bookshelf has **three deliberate content rows**:

| Physical row | Category | Contents | Character |
|---|---|---|---|
| Top | **Projects** | ORCA, Noteleaf, Nestopia, Town Simulator, StreamSwap | Main engineering work, five distinct physical books |
| Middle | **Research** | AI Debate, SMART Cornell | Two substantial research volumes, room to breathe |
| Bottom | **Reading** | Reading Journal, Poetry & Quotes, Field Notes | Smaller older books, notebooks, literature and reflection |

### Category marker placement — very important

**Projects / Research / Reading labels belong ON THE WOODEN HORIZONTAL SEPARATORS BETWEEN ROWS**, as modest physical labels or antique brass/paper stickers affixed to the shelf beam itself.

- They must **not** hover over the books.
- They must **not** be large detached banners, toolbar cards, or category headings in front of the shelf.
- They should follow shelf perspective and lighting; small serif or engraved lettering, with physical adhesive/rivets as appropriate.
- They should look like one can reach out and touch the wooden marker.
- Labels remain legible when the camera approaches the shelf.

### Projects: book-specific information

**ORCA — AI Agent Guardrail System**  
Policy Gate with denylist, prompt-injection guard, least-privilege allowlist, and human-approval interlock. Governance Gate with confidence + independent judge; freeze on disagreement. Show an evidence-backed architecture or diagram and explain why it was built, how it enforces agent safety, engineering decisions, and lessons.

**Noteleaf — Ambient AI Meeting Notetaker**  
Web Speech API live capture; actions/decisions/insights classification; Nemotron summaries; Fastify REST API (18 endpoints), httpOnly JWT and rotating refresh, Docker Compose. Include actual demo/screen captures if available, architecture, technical choices, and repository link where appropriate.

**Nestopia / RentMatch**  
FastAPI + PostgreSQL renter/landlord preference and matching service, daily top-three matches, auth/tokens, React dashboards, Celery/Redis background ranking jobs. Showcase the matching problem, jobs, service boundaries, data model, UI and tradeoffs.

**Town Simulator**  
Multi-agent virtual society with cooperation, resource scarcity, elections/impeachment, food distribution, rumor/gossip, incentives and reputation. Interesting metrics include standing, Gini, location entropy, Lorenz points, anomaly flags, and replay/strategy tradeoffs. Do not claim every experimental feature is production complete.

**StreamSwap**  
Client-side playlist migration across Spotify/Apple/YouTube/Tidal/Deezer, with ISRC matching and fuzzy fallback; designed to avoid a server holding user playlists. Describe API constraints, matching ambiguity, privacy, and UX.

**Explicit exclusions:** Do **not** place **CF_AI_Copilot** or **HealthSync** on the five-book main Projects shelf. Other smaller projects may be available through computer/archive/repository links but do not quietly expand the agreed shelf list.

### Research books

**AI Debate** — final CS 1998 scalable oversight project. Topic: debate with weak judges. Questions about whether debate and independent judgments improve a weak judge's ability to separate truth from persuasive false reasoning. Protocol and evaluation details can be summarized from verified artifacts; no fabricated accuracy numbers.

**SMART Cornell** — research/fieldwork and practical applications spanning development, humanitarian response and technology. Content may include Kenya field collaborations, CarbonWatch Kenya context, and relevant work with Professor Fridah Mubichi-Kut. Keep citations, outputs and roles accurate and current.

**Placement rule:** AI Debate and SMART Cornell belong under **Research**, not the Projects shelf or the five Work books on the desk.

### Reading books

1. **Reading Journal** — real books and personal takeaways, not fabricated reading habits.
2. **Poetry & Quotes** — Griffins' own poetry, selected quotes and annotations with accurate attribution and rights.
3. **Field Notes** — observations, research fragments, design sketches, and things learned in the field.

These are part of the personal identity, not another technical resume grid. If real content has not been supplied, show intentional placeholder states rather than inventing favorite books or personal journal entries.

## 8. Book mechanics: removal and reading (LOCKED)

When someone selects **any bookshelf book**:

1. Camera focuses on the relevant row while the room remains perceptible.
2. The selected book shifts/tilts outward, slides off the shelf, and rotates naturally in the direction of the visitor.
3. Its original shelf slot visibly becomes **empty**.
4. The book is **experienced as being opened and read from a notepad, journal, or paper pages**, with a physical paper/folio surface and tactile page treatment—not a generic centered white modal.
5. Content appears as real document content on the page: title, short narrative, concrete achievements, diagrams, sketches, screenshots, links, and page sections as relevant.
6. A visitor can turn pages/scroll the folio, follow links, and close it.
7. On closing, the book returns to the exact shelf position with a satisfying motion and the gap disappears.

Details: page corners, ruled or unruled paper according to category, a readable serif plus occasional handwritten annotations, realistic paper shadow on the background, small line drawings, and optional bookmark/tabs. A 3D book being “pulled” should not mean an arbitrary beige rectangle popping into the center of the browser.

## 9. Work desk and five employment journals (LOCKED)

The computer's wooden desk is distinct from the library. It must contain five neatly stacked physical work books/cassettes/notebooks with **outward-facing, readable spines** and faithful labels:

1. **LTSCT**
2. **CRAIIVE**
3. **Cornell AI Innovation Lab**
4. **Cornell INFO 1300 TA**
5. **Cornell Blockchain**

**AMRC is excluded** from the agreed visible five-stack arrangement. It may exist in a wider resume/archive if relevant, but not replace any of the five display spines without explicit change.

These books were intentionally **swapped to the globe’s earlier location on/near the computer desk**, with the **globe taking the books' previous position**, preserving a balanced two-object arrangement. Ensure that the globe and book pile do not occupy the same desk space or overlap the CRT.

Work-journal interactions parallel shelf books: click a spine, camera approaches, physical journal slides from the stack, then opens as a **notepad-style readable account**. Return it to its position on closing; the stack should visibly respond to removal rather than remain a frozen image.

Each work entry needs a truthful narrative, role/title, dates, location (when verified), key contributions, technologies, collaboration/impact, links/evidence and lessons. Do not invent resume metrics or institutional endorsements.

---

# PART V — DEVICES AND INTERACTION

## 10. Computer / CRT workstation (LOCKED)

On the **left work desk** sits an old-school CRT monitor with a working green-on-dark terminal, a period-appropriate keyboard and mouse, Cornell mug, writing tools, and the journals/globe arranged naturally nearby.

### Interaction

- Click computer or **ABOUT/WORK** navigation shortcut as appropriate → camera moves toward **the real CRT**.
- The content appears **within the monitor display**, not in a generic overlay covering the whole screen.
- Computer provides a browsable personal profile, resume/experience, project/research indices and an editable/local workspace. Actual code/terminal behavior should be coherent; no fake commands that do nothing.
- Example visual: directory listing of `projects/`, `research/`, `reading/`, `notes/`, `scripts/`, `portfolio/`, appropriate to the site's environment.
- The monitor can eventually host **Griffins.AI**: a grounded assistant about Griffins' verified experience, projects and skills. Do not make unsupported claims or fabricate answers; show sources/links, failure cases, and privacy constraints.
- Real keyboard input and accessible focus/escape behavior; terminal should not steal page-wide shortcuts when inactive.
- Camera returns smoothly to the room when the monitor is closed.

### Resume concept

The desk/CRT is a natural home for a professionally formatted resume, downloadable PDF, chronology, specific technologies, GitHub and portfolio links. Avoid turning the terminal into a CV poster with tiny unreadable text.

## 11. Modern flatscreen television and gaming desk (LOCKED)

A **separate wooden TV cabinet/desk on the right side of the antique library** holds a **modern flat-screen TV** and a physical game controller used like a remote. The screen says **GriffinsTV** and behaves like a little entertainment system **inside the actual panel**.

Suggested/established channels:

- Home / Continue Watching
- Games / puzzle room
- Films / original short film
- Football / Chelsea and meaningful moments
- Playlists / music-related interests
- Settings / picture and audio where useful

**Controller interaction:** moving through channels and selections; click or keyboard input should be mapped meaningfully. The remote is not just decorative. Actual TV content stays framed by the television screen.

### Film channel requirements

The film should be **active and interactive**:

- Play/pause, replay, seek/timeline, skip backward/forward and mute/unmute.
- Chapter markers when useful.
- A remembered playback position across switching channels, without leaving ghost audio running.
- Fullscreen **when the visitor requests it**, with a clear route back into the room; screen-first behavior remains the default.
- Keyboard/controller shortcuts that don't conflict with other room interactions.
- Optional volume ducking of rain/room ambience during film playback.
- A working embedded original reel can act as a placeholder until actual licensed/original footage is supplied.

**Licensing:** Do not embed Cole Palmer, Eden Hazard, Messi, Chelsea broadcast clips, commercial songs or other copyrighted material without rights. Their names or externally linked public content can be used appropriately, but the site must not pretend a broadcast reel is already licensed.

### Games

A real playable small game, such as the current sliding-number puzzle, inside the screen. It needs coherent controls and a reset/replay path; no fake “game” screenshot.

## 12. The old telephone and paper directory (LOCKED)

Separate from the intro's smartphone, there is a **physical old-fashioned red/brown wall-mounted telephone** near the library/work area.

- Clicking the phone makes a **paper directory drop down** from a rod/hook/rail attached to the room. The paper should visibly hang with clips/binder rings, not appear like a generic modal.
- Clicking the **same phone a second time** makes the directory retract/disappear.
- Optional: handset nudge, subtle phone click, cord motion and paper swing.
- Camera should move slightly toward the phone, keeping surrounding room visible.
- Directory should have aged/cream/yellow lined paper with readable labels, icons and actual clickable channels:
  - GitHub: **github.com/Griffins2005**
  - LinkedIn: verify current canonical personal profile URL before shipping
  - Email: **griffinstanui14@gmail.com**
  - Portfolio: **griffinslelgut.vercel.app**
  - Resume link: show only when a current resume file/URL is actually provided
  - Optional Cornell network/calendar/mentorship links **only with the right content and privacy permissions**
- External links should work. Mail should open an email compose action. Don't expose personal third-party contact details without authorization.

## 13. The globe: spin, illumination, and hanging legend (LOCKED)

The work desk has a physical-looking globe with brass stand and axis. Its purpose is to explore **real personal/geographic ties**.

- **Drag to spin** freely in either horizontal direction; reasonable vertical tilt, inertia and damping desirable.
- The land, borders, water and stand must feel like a globe, not a flat map masquerading as a sphere.
- **Only locations with an actual story have illuminated points.** No uniform “all countries have a glowing dot” gimmick.
- Clicking a lit location opens a **hanging legend/paper note** on the wall/rail, not a separate page or generic bottom drawer.
- Clicking the **globe again** toggles the legend closed; an explicit close control may help accessibility.
- The hanging note uses natural paper and clip motion; globe remains visible/spinnable, and the camera stays in the room.
- Current story candidates:
  - **Uasin Gishu, Kenya** — home, rural upbringing, roots and early community service.
  - **Ithaca, New York** — Cornell, Information Science, teaching and research.
  - **Nairobi, Kenya** — **only if content is factually supported as a relevant connection**; do not imply an undocumented home or extended stay.
- Other places are added only with actual stories and permission. A place is not a visited destination simply because it appears on a globe.
- Where available, replace generic “where it began” content with genuine anecdotes, photos, project evidence, and accurate captions.

**Globe and intro are related but not identical:** the interactive desk globe spins and reveals stories; the cosmic Earth in the entrance is a camera-travel geography sequence. Reuse geographic accuracy principles but not necessarily the same simplified rendering.

## 14. Personal artifacts and identity details

The room should disclose personality without turning into a cluttered personality quiz:

- **Chelsea** pennant/football affiliation on right wall; football content inside TV, potentially a football as a physical artifact.
- **Cornell** pennant and mug, consistent with the school story and work.
- **Physical world map** as wall décor; not competing with the interactive globe.
- Personal **photo album**: only real/authorized personal photos, with meaningful dates/captions.
- **Sketchbook/drawings** and rough engineering diagrams, not generic fake “creative genius” scribbles.
- **Poetry and quotations**, correctly attributed and ideally grounded in actual reading or writing.
- Authentic books/field notes as reflection and learning artifacts.
- Keep small photos, memorabilia, notes and decorations physically plausible and subordinate to the main layout.

---

# PART VI — CAMERA, NAVIGATION, AND INTERACTION LANGUAGE

## 15. Camera behavior (critical)

The visitor must not feel that clicking “Projects” redirects them to a “Projects page.” Clicking physically navigates within the room.

**Canonical pattern:**

`resting room → click/nav target → cinematic dolly/pan/zoom toward the real item → object reacts/opened → interaction → reverse action → return to resting room`

- Camera target position must align with the actual object's screen coordinates/3D position.
- Each object has a distinct, curated focus angle; don't use one generic zoom function that crops out everything unpredictably.
- Leave environmental context visible around an opened artifact. Background may darken subtly, blur with depth of field, or shift exposure, but must remain recognizable.
- Timing feels responsive, not laboriously slow; easing should imply physical camera mass.
- On book open: move toward bookshelf or desk and present the opened journal/folio in front of that place.
- On TV or computer: zoom toward the display and use the display's own interaction, not an unrelated floating panel.
- On phone/globe: approach and reveal hanging paper; repeat click reverses.
- On window: approach the view and the meaning of home; do not leave the room.
- Return action: Back to Room / ESC and clicking the current toggle as appropriate. Reversal should preserve mental context.
- All hit targets need coherent hover/focus feedback; avoid giant invisible click rectangles that select the wrong object.
- Account for responsive aspect ratios and the possibility of foreground objects occluding each other.

## 16. Navigation (LOCKED)

The title is **GRIFFINS LELGUT**, not “Griffins' Room” or “Griffin's Room.”

**There is exactly ONE top navigation bar.** Do not show duplicated top navs or two competing sets of screen-wide page tabs.

Nav examples: **ABOUT · WORK · PROJECTS · RESEARCH · READING · CONTACT**. Their behavior is not standard route navigation:

- ABOUT → profile/CRT or a physical personal note within the room.
- WORK → camera to work journal stack.
- PROJECTS → camera to library Projects row.
- RESEARCH → camera to library Research row.
- READING → camera to library Reading row.
- CONTACT → telephone and directory.

The navbar must **invoke the same interaction** as clicking the corresponding physical object, including returning/closing behavior where logical. The current prototype has a separate lightweight bottom quick-access dock; this should remain optional and not constitute a second full navigation bar. If it adds clutter, remove it rather than duplicating the header.

---

# PART VII — SOUND AND MOTION

## 17. Layered ambient soundscape (DESIRED)

Sound should make visitors feel the space rather than assault them with a video soundtrack. In the production sound mix, treat audio as separate **opt-in adjustable channels**:

| Channel | Example audio | Interaction notes |
|---|---|---|
| Rain | Drops on glass, distant rainfall, a few roof/ledge ticks | Calm continuous exterior bed; positioned toward window |
| Farm outdoors | Occasional birds, gentle wind/foliage, distant countryside life | Subtle; not an unrealistic tropical jungle or constant loud crickets |
| Room interior | Low room tone, warm wooden room air, slight computer hum | Quiet, nearly subconscious |
| TV/game | Film sound, remote clicks, puzzle confirmations | Can momentarily duck other sounds |
| Object Foley | Book slides, paper flips, brass ticks, keyboard, phone handset, controller | Localized, short, never repeated in an annoying loop |
| Intro | Call accept tone, cosmic swell, descent whoosh, wind/rain, CRT ignition | Narratively connected to environment; resolves into room ambience |

### Controls

- Default obeys browser autoplay policy; audible playback should require meaningful user action/consent.
- A compact, physically plausible sound control or small UI control; accessible global volume.
- Prefer individual rain/farm/room/TV controls in the final implementation; the current prototype's rain volume is a simplified starting point.
- Persistent mute within session; don't unexpectedly restart loud audio when changing object views.
- The visual room should continue functioning entirely in silence.
- Avoid copyrighted commercial background tracks unless licensed. Prefer original compositions/audio or appropriately licensed real recordings.
- When film plays, adjust room ambience naturally; when paused/exited, restore previous state.

## 18. Motion design details

- Intro camera: purposeful acceleration, gentle orbital camera rotation, strong approach, subtle landing.
- Solar ray: continuous visible origin-to-destination trajectory, warm but not cartoon neon.
- Earth: globe rotation, atmosphere, realistic shadows and increasing geography detail.
- County border reveal: crisp, anti-aliased, progressive, with Uasin Gishu glow controlled; don't drown the scene in labels.
- Clouds: physical parallax layers, haze and light scattering, not flat horizontal streaks.
- Window: glass/rain/dust/frames at different depths with natural occlusion.
- Room: lamplight flicker only if extremely subtle; plants/rain do not jitter.
- Shelf books: pull, rotate, expose shelf gap, open folio; reverse accurately.
- Work journals: lift/slip from stack; physical impact/audio cue; close/re-stack.
- Directory/legend: drop from real hook/rod, sway once, settle, retract.
- Globe: smoothly rotating mass with inertia; precise pin picking.
- Computer: CRT bloom/scan texture optional but text must be readable.
- TV: panel light/reactivity; no generic unrelated popup after selection.

---

# PART VIII — CONTENT, HONESTY, AND WRITING

## 19. Information hierarchy

A visitor should learn the following within a few interactions:

1. **Who:** Griffins Lelgut, Kenyan-born Cornell Information Science student and software/AI-focused builder.
2. **Origin:** rural Uasin Gishu; an authentic story that helps explain the perspective behind the work.
3. **Proof of engineering:** five projects with clear problems, methods, actual outcomes and links.
4. **Research interests:** scalable oversight, applied AI, development/humanitarian technology.
5. **Experience:** five work journals with specific, verifiable contributions.
6. **Personhood:** reading, poetry/quotes, football, photographs, place, community.
7. **Next action:** contact, GitHub, resume, LinkedIn or ongoing work without friction.

### Tone of voice

Confident and precise; a technically credible engineer with a story, not an overproduced “tech visionary” caricature. Avoid generic inspirational slogans, inflated metrics, invented first-person claims, and long paragraphs in tiny screen text. Show architecture, constraints, debugging decisions and outcomes.

### Portfolio evidence standards

- Every project should be backed by actual source, demo, screenshots or real work description.
- Every work journal needs checked dates/titles and sensible confidentiality boundaries.
- Every research result must distinguish hypotheses, experiments, partial work and verified findings.
- Never invent videos or photos representing the user's real life.
- Respect collaborators and institutional branding; avoid presenting team work as a solo accomplishment.
- Avoid exposing private repository content, stakeholder materials, secret keys, personal records, or identifiable third-party data.

---

# PART IX — TECHNICAL PRODUCTION APPROACH

## 20. Why the current image-based prototype has a ceiling

The current room scene is represented mainly by a photorealistic image with layered interactive hitboxes/overlays. It demonstrates design and object pathways, but the illusion can break:

- The camera can pan/zoom a background, but it cannot reveal unseen sides of physical furniture.
- Moving a book that is still visibly embedded in a static picture can create a double-image unless the original is occluded/redrawn.
- A static photo has no true window parallax, volumetric cloud physics, or object-level shadow change.
- A canvas globe and 2D composited county lines are not equivalent to a fully textured 3D Earth.
- Responsive aspect ratio changes may shift clickable hitboxes away from the photographed object.

**The final production should solve these structurally**, rather than stacking more generic overlays or claiming photorealism based on images alone.

## 21. Recommended architecture (production proposal; not a claim of implementation)

- **App:** React + TypeScript, appropriate bundler and routing only where actually needed. The homepage's interactive experience should stay one in-scene world.
- **3D scene:** Three.js / React Three Fiber or equivalent, with baked/lightmapped surfaces and carefully controlled camera rigs. A hybrid scene may keep photographic plates for distant window views but needs real near-field geometry for books, desk, phone, TV, globe, and window frame.
- **Geographic intro:** high-quality sphere/texture, geographic coordinate projection, validated county mesh, perhaps a specialized globe renderer. Transition from geospatial camera to authored local scene via calibrated camera path.
- **County data:** bundlable/attributed lightweight GeoJSON/TopoJSON, with 47-county completeness test and specifically verified Uasin Gishu polygon.
- **Clouds:** layered footage or 3D volumetric cloud approximation with actual depth and haze; optimize for a short high-quality sequence.
- **Room asset pipeline:** Blender/GLTF or similarly reusable physically based models; real photo reference; careful textures, atlases and optimization.
- **Screen UIs:** rendered onto screen surfaces or precisely composited within tracked monitor coordinates. Functional React UI inside actual CRT/TV screen regions.
- **State:** one source of truth for camera target, open object, selected book, globe position, directory visibility, TV channel, current film position, and audio channels.
- **Media:** local/streamed original assets with licensing and poster fallbacks; avoid huge base64 blobs in the production HTML.
- **Audio:** Web Audio spatial effects or equivalent; master bus and individual channel gain nodes.
- **Content model:** data-driven project/work/research items with real links and statuses, while preserving physical fixed book count/position.
- **Testing:** real browsers, including touch, reduced-motion mode and different screen sizes.

### One state machine to avoid inconsistent behavior

Potential states: `CALL`, `INTRO`, `ROOM_IDLE`, `FOCUS_BOOKS`, `READING_BOOK`, `FOCUS_WORK`, `READING_JOURNAL`, `FOCUS_CRT`, `FOCUS_TV`, `FOCUS_PHONE`, `DIRECTORY_OPEN`, `FOCUS_GLOBE`, `LEGEND_OPEN`, `FOCUS_WINDOW`.

Transitions need to clean up the previous object and media: returning a book, pausing TV film, closing another paper note, resetting keyboard focus, and restoring camera framing. Avoid multiple overlays persisting accidentally after switching areas.

## 22. Responsiveness, accessibility, and graceful degradation

- Desktop: most immersive composition, subtle depth of field, interactive 3D camera.
- Tablet/mobile: redesigned camera targets and touch hit zones. If the full 3D room becomes unusable, retain the same objects/meaning through an accessible compact scene view—not a broken desktop crop.
- Keyboard: Tab reachability, visible focus, Enter/Space activate, Escape return, accessible channel controls, sensible shortcuts.
- Screen readers: descriptive labels and parallel accessible text for the meaningful portfolio content, not only hot spots on a canvas.
- Reduced motion: skip/reduce camera pushes, flashing, fast orbital travel, and large animated changes.
- Photosensitive users: no harsh flashes.
- Audio: mute and caption equivalents where applicable.
- Motion skip: intro can always be bypassed, and core content accessible without replaying.
- Low-performance devices: quality presets, conservative draw calls, optimized textures, and static/2D fallback.
- Loading: show a deliberate lightweight entrance rather than blank screens. Assets may stream progressively without hiding all content.
- Text readability: clear screen typography and accessible contrast; optional expanded reading mode is allowed if it preserves context.

---

# PART X — EXACT ACCEPTANCE CRITERIA

## 23. Intro quality gate

- [ ] Caller ID shows **THE BIG LEAGUES** with usable Accept/Decline/Skip.
- [ ] Starts at Sun, with visible planets/orbit lanes.
- [ ] A continuous visible sun ray travels from the Sun toward Earth.
- [ ] Earth stays the primary object during geographic zoom; no detached full-screen flat maps.
- [ ] Africa’s countries show accurate geographic boundaries at an appropriate scale.
- [ ] Kenya’s outline and **all 47 county boundaries** appear clearly in the Kenya zoom, including in offline fallback.
- [ ] Uasin Gishu's real boundary highlights and the western internal target is placed inside it.
- [ ] The **same ray** remains visually coherent from Sun through county, clouds and window.
- [ ] Cloud transition has convincing parallax/depth and matching scenery.
- [ ] Camera enters through the **actual opening**, frame moves past the viewpoint, rain stays tied to glass.
- [ ] Final frame matches interactive room camera/composition without a visible jump.
- [ ] Computer ignition is localized, not a full-screen white flash.
- [ ] Intro is short, skippable, replayable, and works without audio.

## 24. Room quality gate

- [ ] Header reads **GRIFFINS LELGUT**.
- [ ] One top navbar. No duplicated navbar.
- [ ] Window left: user-supplied Uasin Gishu farmland composition, houses removed, rain/overcast atmosphere.
- [ ] Left desk: CRT workstation, five work journals, globe, credible small objects.
- [ ] Center: freestanding, ornate, old-library bookshelf.
- [ ] Right of bookshelf: separate modern flatscreen TV desk and working controller.
- [ ] Projects/Research/Reading labels are **on wooden horizontal separators**, not hovering above books.
- [ ] Projects shelf exactly ORCA, Noteleaf, Nestopia, Town Simulator, StreamSwap.
- [ ] Research exactly AI Debate and SMART Cornell in its main row.
- [ ] Reading row includes Reading Journal, Poetry & Quotes, Field Notes.
- [ ] CF_AI_Copilot and HealthSync absent from main projects shelf.
- [ ] Work stack exactly LTSCT, CRAIIVE, Cornell AI Innovation Lab, Cornell INFO 1300 TA, Cornell Blockchain; AMRC absent from visible stack.
- [ ] Clicking each shelf/work book creates physical removal and notepad-style reading; item returns on close.
- [ ] Phone toggles hanging paper directory, with working links.
- [ ] Globe spins, illuminates only real story markers, toggles hanging legend.
- [ ] CRT works as an in-screen interactive terminal/profile.
- [ ] TV works as an in-screen channel-based system; film and games are interactive.
- [ ] Navbar activates same object/camera actions as physical click.
- [ ] Camera shifts within the room; no unwanted route/page feeling.
- [ ] Room can be entered/explored without sound and with accessible controls.

## 25. What **not** to regress to

- No footballer-montage intro replacing the Sun ray.
- No oversized “focus point” covering the Earth.
- No separate Africa/Kenya/Uasin Gishu map *pages/cards* interrupting the globe zoom.
- No fake generic Kenya county boundaries.
- No thin, unreadable county mesh that vanishes when offline.
- No cartoon clouds or instant cut from a cloud overlay to a room image.
- No ray that stops before the window.
- No generic city, safari scene, or houses in the specified outside reference.
- No antique CRT television in place of the modern flat-screen TV.
- No combining TV and computer into one desk.
- No left-of-library TV desk; it belongs **right of the library**.
- No shelf category labels floating over book spines.
- No full-screen generic web modals as the default object behavior.
- No second top navigation bar.
- No incorrect branding “Griffins' Room” as the site identity.
- No invented personal photographs, jobs, geographic visits, results or metrics.
- No pretending unlicensed football footage is embedded.
- No promises of true 3D/camera continuity when only a photograph is moving.

---

# PART XI — IMPLEMENTATION ROADMAP

## 26. Priority order (to reach the promised experience)

### P0 — Realism and spatial correctness before extra features

1. **Lock the room geometry/layout** and art direction with precise object positions, scale and lighting.
2. **Build a real near-field scene** with 3D window frame/desk/shelf/books/globe/phone/TV (or an equivalent layered depth setup that genuinely supports the motions).
3. **Rebuild the intro camera/atmosphere** to move continuously from globe → county → volumetric cloud → farmland/window → interior, with coherent sun ray and no transition seam.
4. **Validate county geometry at all zoom scales**: all 47 borders clear, Uasin Gishu selected and western target verified.
5. **Match last intro camera to resting room camera**; eliminate the final positional jump.

### P1 — Perfect six main object experiences

6. Shelf book removal/open notepad/return.
7. Desk work journal removal/open notepad/return.
8. Spinnable realistic globe with lit points and physical hanging legend.
9. Phone with toggleable hanging directory.
10. Functioning CRT screen and functional TV/controller/film/game interfaces.
11. Shared camera/navigation state, consistent close/reverse behavior.

### P2 — Richness and polish

12. Real project demos, diagrams, repository links, and full verified story content.
13. Original/authorized photo album, actual quotes/poems/field notes.
14. Spatialized rain/farm/room/media audio and Foley.
15. Refined typography, physical bookmarks, object shadows, reflections, raindrops, plant movement.
16. Accessibility, responsive redesign and performance tuning.
17. Film/TV content, tasteful football media and original sound work.

**Strategic warning:** Adding more clickable trinkets while the Earth/geography, window entry and physical books still feel fake is counterproductive. The sense of place is the product. Fix that first.

---

# PART XII — ASSET AND FACT CHECKLIST

## 27. Assets required for a genuinely final build

| Asset or data | Required role | Current state / constraint |
|---|---|---|
| Window reference from user | Composition: rural highland farmland, remove houses | Provided earlier in conversation; preserve as art reference |
| Accurate globe imagery | Realistic Earth at multiple scales | Existing canvas geography is a prototype; production-quality textures remain needed |
| Africa/country boundaries | Geographic zoom | Geographic geometry available in prototype |
| Kenya 47 county boundaries | Clearly visible internal borders on globe | Simplified compact mesh available in latest prototype; verify and credit source |
| Uasin Gishu boundary/target | Western-county focus | Actual county polygon can be determined from boundary data; exact home point not known |
| Cloud imagery/3D depth | Atmospheric descent | Prototype aerial cloud image is an approximation; production motion/depth needed |
| Room 3D models and textures | Actual camera/object depth | Not supplied as a full 3D scene yet |
| Original ambient audio | Rain, farm, room, object Foley | Current synthesis is prototype; authorized field recording or licensed assets needed |
| Project screenshots, demos, repos | Actual project folios | Need asset-by-asset verification |
| Job details and resume PDF | Work books and CRT | Names known; current titles/dates/link to exact resume should be verified |
| Research artifacts | AI Debate / SMART Cornell | Requires accurate summaries, repositories/papers where shareable |
| User photos, journals, poetry | Personal album and reading shelf | Do not invent; require supplied/authorized material |
| Football film/game footage | TV channel | Needs rights or original creations; otherwise links/placeholder UI only |
| LinkedIn and public contacts | Phone directory | Confirm active canonical URLs before deployment |

## 28. Suggested technical QA scenarios

1. **Fresh desktop:** accept call; watch all stages; no missing county geometry; inspect last-frame match.
2. **Offline:** page still shows correct Kenya county mesh; room and content remain usable where possible.
3. **Skip immediately:** no background audio lingering; room visible and clickable.
4. **Skip at cloud stage:** no stuck dark overlay; camera resets correctly.
5. **Replay intro after reading book:** returns book before replay, no duplicate sound/animation state.
6. **Shelf:** remove one book → shelf gap → read → return → exact placement restored.
7. **Work stack:** remove each of five in turn; correct title and content; no overlap with globe.
8. **Phone:** click open, click again close; links accessible; camera consistent.
9. **Globe:** spin; only story dots light up; select Uasin Gishu; legend appears; repeat click closes.
10. **Nav:** every nav entry focuses the same object as a physical click.
11. **TV:** play video, seek, mute, change channel, return; no ghost audio.
12. **CRT:** type terminal command, follow real links, ESC/return; monitor stays anchored.
13. **Mobile portrait and tablet landscape:** all main paths discoverable; no cropped-only interface.
14. **Reduced motion and muted audio:** complete usable site without forced intense animation.
15. **Screen reader/keyboard-only:** each meaningful object has a label and accessible content equivalent.

---

# APPENDIX A — CURRENT PROTOTYPE SNAPSHOT

The `index.html` inspected on November 23, 2026 contains:

- Title: **Griffins Lelgut — Interactive Portfolio**.
- A smartphone incoming call for **THE BIG LEAGUES**, with accept/decline/skip.
- A ~**9.6-second** Sun-to-Earth-to-window introduction, animated with canvas and layered imagery; replay and skip affordances.
- Geographic geometry for African countries, Kenya and locally embedded county borders, plus a highlighted Uasin Gishu approach.
- One room background image, interactive physical-object hotspots, a shared camera focus effect and one top navigation.
- The five project books, two research books and three reading topics listed above.
- Five desk work journals, phone contacts, globe markers, CRT and TV interfaces.
- Film playback controls, channel switching and a small puzzle on the TV.
- Basic ambient-rain controls.

**Known gap:** It remains a hybrid 2D/perspective proof of concept. A true scene-space camera, genuine depth and object manipulation, advanced sound channels, verified full content, and fully realistic window/solar footage remain production tasks.

---

# APPENDIX B — ONE-PARAGRAPH BRIEF FOR A DESIGNER OR ENGINEER

> Build **GRIFFINS LELGUT**, an immersive photoreal personal portfolio that lives entirely inside a warm, antique Kenyan engineer's study. Visitors first receive an incoming call from **THE BIG LEAGUES**. On accepting, a luminous ray travels from the Sun past orbital paths and planets to a realistic Earth, where the camera continuously zooms through Africa's countries, Kenya's 47 counties and the western part of Uasin Gishu. It descends through layered rain clouds over rural farmland and flies through a real open window into the same interactive room, waking the CRT computer. The wide room has a rainy Uasin Gishu window and separate work desk on the left, a freestanding carved antique bookshelf with three rows and small category labels affixed to wooden separators at center, and a distinct modern flat-screen TV/game-controller desk on the right. Every book and work journal pulls out physically and becomes a readable notepad; the old phone drops a hanging contact directory; the brass globe spins, lights only story locations and reveals a hanging legend; the CRT and TV work inside their actual screens. A single top navbar invokes exactly the same in-room camera movements. Use authentic projects, verified experiences and research, carefully restrained ambient rain/farm/room sounds, real materials, coherent lighting, accurate geography and tactile interactions. Never make visitors feel they've navigated to a generic webpage or filled the room with disconnected AI-generated decorations.

---

**Final standard:** The portfolio is successful when a visitor remembers **the room, the journey to it, and the real engineer behind it**—and can meaningfully explore the work without the illusion falling apart.

---

# PART XIII — INTEGRATED RESEARCH & PRODUCTION ENGINEERING BLUEPRINT

**Research synthesis:** November 27, 2026  
**Applies to:** the above Master Vision and all subsequent requirements, including the critique of photographic room camera movement.  
**Authority convention:** **[LOCKED]** is an explicit user direction; **[PROPOSAL]** is recommended implementation; **[TO VALIDATE]** requires proof; **[NOT IMPLEMENTED]** means not established as working in the production-quality build.

## 29. Executive recommendation and architectural decision record

### 29.1 What was missing

Earlier efforts optimized static image quality independently of movement, interaction, and geometry. That produced a strong resting room but a weak system: the entire photograph tilted, a hovering notepad lacked a physical anchor, an invisible rectangle replaced a removed book, the globe appeared twice, solar objects were disconnected canvas illustrations, and the Kenya-to-window handoff substituted an image instead of flying through physical space. These are not cosmetic defects. They result from four architectural problems:

1. **No shared world model:** the camera, physical props, screens, and notes were unrelated coordinate systems or layers.
2. **No authoritative object state:** removing a book changed visual coverage instead of physical inventory and layout.
3. **No cinematography specification:** the Sun, Earth, county overlays, clouds, and room were separate presentations with no guaranteed camera continuity.
4. **No task-oriented interface contract:** interactions were animated, but system status, recovery, focus, accessibility, and progressive disclosure were not consistently designed.

The remedy is to build a believable **place** and an understandable **interaction system**, then connect them with a directed cinematic. The resting room, current factual content, terminal aesthetic, and legal-pad material language are valuable prototypes; they do not prove 3D depth or cinematic realism.

### 29.2 Decision records

| ADR | Decision | Reason | Tradeoff | Status |
|---|---|---|---|---|
| ADR-01 | Separate **pre-rendered cinematic** from **interactive real-time 3D room**; match frames at the seam. | Film-quality geography/volumetrics and web-friendly room frame rates require different optimizations. | Seam alignment needs rigorous production discipline. | PROPOSED |
| ADR-02 | React + TypeScript + React Three Fiber for scene graph and UI; glTF/GLB assets from Blender. | Distinct transforms, composable interaction, asset tooling. | Asset creation effort is substantial. | PROPOSED |
| ADR-03 | The real room replaces the 2D background; the old image is art-direction reference. | Genuine parallax and occlusion are otherwise impossible. | Reconstructing convincing materials and composition takes work. | REQUIRED FOR GOAL |
| ADR-04 | State machines plus inventory geometry solver for books, phone, globe, TV, camera. | Explicit transitions, recoverability, no duplicated props. | More up-front modeling. | PROPOSED |
| ADR-05 | The chatbot retrieves structured verified facts and exposes read-only scene actions. | Prevents fabricated achievements and makes computer genuinely useful. | Backend cost, rate limits, evaluation. | PROPOSED |
| ADR-06 | TV adopts familiar game-console information architecture without copying Sony IP. | Familiar mapping and low learning cost. | Requires polished focus states and touch/keyboard fallback. | PROPOSED |
| ADR-07 | The main intro is skippable; key content also has an accessible non-3D route. | Motion, device and navigation accessibility. | Two navigation surfaces to maintain. | REQUIRED |
| ADR-08 | Geo data is versioned locally and attributed; exact western-county endpoint configurable. | Accuracy, offline behavior, privacy, licensing. | Asset/update workflow. | REQUIRED |

### 29.3 Visual production options to evaluate

**A. Full real-time Earth → room:** Earth/terrain via geospatial engine, volumetric atmosphere in browser, then embedded room. Advantage: dynamic path and user-controlled flight. Risks: difficult coordinate transforms; high GPU/network load; uneven rural terrain imagery; complex seam; expensive QA. Not justified for a brief portfolio intro.

**B. Full pre-rendered flight + interactive 3D room (recommended):** author and render Sun, planets, Earth, geographic approaches, atmospheric descent, farmland approach and window in a DCC tool, then transfer control to an independently modeled room. Advantages: art direction, dependable lighting, controllable pacing, adaptive compression. Risks: the final video frame and live room must match nearly pixel-for-pixel.

**C. Cinematic renders for cosmic/geographic approach + real-time final approach through the modeled window:** strongest possible physical continuity in the last seconds, though it requires a more complex handoff from an aerial environment to the room. Consider only once B proves insufficient.

The user wants the experience to be *perceived* as a continuous flight; it need not be one literal render pipeline. Invisible cuts are allowed only when camera pose, velocity, direction, exposure, geometry and audio agree.

## 30. Experience graph and identity of the visitor

### 30.1 Experience phases

```
PAGE READY
  → CALL RINGING [Accept / Decline / Skip]
  → ACCEPTED / cinematic preload sufficient
  → SUN + RAY
  → ORBITAL FLIGHT
  → EARTH APPROACH
  → AFRICA → KENYA COUNTIES → WESTERN UASIN GISHU
  → ATMOSPHERIC DESCENT → FARMLAND
  → WINDOW APPROACH → THROUGH WINDOW
  → LIGHT ARRIVES AT CRT → CAMERA UNCOUPLES FROM RAY
  → ROOM OVERVIEW / INPUT ENABLED
  → OBJECT FOCUS [computer | bookshelf | experience journals | globe | phone | TV]
  → LOCAL INTERACTION → RETURN / MOVE TO ANOTHER OBJECT
```

Do not replace the scene with pages during navigation. The existing top navigation and object clicks use the same action dispatcher. The old telephone in the room is a separate object from the incoming call at the beginning; the latter is an onboarding device, the former opens the contact directory. Title is exactly **GRIFFINS LELGUT**, not “Griffins’s Room”; retain exactly one main navbar.

### 30.2 Narrative intent without overexplaining

The movement travels from an immense, impersonal scale to a specific, personal origin; from energy and ambition to work and lived experience. The environment expresses the story without giant subtitles. The room does not need to be an educational Sun–Earth explainer; no floating country labels unless the geographic step needs subtle wayfinding. The sunlight acts as a magical-realism courier; a literal solar photon would move in a straight line, but the film deliberately anthropomorphizes the ray. Maintain *visual* consistency: physically plausible scattering, decreasing trail length near dense matter, proper occlusion, believable acceleration/turn radius and light interaction.

### 30.3 Accessibility and alternate journey

A reduced-motion visitor can **Enter Room** immediately. Declining the call never traps the visitor. Replaying the introduction is accessible later. The user can mute without muting the computer's visuals; the system remembers their preference locally if consent and platform storage rules allow. Focus stays on the actual button that triggered a transition and returns to meaningful controls after it. A static content/navigation alternative must serve screen-reader and low-power users without requiring 3D manipulation.

## 31. Cinematic production: one expressive flight, not a slideshow

### 31.1 Motion bible

The camera is an intelligent observer following a character-like **luminous point**, not a fixed camera that simply zooms its focal length. The subject and camera are separate objects constrained along distinct motion curves. The camera has a path, tangent, look-at target, camera-target blend factor, bank/roll, lens/FOV, near/far clipping, exposure and focus distance. The ray has an independent route, visible core, local light emission, fading historical trail and scattering state. The paths are authorable and reviewable as 3D trajectories.

Use a smooth spline (Centripetal Catmull–Rom or Bezier segments with controlled tangents), but **do not confuse geometric smoothness with smooth timing**. Evaluate position by arc length or precompute a distance-to-parameter lookup; separately animate distance and camera orientation. Control acceleration and angular velocity, then smooth their derivatives around transitions. Animating the raw spline parameter uniformly creates unintended speed shifts where segments are uneven.

The director must tune:

- **Pacing:** depart quickly, hold Earth just long enough for recognition, decelerate over western Uasin Gishu, dive through a visible atmospheric volume, slow toward the window, settle into room.
- **Shot composition:** the ray is a small moving hero with negative space ahead of it; Earth eventually becomes the hero; as terrain fills frame, the ray is again the guide.
- **Direction:** avoid 180-degree flips. At every moment, the viewer knows where the camera is heading.
- **Relative movement:** foreground objects sweep more than distant objects as camera approaches, producing true parallax.
- **Banking:** subtle roll only when banking into a curve; no global rotating postcard behavior.
- **Lens:** modest lens changes rather than FOV jumps; avoid extreme perspective distortion at the window.
- **Comfort:** strong camera turns occur in flight only; in-room interactions have short, gentle camera movements.

### 31.2 Visual timeline — timing is provisional

| Beat | Approx. seconds | Visible action | Sound | Evidence of continuity |
|---|---:|---|---|---|
| Incoming call | before film | Accept / Decline; call from THE BIG LEAGUES | user-triggered ring | action triggers audio legally |
| Sun and initial launch | 0–1.4 | Surface texture and corona; luminous point separates | brief ignition and low tonal swell | camera acquires the moving ray |
| Inner solar system | 1.4–3.0 | Mercury, Venus and orbital guides pass at different depths | fast airy motion, no constant engine roar | ray remains on-screen; paths maintain continuity |
| Earth approach | 3.0–4.6 | Earth increases in apparent size, Africa turns toward camera | tonal rise, controlled dynamics | camera moves toward *globe*, no map-card swap |
| Africa → Kenya | 4.6–5.8 | country borders subtle; county borders appear as local scale rises | sound adds atmospheric air | boundaries adhere to terrain, progressively resolve |
| Uasin Gishu approach | 5.8–6.8 | western-county target, land detail grows | wind begins, score decelerates | location point is geographically valid |
| Cloud passage | 6.8–8.5 | volumetric cloud layers occlude then reveal land, no hard cut | wind + moisture + scattering-like sound | depth/parallax and spatial continuity |
| Farmland and window | 8.5–10.2 | moving above fields toward rainy open window | rain/wind and exterior space | room is physically present ahead |
| Window crossing | 10.2–11.0 | window frame and glass pass camera with occlusion | external rain muffles | matched camera pose across handoff |
| Room handoff | 11.0–12.0 | ray activates CRT; camera slows into room overview | sound transitions to indoor room tone | first interactive frame matches film |

These durations are **creative targets, not facts or rigid locks**. The prior 8.2-second and 9.6-second prototypes were earlier timeboxes. Final quality and usability win over those arbitrary limits; retain an immediate skip and measure completion rates. Aim 9–12 seconds, and shorten if it remains legible.

### 31.3 Sun, planets and orbit treatment

Use dimensional celestial bodies and realistic light/material response, not disks. The Sun's surface should have granulation, animated turbulence, and bloom with exposure control. Mercury is small/cratered; Venus has diffuse dense cloud cover; Earth has atmospheric scattering, high-quality surface imagery, and cloud layers. Place visibly differentiated planetary bodies in an artistically compressed but **ordered and geometrically coherent** orbital layout. Orbits are restrained thin arcs that reveal depth; they are not rings printed on the screen. Planet passage must align with the actual ray path, not random lateral sliding.

The ray uses a tapered, velocity-sensitive streak and very faint particles, never a bar of constant width. Limit its light contribution so it doesn't wash out planets. As it approaches Earth, its visible trail contracts; it should not pass through the far side of the planet. Atmospheric density increases bloom and volumetric scattering but reduces core contrast. During the cloud dive, illuminate nearby vapor rather than overlaying white strokes.

### 31.4 Earth and geography, with explicit scale transition

**Global view:** use a sphere with properly projected Earth albedo and cloud data, normal/bump shading or terrain where warranted, controlled atmosphere, and a believable night/day terminator. NASA Blue Marble is a useful source for Earth imagery subject to checking attribution/licensing for the exact asset. Never draw a hard neon ring as the atmosphere. [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/).

**Continent/country view:** show Africa's recognizable coastlines, then country outlines as restrained overlay lines conforming to curved Earth, not separate map panels. Kenya's outline gains emphasis as the target approaches.

**County view:** use true 47-county geometry; simplify with an error tolerance appropriate to each camera altitude; drape boundaries over terrain at near-ground levels so they do not cut through hills. Render the lines with screen-space controlled perceived width, avoid z-fighting and terrain occlusion, and fade them out *gradually* as the physical world becomes the visual focus. Uasin Gishu is one polygon, not a guessed outline. Strong enough to read on mobile but not a comic-book glow.

**Western county target:** parameterize `targetLat`, `targetLon`, `targetAltitude`, and `targetSource`. Establish only a *western-county region* unless a precise personal address/site has been explicitly chosen. Do not invent or reveal a homestead location; for the cinematic the field/house is a symbolic composite. A map is not proof that the depicted house is geographically located at the exact landing point.

**Asset scale ladder:** sphere texture at orbital altitude → regionally accurate land boundary overlays → geographic terrain/imagery reference → art-directed highland terrain geometry → physically modeled farmland → window/room geometry. Switch LOD while the camera is immersed in compatible textures/geometry, not by fading an unrelated flat image. Distinguish real measured source data from reconstructed artistic landscape.

### 31.5 Atmospheric and ground entry

Cloud volumes must occupy depth. Render or composite multiple 3D cloud layers with varying scale and drift; camera passes *between* layers, and the ray changes from crisp streak to diffuse glow then back to a visible point as it exits low clouds. Use fog, color temperature shifts, shadows and exposure progression. The cloud exit must reveal a countryside already on the same flight path, not an unrelated still.

**Uasin Gishu art direction:** highland farmland, green crops, varying field plots, red/brown soil, tree belts, light fog and rainy overcast. No generic safari animals, invented city skyline, random houses outside the user's window reference, or misidentified locations. The country view should retain credible hills/field geometry, not a single panoramic background billboard.

**Window choreography:** establish a track from exterior farmland toward the open casement. Ray takes a gently curved route through the opening; camera follows, slowing substantially. Window lintel, frame, raindrops, and glass slide past at distinct depths. Reflections move with the camera. Indoor warm tungsten light bleeds into the cool outdoor shot. The camera must not move through closed glass as if it were intangible. If the house is an artistic reconstruction, create the open window and a small portion of exterior wall in the same 3D set as the interior. This is the mandatory cinematic-to-room bridge.

### 31.6 Matching the final frame to the interactive room

Define and export a **handoff manifest** from the 3D room scene:

```json
{
  "handoffId": "window-entry-v1",
  "cameraPosition": [0.0, 1.7, 2.3],
  "cameraQuaternion": [0, 0, 0, 1],
  "verticalFovDegrees": 50,
  "aspectStrategy": "crop-from-safe-frame",
  "exposure": 1.0,
  "roomLightingPreset": "rainy-afternoon",
  "timelineEvent": "ROOM_CONTROL_GRANTED"
}
```

The numbers above are **schema examples, not actual calibrated coordinates**. Build an export tool that writes measured values from the final scene. At render time, constrain the ending camera, lamp and window lighting, frame crop and animation to those values. On playback, preload the room behind the video, set its camera to the manifest, preserve the last video frame until the first live frame is ready, and cross-dissolve only once visual alignment is established. Avoid a white flash; if a transition is needed, hide it in a *local* light bloom as the ray hits the CRT.

**Frame-match QA:** compare last film frame with first live scene frame at desktop/mobile aspect ratios via 50% alpha overlays, signed pixel or perceptual difference, and human review. Check window frame corners, desk lamp contour, CRT screen rectangle, bookshelf edge, and lighting direction. Verify no camera pose jump, exposure pop, doubled objects or sudden field-of-view change. Play a continuous audio bed under both systems, with crossfaded sound groups.

### 31.7 The practical movie pipeline

1. Produce a grayscale 3D **previsualization/animatic** with all camera and light-ray paths, including dummy Earth/fields/room geometry.
2. Approve motion timing with no materials. Test direction, speed and no stage jumps.
3. Build detailed planets/Earth/environment and source geographic overlays; validate map accuracy.
4. Create atmosphere/cloud passes, sky/wind/lighting and farmland set.
5. Build window and minimal exterior wall using the same room model as the live experience.
6. Render the visual track with motion blur, consistent color management and controlled exposure.
7. Encode browser-ready video formats with fallback and poster frame; retain a silent option.
8. Match handoff against the live room and re-render only the ending if needed.

Blender's Follow Path and camera tracking constraints can support authored motion, but camera position, orientation and timing must be managed independently. Sources: [Blender Follow Path](https://docs.blender.org/manual/en/4.5/animation/constraints/relationship/follow_path.html), [CesiumJS](https://cesium.com/platform/cesiumjs/), [Cesium draped vector geometries](https://cesium.com/learn/cesiumjs-learn/drape-and-style-vector-data-on-terrain-and-3d-tile/).

## 32. Room scene graph, physical geometry and camera design

### 32.1 Scene hierarchy

```text
ExperienceRoot
├── RoomWorld
│   ├── Exterior
│   │   ├── farmland terrain / horizon / weather planes
│   │   ├── local trees and plot geometry
│   │   └── rain and fog
│   ├── Architecture
│   │   ├── floor / walls / ceiling / rug
│   │   ├── window frame / glazing / open casement
│   │   └── lighting fixtures
│   ├── StudyDeskLeft
│   │   ├── CRT with screen anchor
│   │   ├── keyboard / mouse / lamp
│   │   ├── WorkJournalStackController
│   │   └── GlobeAssembly (brass frame + one sphere + markers)
│   ├── LibraryCenter
│   │   ├── carved independent shelf
│   │   ├── Projects row + wood-divider label
│   │   ├── Research row + wood-divider label
│   │   └── Reading row + wood-divider label
│   ├── EntertainmentDeskRight
│   │   ├── modern flat-screen TV + screen anchor
│   │   ├── game controller (remote)
│   │   └── personal memorabilia
│   ├── Phone / hanging paper rail / directory
│   └── ReadingSurface / book stand / paper notepad
├── CameraRig
├── InteractionCoordinator
├── AudioManager
└── AccessibleDOMUI
```

**LOCKED placement:** computer table on left; a physically freestanding antiquarian bookshelf in center; flatscreen/gamepad desk to the right of library. Globe and work-journal placement should follow the most recent approved composition and be verified in the 3D greybox before high-cost modeling. The antique bookcase has **three rows only**, with category markers **on the wood separating the rows**. Never build a duplicate 'Projects' floating widget above the shelf.

### 32.2 Art direction and material system

Use aged dark walnut/mahogany, carved edge details, rubbed brass, worn leather, layered paper, subtle fingerprint/scratch maps, fabric, realistic plant textures, warm tungsten mixed with diffuse rainy daylight, soft contact shadows, restrained bloom, filmic color management. No uniform dark filter that hides interactables. Material roughness must vary spatially, not every surface glossy. Add high-detail only near focus paths, not evenly across all geometry.

Build the room in Blender with metric units, accurate furniture dimensions, correctly oriented pivots and asset names, real texture UVs and scene-level light rigs. Export grouped GLB meshes; keep interactive objects independent, mesh-named, and semantically mapped to stable IDs.

### 32.3 Camera rig and in-room parallax

The default camera looks into the entire room from a comfortable fixed overview. Each hotspot has a **focus pose** and a safe path. When the user clicks the computer, the camera moves forward and slightly sideways; the lamp should shift relative to the window and the bookshelf, proving true parallax. Do **not** rotate the entire room mesh or apply perspective transforms to a static photograph. The user's lean is an actual change in camera position and orientation, not roll of the whole environment.

Suggested interaction camera constraints (initial hypotheses to test):

| Behavior | Initial target | Reason |
|---|---|---|
| Object focus travel | ~450–900ms | Fast enough to feel responsive, long enough to convey location |
| Return to overview | ~500–850ms | Consistent reverse navigation |
| Camera roll in room | effectively 0° | No postcard tilt |
| Input during camera move | controlled queue/cancel policy | Avoid jumps and double actions |
| Focus target | object center or content plane | Keep text readable and not clipped |
| Field of view | constrained per viewpoint | Avoid fish-eye/stretches |
| Collision avoidance | keep camera outside meshes | No clipped wood/glass |

All timings are **design targets**, subject to motion/usability tests. Camera poses should be data-driven, calibrated after GLB placement, and versioned. Use `lookAt` with a stable up vector (or orientation quaternions) so the room doesn't roll unexpectedly.

### 32.4 Text-on-physical-screen strategy

A DOM panel can be projected into the CRT/TV/book via Drei `Html` with `transform` and `occlude`, but its visual plane must match the screen geometry and camera FOV. Alternatively, render an interface to a texture for more authentic reflections while retaining a hidden accessible DOM mirror. Use readable native text sizing at the chosen camera pose. Correct screen curvature and reflections; don't let type spill beyond CRT bezel or TV bounds. Text controls must remain interactable with pointer and keyboard. [Drei Html](https://drei.docs.pmnd.rs/misc/html).

**Occlusion requirement:** a paper notebook physically in front of the CRT must occlude the CRT appropriately, and the CRT must not incorrectly cover the paper. Test ordering, clipping, depth, and focus on desktop and mobile.

## 33. Inventory-driven books — real removal, stack settling and shelf behavior

### 33.1 Invariants

1. **One physical mesh per book instance**, keyed by stable book ID. No separate book image pasted on the background.
2. Each book occupies exactly one location: shelf slot, work stack layer, transit path, or reading surface.
3. A book in transit retains identity and content; it is not destroyed/recreated at each animation step.
4. Removing a book triggers recalculation of sibling positions from actual dimensions.
5. The reading book physically rests on the desk, opens and has an associated notepad with content.
6. Moving focus to another object must not silently reset the book's physical state.
7. A cancel/reverse/close operation never leaves a duplicate, empty black placeholder or overlapping book meshes.
8. No two books simultaneously claim the same exclusive reading position.

### 33.2 Separate horizontal stack and vertical shelf solvers

**Work journals:** measure each journal's thickness and center of mass/pivot. The stack is ordered bottom-to-top. If journal index `k` leaves, compute `restingY_i = tableY + sum(thickness of all journals below i that are still present) + thickness_i/2`. Books above the removed one move down by the removed thickness, with a staggered eased physical settle and subtle page/leather sound. For a middle removal, momentarily lift upper books to allow the removed one to slide out cleanly; then lower them. The removed journal arcs to the reading surface, rotates from its stack orientation to lying flat, opens, and summons a physical legal pad next to it.

**Shelf books:** spine widths and shelf-row capacity are fixed. When one leaves, neighboring volumes do not levitate or blur. If held upright by bookends, leave a true empty slot. If there is a deliberately loose cluster, move neighboring books by their widths as a group to close the gap while respecting row boundaries and bookends. A small lean is appropriate only when gravity/support geometry makes it believable. **Never move books between Projects/Research/Reading categories** to close a gap. The shelf itself retains its row labels and dimensions.

**Reading surface:** books selected from the library physically travel to the study table or a nearby book stand, then open flat. Legal-pad content materializes as a sheet already attached to the physical surface (or drawn from a desk drawer), not a floating front-facing modal. If a visitor selects another book, preserve or close the existing one according to an explicit rule; the default proposal is to close and return the existing book before reserving the reading surface for the new one, with a short transition and user feedback.

### 33.3 Example types and deterministic layout

```ts
type SourceLocation =
  | { type: 'shelf'; row: 'projects'|'research'|'reading'; slot: number }
  | { type: 'journalStack'; index: number };
type CurrentLocation = SourceLocation | {type:'transit'} | {type:'reading'; surfaceId:'desk-reading'};
interface Volume {
  id: string; title: string; category: string;
  sourceLocation: SourceLocation; currentLocation: CurrentLocation;
  width: number; height: number; thickness: number; contentId: string;
}
interface BookInventoryState {
  booksById: Record<string, Volume>;
  activeBookId: string | null;
  interactionPhase: 'idle'|'lifting'|'reflowing'|'travelling'|'opening'|'reading'|'returning';
}
```

Book models must export a root transform, hinge pivot/cover mesh if a page turn is desired, and a stable spine content surface. For initial quality, a hinged cover and two-page spread can be convincing; dozens of fully simulated pages are unnecessary. Use discreet page flip animations; prioritize legible content and physically correct shadows. State drives target transforms; the render loop interpolates without remounting.

### 33.4 Transaction sequence and interruption policy

```text
SELECT_BOOK(id)
  guard: id exists and readingSurface available (or return previous)
  reserve(id)
  moveCameraTo(source)
  lift(id)
  reflowSourceInventory()
  carry(id, readingSurfacePose)
  open(id)
  showAnchoredNotepad(contentId)
  setPhase(READER_OPEN)
CLOSE_BOOK
  hide/put away notepad
  close cover
  carry book back toward reserved origin
  reflow stack/shelf
  release reservation
  setPhase(IDLE)
```

Animations should be **cancelable only at safe points** or reversible by state transitions. Clicking another book mid-flight queues selection rather than creating two conflicting transports. Leaving the desk doesn't implicitly return the open book; returning to that area should show it exactly as left. For the reading surface occupancy policy, prefer one open volume maximum and a clear "Return book" control.

### 33.5 Test cases for inventory realism

- Remove bottom, middle, and top journal; inspect vertical reflow; return in random order.
- Remove first, middle and last shelf book; confirm correct remaining spines and empty real space.
- Open a book, focus the TV, return to desk; prior open book remains correctly placed.
- Start return animation, press Back/Escape, tap another object; no duplicates.
- Resize window/mobile orientation during a transition; mesh state intact.
- Test pages/notepad with keyboard and screen readers; readable headings and links.
- Screen-record an actual middle-of-stack extraction; no blurring, fading book silhouettes, black rectangle or book teleportation.

## 34. The CRT terminal chatbot and guided information architecture

### 34.1 User experience contract

The CRT is an intelligent portfolio guide with terminal-style design, not an unrestricted remote shell. The camera focuses the physical monitor; dark green glass, subtle phosphor scan texture and curved bezel remain visible. On the screen:

- Header: `GRIFFINS.OS / PERSONAL ARCHIVE` and a subtle ready status.
- Transcript: short readable answers, not walls of text.
- Input: plain-language question with prompt styling, Enter to send, clear busy/error states.
- Footer: **Projects, Experience, Research, Skills, About, Contact** as persistent selectable titles with one-line summaries and clear focus states.
- Suggested questions: e.g. “What have you built in AI safety?”, “Show me your backend systems”, “What is your research about?”
- Responses include 1–3 **grounded content references** and explicit scene actions like `Open ORCA book` or `Focus work desk`.
- The same content is available through deterministic footer navigation even if AI is unavailable.

The footer must not be hidden below the CRT bezel or reduced to unreadable 3D text. Switching to chat should not erase previous camera or object state. Keep one Back/Room control available outside the CRT for usability. A short first-use hint such as “Ask anything or choose a topic below” prevents the gulf of execution.

### 34.2 Content and retrieval pipeline

Create version-controlled structured source records for each project, research effort, position and skill. A fact must include `sourceId`, `verificationStatus`, `lastReviewed`, `relatedObjectIds`, and externally visible links if any. Content examples from the current vision: ORCA, Noteleaf, Nestopia, Town Simulator, StreamSwap; AI Debate and SMART Cornell; LTSCT, CRAIIVE, Cornell AI Innovation Lab, Cornell INFO 1300 TA, Cornell Blockchain. Excluded projects (CF_AI_Copilot and HealthSync) should not silently reappear on the shelf. Maintain editorial control over what the model can expose.

Recommended retrieval logic:

1. Parse query and identify entity/domain (project, experience, chronology, research, skills).
2. Retrieve relevant verified records (structured filters first, hybrid lexical/semantic search if the corpus grows).
3. Generate answer constrained to source facts with a refusal/uncertainty path if evidence insufficient.
4. Return content references and whitelisted scene action IDs.
5. Validate references and actions server-side; the client receives only display-ready prose and safe action IDs.
6. Evaluate factuality and action matching with a curated set of questions, including adversarial and multi-turn cases.

A small portfolio corpus might not need a vector DB initially: a curated JSON knowledge index with search can be more accurate, faster and cheaper. Add embeddings only if retrieval benchmarking justifies them. OpenAI's retrieval and file search tools are options, not a requirement. Sources: [OpenAI retrieval](https://developers.openai.com/api/docs/guides/retrieval), [file search](https://developers.openai.com/api/docs/guides/tools-file-search), [evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices).

### 34.3 Read-only actions and security

The assistant may suggest scene actions but cannot arbitrarily execute code or navigate to user-provided unsafe URLs. Use a strict allowlist:

```ts
type SceneAction =
  | { type: 'FOCUS_OBJECT'; objectId: 'crt'|'library'|'journalStack'|'globe'|'phone'|'tv' }
  | { type: 'OPEN_BOOK'; bookId: string }
  | { type: 'OPEN_TV_CATEGORY'; categoryId: string }
  | { type: 'OPEN_CONTACTS' };
```

Client validates IDs against the scene registry. The server does not trust browser-provided achievements, project names or returned tool text. API keys reside server-side. Add per-IP/session rate limits, request caps, content moderation where appropriate, graceful API failure, cost controls, prompt-injection defense, telemetry without logging sensitive user questions indiscriminately, and explicit data-retention policy. Never grant the model shell/file/network tools merely because the screen looks like a terminal.

### 34.4 Chatbot test suite

Prepare ≥50 curated questions spanning factual retrieval, synthesis, comparisons, off-topic, prompt injection, invented achievements, multilingual questions, incomplete facts and scene actions. Score factual claim support, correct object link, appropriate uncertainty, response relevance, latency and interface clarity. Predefine expectations. Test errors and streaming responses at real CRT dimensions, not only in a full-width developer console. Publish project-specific metrics only after they are measured.

## 35. GriffinsTV: original PS-inspired experience with physical controller

### 35.1 Mental model

The TV sits on a **separate right-side desk**. Clicking it travels toward the physical screen. Home is arranged like an original console/media hub: horizontal tiles, selected-item expansion, generous preview art, visible navigation/Back cues, and stable selection memory. Borrow recognition and directional mapping from console UIs without cloning PlayStation branding or copyrighted interface assets.

### 35.2 Content channels (editorial proposals)

| Channel | What a visitor sees | Meaningful interaction |
|---|---|---|
| Football | Chelsea interest, personal commentary, selected moments, matchday atmosphere | Browse moments and reading, not unlicensed official footage |
| Gaming | Interactive short games and puzzle prototypes | Use controller, arrows, touch; real pause/restart |
| Films & stories | Original concept reel, any user-owned clips, cinematic reels | In-TV play/pause/seek/captions/fullscreen |
| Community & organizations | Cornell Blockchain, East Africans Together, ColorStack, other genuinely relevant org activities | Photos with permission, specific anecdotes, links |
| Personal interests | Art, photography, poetry, other fact-supported interests | Gallery, media, short personal descriptions |

Do not pretend organizations are employers or project books. The TV showcases life and interests while the bookshelf and work desk present professional evidence.

### 35.3 Controller mapping

- Clicking the physical controller near the TV focuses the screen and reveals a compact contextual remote overlay *within or immediately adjacent to the TV furniture*, not a generic page modal.
- D-pad left/right navigates tiles; up/down navigates rows; primary/select opens; Back reverses; Home returns to TV home; play/pause controls video where applicable.
- Controller button highlights correspond to visible selection changes on TV. Pair input feedback with subtle physical button depression and audible click if enabled.
- Mouse/touch can click tiles directly. Keyboard arrows/Enter/Escape replicate the same operations. Real Gamepad API is optional progressive enhancement.
- Always show the current focus, current category, selected item, next action and Back affordance. No obscure hidden controls required for essential information.

A visually gorgeous TV that is unusable without understanding a gamepad would violate the project's usability goals. See [MDN Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) and [MDN autoplay policy](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay).

## 36. Globe, telephone, navigation and personal artifacts

### 36.1 Globe — one physical instance only

The brass-framed physical globe lives near the left desk. It is not replaced by a full-screen satellite image. A pointer drag changes the single globe mesh's quaternion; inertia gently decelerates with a bounded damping factor. Only places with verified stories have emissive markers: Uasin Gishu, Ithaca, and any additionally confirmed places. Click a marker to lower a **hanging paper legend** from a rail, aligned in 3D with the desk and globe. Click the globe again or use Back to close. Provide previous/next place buttons for visitors who cannot drag. Do not add fictional personal travel locations.

### 36.2 Phone — a toggling physical mechanism

The old in-room phone is on/near the wall. Click the telephone: paper directory hangs from its rail, physically clips and drops; click again: it retracts. The directory contains true GitHub, LinkedIn, email and portfolio links. Keep link affordances recognizable: underlined contacts or clear icons; show hover/focus labels. Directories and legends use independent state, but an interaction coordinator decides overlapping-paper conflicts where necessary.

### 36.3 Navigation and discoverability

Exactly one main navbar, branded **GRIFFINS LELGUT**. Nav items use `focusObject(objectId)` and the same camera path/interaction contracts as clicking objects. Do not create a duplicate lower navbar or a different full-page experience behind the same labels. Use a first-use hint, subtle outlines on hover and focus, cursor changes and clearly selected states. Add a consistently positioned **Room Overview** button and Escape support.

### 36.4 Small props and personally meaningful decor

Aged map, writing notes, photo album, sketchbook, football memorabilia, spinnable globe, hanging paper rail, compact sound console, plants, warm lamps, mug and visible journals should appear naturally placed. Use authentic personal photos only when supplied, licensed, or approved. Don't invent favorite books, quotes, travel dates, or photographs. Personal artifacts should deepen the space, not clutter clicks or obscure the major navigation objects.

## 37. Human-computer interaction operating rules

### 37.1 Norman's gulfs and Nielsen's heuristics in context

| Principle | Physical implementation | Failure mode to detect |
|---|---|---|
| Affordance | book has graspable spine; phone receiver button area; globe rotates like a globe | object looks like decorative wallpaper |
| Signifier | subtle focus highlight / title on hover, descriptive keyboard focus | visitor cannot tell what's actionable |
| Execution gulf | top navbar, footer shortcuts, clear Play/Back/Return | visitor must guess hidden commands |
| Evaluation gulf | book leaves a real space; stack visibly settles; notepad opens; camera arrives | click provides no clear feedback |
| Visibility of system status | camera busy, book opening, chat composing, TV selection | silent wait after click |
| Natural mapping | left/right TV selection, drag globe, move book onto desk | direction of gesture has unexpected result |
| Constraints | one active reading surface; safe camera path; guarded transitions | overlapping books or scene jump |
| Consistency | one Back behavior, consistent title hierarchy, one nav | each object has a new UI grammar |
| Recognition over recall | visible topic tiles, labels, suggested questions | command memorization required |
| Error recovery | close, retry, skip, undo/return, graceful offline mode | user trapped in animation |
| Feedback | sound + motion + status + selected state | UI only reacts visually to mouse |
| Progressive disclosure | high-quality room overview; deeper information on selection | walls of text over room |
| Accessibility | keyboard, touch, low-motion, screen reader alternate | critical features gated by drag/canvas |

Research basis: [NN/g 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [NN/g Two UX Gulfs](https://www.nngroup.com/articles/two-ux-gulfs-evaluation-execution/), [WCAG 2.2](https://www.w3.org/TR/wcag/).

### 37.2 A repeatable usability test protocol

Recruit 5–8 first-time visitors across devices and comfort levels; don't instruct them how the scene works. Ask them to (a) skip/accept the intro, (b) find ORCA, (c) explain an AI research effort, (d) open a journal and return it, (e) find a contact method, (f) browse a TV hobby, (g) ask the CRT a question, (h) return to room. Record task success, hesitation, time, errors, reversals and direct quotes. Ask what they expected before explaining any failure. Measure comprehension, not just visual enjoyment.

Important distinction: proposed thresholds (for example 90% first-time task success, 60 FPS desktop target) are **targets** and should not be reported as achieved. If users spend more time decoding navigation than discovering projects, the interface is failing even if the animation is attractive.

## 38. Event and state orchestration: deterministic behavior

### 38.1 Service boundaries

- `ExperienceOrchestrator`: call → cinematic → ready; skip/replay and reduced motion.
- `CameraDirector`: 3D travel paths, focus poses, blend and cancellation.
- `ObjectRegistry`: stable IDs, mesh references and semantic descriptions.
- `InventoryStore`: book source location, current location, stack/shelf solver.
- `ReadingController`: single reading-surface reservation, book opening, notepad state.
- `CRTOs`: footer topic navigation, chat transcript, backend state.
- `TVController`: category, selected tile, controller input, film playback.
- `GlobeController`: orientation, markers, legend, keyboard alternatives.
- `PhoneController`: directory visibility and open contact link.
- `AudioMixer`: call sound, cinematic score, room ambience, TV, interaction Foley.
- `ContentRepository`: single verified source of portfolio facts.
- `AccessibilityLayer`: equivalent semantic DOM controls, focus/announce/reduced motion.

### 38.2 Central commands, not direct mesh side effects

```ts
type AppCommand =
  | {type:'ACCEPT_CALL'} | {type:'SKIP_INTRO'}
  | {type:'FOCUS'; objectId:string}
  | {type:'SELECT_BOOK'; bookId:string} | {type:'RETURN_BOOK'}
  | {type:'OPEN_GLOBE_STORY'; storyId:string} | {type:'TOGGLE_PHONE'}
  | {type:'TV_NAVIGATE'; direction:'left'|'right'|'up'|'down'}
  | {type:'TV_SELECT'} | {type:'TV_BACK'}
  | {type:'CHAT_SUBMIT'; query:string} | {type:'RETURN_OVERVIEW'};
```

The app accepts commands, checks guards, updates authoritative state, calculates new transform targets, and orchestrates camera/animation. An object click, navbar item, chatbot action and keyboard navigation all produce the *same command* if they mean the same thing. Separate movement and content state so camera changes do not delete journals or reset the TV.

### 38.3 State diagrams to implement and test

```mermaid
stateDiagram-v2
  [*] --> IncomingCall
  IncomingCall --> Cinematic: accept
  IncomingCall --> RoomReady: decline or skip
  Cinematic --> RoomReady: finished or skip
  RoomReady --> Focusing: focus object
  Focusing --> Interacting: arrived
  Interacting --> Focusing: another object
  Interacting --> RoomReady: overview
  Focusing --> RoomReady: cancel
```

```mermaid
stateDiagram-v2
  [*] --> Stored
  Stored --> Lifting: select
  Lifting --> Reflowing: clear source
  Reflowing --> Moving: positions ready
  Moving --> Opening: book at desk
  Opening --> Reading: open + note ready
  Reading --> Closing: return
  Closing --> Returning: cover closed
  Returning --> Stored: source reflow complete
```

Cancellation and error states are required, though simplified diagrams omit them. Do not use an imperative animation promise chain as the only state model: animations can reject or be superseded when a user navigates elsewhere.

## 39. Audio engineering, performance and accessibility

### 39.1 Audio design

**Cinematic score** is original or properly licensed: delicate call connection, Sun ignition, subtle sonic acceleration, pressure/wind as Earth nears, cloud air movement, rain on countryside, a reduction of exterior sound when passing the window, and a quiet CRT wake-up cue. The sound should follow the moving ray rather than constantly assault the visitor with bass hits.

**Room** uses separate controllable groups: rain outside, countryside/birds, soft room tone, TV/games, music if enabled, tactile Foley (book handling, page turning, globe mechanism, keyboard, phone directory). Use spatial attenuation and audio ducking. Keep sound off initially or begin only after an explicit interaction; account for mobile autoplay restrictions. Store volume and captions/motion settings in user-controlled preferences.

### 39.2 Performance envelope

Initial goals, to be measured on representative hardware rather than asserted:

- Interactive 3D room should have smooth camera interaction on reference desktop and a low-poly/fewer-effects mode on mobile.
- Preload only the essential room model, safe low-res textures and first frame of the cinematic. Lazy-load heavier TV assets, personal galleries, and off-camera objects.
- Limit draw calls, avoid remounting geometry in animation loops, merge static decorative props where possible, use baked lighting selectively, cap dynamic shadow casters and device pixel ratio, compress GLB/textures/audio/video.
- Keep text/sharp interactive panels at native resolution rather than rasterizing tiny writing into far-away textures.
- Provide a predictable page-load progress indicator and allow Enter Room without waiting for the entire cinematic download.
- Profile GPU frame time, asset decode, memory, network requests, long tasks, camera transition dropped frames, and mobile heat/throttling.

React Three Fiber performance guidance: [R3F scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance). Asset loaders: [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html).

### 39.3 Accessible control requirements

Functional controls need semantic labels, focus indicators and keyboard equivalents; decorative 3D meshes cannot be the only accessible target. Provide an accessible content list for Projects/Research/Experience/Contact; skip animation, reduced motion, mute controls, and a non-drag option for globe. Ensure text contrast and large-enough readable screen content even on laptops. Modal-like focus behavior must not trap users inside CRT/TV; Escape and Return to Room work consistently. See WCAG 2.2 motion and dragging provisions: [W3C WCAG](https://www.w3.org/TR/wcag/), [dragging alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements).

## 40. Testing strategy: mathematical, stateful, visual and human

### 40.1 Unit tests

- **Layout solver:** thickness sums, book ordering, slot reuse, reading-surface reservation, no duplicate world transforms.
- **State machines:** valid transitions, illegal events, interruption policy, cancellation cleanup, replay and skip states.
- **Geography:** Kenya county layer contains 47 expected subdivisions, Uasin Gishu named correctly; western target inside verified county polygon; altitude-driven LOD transitions.
- **Chatbot:** content IDs resolve, actions are whitelisted, unsupported claims rejected, errors recover.
- **TV:** directional navigation wrap policy, Home/Back, media state preservation and pause on leaving channel.

### 40.2 Integration / browser tests

- Accept call → intro plays → room receives control with no overlay remaining; skip before and during flight.
- Focus CRT then library; room camera never rolls or flies through furniture.
- Open middle journal, inspect remaining stack; open and return shelf volume; no black holes.
- Globe drag then keyboard next-story; only grounded lights; no duplicate physical globe.
- Phone click opens directory and second click retracts it; links work.
- Controller clicks select TV tiles; equivalent keys/touch work; film audio stops when leaving.
- Chat Q&A generates grounded answer and opens relevant book; deterministic content works offline.
- URL navigation/back not break global state; resizing preserves object positions.

### 40.3 Visual regression + film QA

Automated screenshots at every focus pose and film keyframe; compare silhouette alignment, paper clipping, county-line readability, book gaps, terminal text, TV image framing, atmospheric depth, window parallax and exposure. A camera path review should display trajectory curves and target markers in 3D and in a rendered preview. Never approve only the resting room. Review a video with camera motion at normal playback speed and half-speed.

### 40.4 Gating demonstrations

**Gate A:** three-second camera move toward CRT: real parallax between desk lamp, globe, window and bookshelf. Fail if all move as a flat plane.

**Gate B:** middle journal removal: lift upper volumes, remove target, settle remaining stack, land/open on table, show anchored notepad; reverse and restore. Fail on blur erase, black gap, teleport or duplicate.

**Gate C:** shelf project removal and return, with correct row marker, empty physical slot, and reading text.

**Gate D:** CRT screen chat + footer navigation on the actual curved monitor at readable scale; grounded answer and safe object navigation.

**Gate E:** TV category select by virtual controller, keyboard and touch; persistent selection and Back.

**Gate F:** cinematic storyboard approved as grayscale animatic, then completed flight shows ray throughout, globe scale continuity, actual Kenya county overlay, atmosphere passage, visible window crossing, frame-matched room handoff.

No next gate unless previous gate passes. A beautiful still image doesn't satisfy a movement gate.

## 41. Proposed repo architecture and ownership boundaries

```text
griffins-portfolio/
├── docs/
│   ├── VISION.md                # locked user brief + scope
│   ├── ARCHITECTURE.md          # decisions, contracts, diagrams
│   ├── CINEMATIC_BIBLE.md       # path curves, camera/lens/time, assets
│   ├── SCENE_LAYOUT.md          # dimensions, furniture anchors, focus poses
│   ├── CONTENT_SCHEMA.md        # verified facts and object mappings
│   ├── ACCESSIBILITY.md         # controls and alternatives
│   ├── QA_PLAN.md               # unit, integration, film review
│   ├── ASSET_LICENSES.md        # origin, license, attribution
│   └── adr/                    # architecture decision records
├── apps/web/
│   ├── src/app/                # app shell, navigation, orchestration
│   ├── src/scene/              # real-world room, materials, lighting, camera
│   ├── src/objects/            # Book, JournalStack, CRT, TV, Globe, Phone
│   ├── src/interactions/       # state machines, controller input
│   ├── src/cinematic/          # playback and handoff (no app logic)
│   ├── src/content/            # verified projects/research/work/orgs
│   ├── src/accessibility/      # semantic navigation mirror
│   ├── src/audio/              # mixer and cues
│   ├── src/components/         # footer, legal pad, accessible controls
│   └── src/api/                # server-side chat route if supported
├── assets/
│   ├── models/                 # optimized GLBs
│   ├── textures/               # licensed textures and atlases
│   ├── environment/            # HDRI, room/window/farmland references
│   ├── media/                  # intro, TV film, audio, captions
│   └── geography/              # versioned border data with attribution
├── blender/                     # editable source .blend + render scripts
├── tests/
│   ├── unit/
│   ├── browser/
│   ├── accessibility/
│   └── visual/
└── scripts/                     # export handoff poses, asset optimization
```

No monolithic `index.html` should be the long-term development target. Keep the existing prototype as an archived **reference/legacy** snapshot; extract content and visual reference, not architectural mistakes. All scene objects should be importable independently, and shared world coordinates should be documented.

## 42. Production sprint sequence, deliverables and stop criteria

### Phase 0 — Audit and design tokens

**Inputs:** existing master vision, current room HTML/artwork, a full list of locked facts, physical dimensions, references.  
**Deliver:** object inventory, room plan, data schema, cinematic animatic outline, asset provenance log, screen UI sketches, acceptance tests, top risks.  
**Stop if:** object positions remain contradictory, project lists are unverified, or window's 3D orientation is unresolved.

### Phase 1 — Greybox 3D room and camera

**Deliver:** room geometry with floor, walls, window, desk, lamp, CRT, shelf, globe, TV; camera overview/focus/return.  
**Pass:** visual screen recording with independent parallax and no clipping/roll.

### Phase 2 — Material quality and anchor surfaces

**Deliver:** photoreal materials, lighting, weather window, CRT screen plane, TV screen plane, reading pad anchor, hanging paper rail.  
**Pass:** actual screen text remains inside devices; surfaces and occlusion are credible; room visual quality approaches target reference.

### Phase 3 — One book from each physical layout

**Deliver:** one middle desk journal and one shelf volume working end-to-end with inventory-based reflow and notepad.  
**Pass:** screen recording of take/open/read/return, no blur erase or duplication, deterministic state tests.

### Phase 4 — Complete object catalog

**Deliver:** all books and journal content; globe/phone toggles; navbar object focus; persistent room and reading state.  
**Pass:** all object navigation and recovery scenarios.

### Phase 5 — CRT assistant and TV

**Deliver:** CRT footer and chat endpoint with verified retrieval, read-only actions; PS-inspired TV browsing via controller/keyboard/touch.  
**Pass:** human visitor can answer professional and personal-interest questions without training, no hallucinated data.

### Phase 6 — Cinematic flight

**Deliver:** ray character animation, 3D previsualization, final Sun/planets/Earth/terrain/cloud/farmland/window rendering, audio mix, frame-match handoff.  
**Pass:** seamless, meaningful one-journey perception; scene remains interactive immediately after handoff; skip works.

### Phase 7 — Production hardening

**Deliver:** compressed assets, loading strategy, accessibility, device QA, performance benchmarking, semantic fallback, link testing, provenance checks, deployment and error monitoring.  
**Pass:** defined device matrix meets measurable usability/performance targets and no P0/P1 defects remain.

**Critical path:** Phase 1 (true room depth) → Phase 3 (real physical state) → Phase 6 window handoff; other work can parallelize once scene coordinates and camera contract are stable. Do not commission a final cinematic until the room-window geometry and first-person entrance pose are locked.

## 43. Risks, mitigations and explicit unknowns

| Risk | Likelihood / impact | Mitigation | Proof |
|---|---|---|---|
| Photoreal look costs too much GPU time | High / high | pre-render intro; optimize props and textures; quality tiers | GPU profiles on device matrix |
| Window handoff looks like a cut | High / high | author last cinematic frames using same room geometry; strict camera manifest | 50% overlay comparison and slow-motion review |
| Kenya close-up falls back to invented geography | Medium / high | verified ADM1 data stored locally; data QA and attribution | county count and polygon target tests |
| Rural location precision suggests a real home address | Medium / high | symbolic western-county endpoint; no actual residential geolocation | documented privacy review |
| License blocks rendering/distribution of imagery | Medium / high | use own render assets, licensed imagery, NASA/use-checked sources | asset manifest/legal review |
| Book interaction glitches on repeated clicks | High / medium | inventory state, explicit guards, reversible transitions | randomized input sequence tests |
| Chatbot invents achievements | Medium / high | verified corpus, retrieval, strict actions, eval set | claim support audit |
| Camera makes visitor nauseated | Medium / medium | short room movements, no roll, reduced motion | user tests |
| Console interface too decorative to operate | Medium / medium | visible focus, footer hints, touch/keyboard alternatives | first-time success tests |
| Single-person development expands without end | High / high | narrow vertical slices, quality gates, freeze before polish | weekly recorded demos |
| Original photograph creates pressure to fake spatial props | High / high | treat photo as moodboard only; greybox-first 3D | parallax acceptance gate |

Open items to decide with actual build evidence (not more abstract brainstorming): exact 3D room model footprint and dimensions; approved final asset licenses; confirm whether camera enters through opening or grazes glass; exact site-wide responsive layout; final target animation duration; production API provider and budget; whether the TV contains personally owned/approved photos; source list for reading titles and poetry.

## 44. Research notes, provenance, and distinction between fact and recommendation

The research supports **capabilities**, not guaranteed aesthetics. Blender can constrain cameras along curves; it does not automatically produce beautiful cinematography. Cesium supports terrain/imagery and draped vector data; it does not guarantee high-resolution rural imagery or permissive offline export. React Three Fiber provides a 3D scene graph and pointer handling; it does not manufacture 3D objects, physics or tactile UX. XState documents state transitions; the developer still needs correct domain modeling. NASA imagery is helpful for Earth; the exact asset must be checked. Accessibility standards define outcomes; simply having keyboard events is not sufficient. OpenAI retrieval tools can support grounded answers; a tailored evaluation set is needed to verify them.

### Research reference register

1. Blender Follow Path Constraint — https://docs.blender.org/manual/en/4.5/animation/constraints/relationship/follow_path.html
2. CesiumJS features and camera/geospatial context — https://cesium.com/platform/cesiumjs/
3. Cesium draped vector boundaries on terrain — https://cesium.com/learn/cesiumjs-learn/drape-and-style-vector-data-on-terrain-and-3d-tile/
4. NASA Blue Marble true-color global imagery — https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/
5. geoBoundaries Kenya ADM1 overview — https://docs.geoquery.org/data_documentation/boundaries/gb-ken/
6. Three.js GLTFLoader — https://threejs.org/docs/pages/GLTFLoader.html
7. React Three Fiber introduction — https://r3f.docs.pmnd.rs/getting-started/introduction
8. R3F scaling performance — https://r3f.docs.pmnd.rs/advanced/scaling-performance
9. Drei HTML-in-3D — https://drei.docs.pmnd.rs/misc/html
10. XState v5 transitions — https://stately.ai/docs/xstate/v5/transitions
11. NN/g ten usability heuristics — https://www.nngroup.com/articles/ten-usability-heuristics/
12. NN/g two gulfs — https://www.nngroup.com/articles/two-ux-gulfs-evaluation-execution/
13. WCAG 2.2 — https://www.w3.org/TR/wcag/
14. WAI dragging alternatives — https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements
15. MDN Gamepad API — https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API
16. MDN autoplay — https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay
17. OpenAI retrieval — https://developers.openai.com/api/docs/guides/retrieval
18. OpenAI file search — https://developers.openai.com/api/docs/guides/tools-file-search
19. OpenAI evaluation practices — https://developers.openai.com/api/docs/guides/evaluation-best-practices
20. Google Map Tiles API usage restrictions — https://developers.google.com/maps/documentation/tile/policies

### Explicitly superseded implementation patterns

- Photo-wide rotate/scale to fake camera travel.
- Replacing the globe with a second satellite disc or white Places modal.
- Clearing a book with blur, black gap or background mask rather than object layout.
- Drawing clouds as bands/strokes, or hard swapping country map / county map / window image.
- Constant-width light tube passing through Earth.
- Full-screen flash used to conceal misaligned camera frames.
- Generic full-screen pages for content that should live in a physical notebook or screen.
- Double navbars and incorrect branding.
- Unlicensed football highlights presented as if they are embedded and available.

---

# FINAL DEFINITION OF DONE

The portfolio is ready when a first-time visitor can answer **who Griffins Lelgut is, what he builds, how he researches, how he works, what he enjoys, and how to contact him** without having to learn an obscure interface. The introduction should be remembered as a seamless flight of light from the Sun to a particular rainy window, not as a set of effects. The room should survive scrutiny in motion: camera parallax, true depth, physically consistent book rearrangement, a single spinnable globe, anchored paper, readable CRT/chatbot, responsive game-console TV, and sound that belongs to the scene. The work is accepted through demonstrable motion, state tests, usability testing and evidence—not declarations that a screenshot looks beautiful.
