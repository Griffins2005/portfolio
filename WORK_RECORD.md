# Work record — the room, the flight, and the view outside

**Written:** December 17, 2026
**Covers:** the uncommitted pass from the December 1 assignment through December 7
**Does not replace:** `PORTFOLIO_PROGRESS.md` for the work before that afternoon. Where the two disagree, this file is the later one.
**Last commit:** `180f1d2 update resume`. None of this pass was committed. Nothing was pushed.

This file says what the work was aiming at, what changed, where it is still weak, and what was not checked. A number below is from a run named in the same sentence. Anything not run is marked as not checked.

---

## 1. Targets

The assignment was to finish the experience that already exists, not to add rooms, furniture, sections, or content. The owner's notes override earlier presentation choices where they conflict. Standing rules still apply: no invented biography or metrics, no private repository names, no exact home pinned inside Uasin Gishu, no framework change, no cloned assets, no effects used to hide a bad material, and no git commit unless asked.

| Goal | What "done" meant |
|---|---|
| Television | The picture stays inside the glass, including while the camera moves and the window is resized. Type is readable. No floating HTML rectangle and no mask over the whole room. |
| Bookshelf | One case. Click the case to focus it. Click a visible book to select it. All three rows usable. Real bounds, not a hidden overlay. |
| Open book | The book leaves the shelf, lies on the desk, and opens. The writing is on the pages. One book on the desk at a time. Closing puts it back. The separate note pad goes if the book itself can be read. |
| Room camera | Turn between the authored views. No free first-person movement, no second camera controller, no endless drift after a move settles. |
| Opening | The ray leaves the Sun immediately. Mercury, Venus, and Earth are part of the journey. No long static hold, no hang after Accept. |
| Earth | Africa, Kenya, then Uasin Gishu, on one surface. A soft atmosphere, not a hard blue ring. |
| Cloud | Short. Approach, enter, a brief cover, then out. Not a long flat grey field. No raymarching unless it earns its cost. |
| After the cloud | The open window is the destination. The whole house is not the subject. The land outside the window is the land the flight just crossed. No jump between the flying camera and the room camera. |
| Outside, December 7 | Borrow the look of the shared pasture painting for the window and for the path in from the clouds. No farmers, sheep, or goats. |
| Cloud, December 7 | Cut the seconds spent in the cloud. The highland name still has to be readable. |
| Proof | Production build, the existing checks, and frames from the running film. Other hardware called out if it was not used. |

---

## 2. What changed

### 2.1 The flight is one scene

`app/room/world/ray-flight.ts` is the arrival. One ray leaves the Sun, passes Mercury and Venus, comes down onto Earth, goes through cloud, and ends on the CRT glass. The camera rides with it and finishes on the room's rest pose.

The old second solar system inside `app/room/study.ts` was removed. Nothing was rendering it. `app/room/arrival.ts`, the earlier 2D film, is still on disk and nothing imports it.

The Sun, Mercury, and Venus use Solar System Scope textures (CC BY 4.0), resized and stored under `public/room/space/`. The Earth photograph is NASA's Blue Marble, already in `public/room/`. The credit is `SPACE_CREDIT` in `lib/room-content.ts` and is appended to the terminal readme. It is not folded into the on-screen geography line.

The Sun's corona overlaps the disc, so the dark ring between them is gone. That was checked on stills from the production build (`audit/refine/film-sun/`).

### 2.2 The cloud, then a shorter cloud

The cloud is still layers of cards, not a volume. A veil of three sheets parented to the camera is the part where the picture is only cloud and the ray.

On December 1 the stepped film was 16.12 seconds and the real-time production recording was 16.13 seconds. The handoff onto the chair measured a position gap of 0.

On December 7 the slow tail after the highland name was sped up, the hidden land leg was sped up, and the first two metres of the path home (still inside the cloud) were sped up. The pace from the open window into the chair was left as it was. Measured again with the film stepped at 1/30 second:

