# Cloud → window continuity experiment (isolated)

Uses the authored approach samples already proven to match rest:

- `tools/approach-experiment/out/approach-camera.json`
- `tools/approach-experiment/out/final-frame-match.json` (0 m / 0° FOV)

## Goal

Demonstrate a **continuous** highland/cloud → window → rest segment without boolean cosmos/house pops.

## Do not

- Extend the full Sun→Earth flight until this segment passes visually.
- Replace production `ray-flight.ts` without approval.

## Next steps in this folder

1. Load last N samples from `approach-camera.json`.
2. Scrub with shared ease; keep house/shell visibility continuous.
3. Capture side-by-side vs production scrub at 0.88–1.0.

## Checklist (Priority 3)

- [ ] Camera position/orientation match  
- [ ] FOV match  
- [ ] Exposure / tone mapping  
- [ ] Visible room geometry  
- [ ] Lighting  
- [ ] Focus distance (when DoF exists)  
- [ ] Window framing  
