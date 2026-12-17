# Approach experiment (isolated) — Uasin Gishu → room

**Status:** experiment only. Does **not** modify production `ray-flight.ts`.

## Goal

Test appendix ADR-01 Option B / C for the **final approach only**: an authored Blender camera path whose last frame matches the interactive study rest camera, then hand off to the live room.

## Match target (production rest pose)

From `ray-flight.ts` / study room:

| Field | Value |
|---|---|
| Position | `(0.04, 1.02, 0.28)` |
| Look-at | `(0.08, 0.92, -0.7)` |
| FOV | `40` (settle end) |

## How to run the Blender path author

```bash
/opt/homebrew/bin/blender -b -P tools/approach-experiment/export-approach-camera.py
```

Writes:

- `tools/approach-experiment/out/approach-camera.json` — samples of location, rotation, FOV
- `tools/approach-experiment/out/final-frame-match.json` — delta vs production rest pose

## Evaluation matrix (fill after first export + review)

| Criterion | Live flight (prod) | Authored approach (this experiment) |
|---|---|---|
| Visual continuity into rest | Weak (sky/house pop, live shaders) | TBD — should match last frame by construction |
| Rendering cost at runtime | Full Three flight every visit | Decode short clip or scrub JSON poses |
| Download size | Geometry + textures already in bundle | + video or pose JSON (+ optional EXR/plate) |
| Maintainability | One TS curve to tune | DCC + export pipeline + seam QA |

## Decision rule

Adopt into production **only if** final-frame match error is below thresholds in `final-frame-match.json` **and** a side-by-side recording shows fewer one-frame pops than live `ray-flight` for the last 2.5s.