- Whole film: 13.87 seconds.
- "Uasin Gishu" on screen: 1.53 seconds.
- The land leg, which is inside the cloud: 0.17 seconds.
- Still in the cloud on the way to the window (camera beyond 4 metres out): 0.40 seconds.
- Pasture visible before the sash: 0.77 seconds.
- No page errors in that run.

The name is still readable. The grey after it is the part that was cut.

### 2.3 The window is the destination

The land leg is a few metres long, on purpose. From farther out the whole house stood in the field, and the outside of the house does not hold up to that. The cloud stays shut until the window is already large. The last frame of the flight and the first frame of the room are the same camera.

### 2.4 One landscape, then a sunlit pasture

The painted plate that used to fill the window was turned off, so the flight and the chair look at the same ground.

On December 7 that ground was changed to follow the shared painting, without the two people and without the animals. The ploughed brown field became a yellow-green meadow with small white flowers. The hills roll beyond the yard and rise toward the horizon. The strip the camera flies stays low, so the lens does not enter a ridge. The trees on that view are farther out, with brighter crowns and warmer trunks. The sky is mint overhead and warm yellow at the horizon. The rain streaks on the glass and the rain lines outside were hidden, because they fought the sun.

Checked by looking, not by the automated room suite: the window shot, the rest pose, and three frames of the descent (`/tmp/pasture/`, December 7). The window shows sky, a hill, rounded trees, and grass. The descent shows the same sky and grass beside the open window. The whole building is not the subject of those frames.

### 2.5 Television, books, camera

These were measured on December 1, before the pasture change. They were not run again after December 7.

- Television: `tools/verify/tv.mjs` passed. Worst corner error while moving in was 0.59 px. No channel drew outside the glass. Smallest type found was 11.3 px at 390×844. The fix was to give the glass box a whole-pixel height, so the projected page and the CSS box agree.
- Books: `tools/verify/book.mjs` passed. All ten shelf books and five journals open with the writing on their own pages. Type at least 11.1 px at the smallest window in the test. No frame with two copies of a book, or writing before the book is open.
- Routes: `tools/verify/routes.mjs`, 12 views, 132 pairs, none blocked.

### 2.6 Production build, December 1

`npm run build` succeeded. On `next start`, the health check passed (no lost canvases, no blank textures). The real-time film recording that day: median frame 16.7 ms, 99th percentile 33.3 ms, worst gap 66.7 ms, four long tasks between 52 and 95 ms. That is a dropped frame, not a hang after Accept. This recording is the 16.13 second cut, not the shorter December 7 cut.

### 2.7 What this pass did not touch

Content records, the registry, and the plain pages were not edited for the film, the pasture, or the shorter cloud. The bake was not run again for the pasture. The meadow, the trees, and the sky are unlit geometry, so they are not in the lightmap.

---

## 3. Where we are against the targets

| Target | State |
|---|---|
| Television inside the glass | Met on December 1. Not re-run after the later edits. |
| Books readable on their own pages | Met on December 1. Not re-run after the later edits. |
| Camera routes clear | Met on December 1. Residual motion after a move settles was not re-run. |
| Sun, Mercury, Venus, Earth, no static hold | Met on the December 1 film. The shorter December 7 cut keeps the same path and spends less time in the cloud. |
| No hang after Accept | Met on the December 1 production recording, within the limits in section 2.6. Not re-recorded after December 7. |
| Short cloud | Improved twice. Still a grey card passage, not weather you can fly through. |
| Window, not the house | Met in the December 7 frames. The building is still simple geometry. |
| One landscape | Met. The plate is off. The chair and the flight share the meadow. |
| The painting, without people or animals | Partial. The palette, the hill, the trees, and the flowers are there. The trees are still lumps, and the grass is a repeating tile. |
| Same camera at the end of the flight | Met on December 1 (position gap 0). The path was not rebuilt on December 7, only the speeds. |
| Other hardware, sound, screen reader | Not done. |

---

## 4. Where we are struggling

**The cloud is the weak beat.** Speeding it up made it shorter. It did not make it a cloud. It is grey sheets. A viewer who could see through the veil would also see a real cut: the space camera and the land camera are not the same shot, and the grade changes there. The veil is what hides that.

**The pasture is a first pass at the painting, not the painting.** The first try at the hills was wrong in a way that mattered: a ridge of several metres stood just outside the glass, so the window was a wall of grass with no sky. The hills were then pushed out and kept off the flight line. The window now has sky and a hill, and it also looks thin next to the reference. The trees read as simple crowns. The flowers are dots on a tile.

**The house cannot take a wide shot.** That constraint is why the descent is so close to the window. Making the land more beautiful does not make the walls, the roof, or the trees better. Cropping the building out of frame is the current answer, and it is a limit, not a finish.

**Rain is split.** The streaks and the outdoor lines are hidden. Accepting the call still turns the rain sound on (`setRainOn(true)` in `app/room/Room.tsx`). The button in the room can still say "Rain on" over a sunny field. The sound and the picture disagree.

**The old report is stale in places.** Sections 3 to 7 of `PORTFOLIO_PROGRESS.md` still describe a note pad, a flight with no planets, and two different landscapes. Those were true earlier on December 1. They are not the current tree.

**The work is only on this disk.** Section 8 of the progress report is still right: a stray clean or a bad checkout would drop it. No commit was made, because that was the rule.

---

## 5. What still needs improvement

In the order that would change what a visitor actually sees.

1. **The cloud.** Either a shorter, more shaped passage with the ray always readable, or a real volume if a test shows it holds the frame rate. Do not add a full-screen fade to cover it.
2. **The pasture, up close.** The tile repeats, the flowers clump if the shader is loosened, and the trees are the same masses as before with new colours. A nearer crown that frames the sash without blocking the flight would carry more of the reference than another hill.
3. **Rain, one decision.** Either the sunny field is the weather, and the sound stays off unless the visitor asks, or the rain comes back and the field is allowed to be grey again. Both at once is the current bug.
4. **The house and the trees, only as far as the window and the last metres need.** A wide establishing shot is still the wrong fix.
5. **Re-run the December 1 checks on the December 7 tree.** Books, television, routes, and a production recording of the 13.87 second cut. The pasture edit did not touch those systems, and that is not the same as a passing run.
6. **The space-to-land join.** It is a cut inside the cloud. If the cloud gets thin enough to see through, the join has to become one camera move.
7. **Sound, a screen reader, and another machine.** Not tested. The brief asked for a real device, not only headless Chrome on this Mac.
8. **Dead code.** `app/room/arrival.ts` has no imports. Delete it when a pass is being cleaned up, not as its own project.
9. **Commit.** Only when asked. Until then the record of the work is this file, `PORTFOLIO_PROGRESS.md`, and the uncommitted tree.

---

## 6. What was not done

- Before-and-after stills from identical poses against the film as it stood at the start of the assignment.
- Recordings of room rotation, of selecting a book, of the book leaving and returning, and of changing television channels. The December 1 film recording exists. The December 7 cut was stepped and timed, not recorded to video.
- `focus-motion.mjs`, `paths.mjs`, `content.mjs`, `content-shots.mjs`, `book-strip.mjs`, and the journal-stack test were not run in this pass.
- `CONTENT_COVERAGE.md` was not regenerated. The generator's older wording is not a description of the open book.
- A rebake. Not required for the unlit meadow and sky. Required if the lit room changes.
- Any machine other than this one. Any screen reader. A listened-to pass of the sound.

---

## 7. Files

The behaviour above lives mainly in:

- `app/room/world/ray-flight.ts` — the flight, the speeds, the cloud veil
- `app/room/world/earth-surface.ts` — the Earth photograph mixed with the drawn map, and the soft halo
- `app/room/world/study-room.ts` — the meadow, the hills, the trees, the sky, the hidden rain streaks
- `app/room/study.ts` — the unused second solar system removed; the television box sized in whole pixels
- `lib/room-content.ts` — `SPACE_CREDIT`
- `public/room/space/` — Sun, Mercury, Venus, and the licence note

`PORTFOLIO_PROGRESS.md` remains the report for the build up to the afternoon of December 1. Read section 1 of that file together with this one, and treat sections 3 to 7 there as history where they conflict with section 2 here.
