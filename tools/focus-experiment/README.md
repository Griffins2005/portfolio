# FocusDirector experiment (isolated)

**Status:** Isolated from production `study-room.ts`.  
**Goal:** Prove interruptible, single-timeline camera focus with snap + reduced-motion.

## Run

```bash
# Open in browser (static) or via Next public copy:
npx --yes serve tools/focus-experiment -p 3456
# → http://localhost:3456
```

## Recordings required before production wire

1. Overview → CRT → Overview  
2. Overview → Library → Reading → Overview  
3. Overview → TV → Overview  
4. Interrupt halfway → other target  

Pass criteria: no jitter after settle, no competing updates, Esc → overview, reduced-motion snaps.

## API sketch

See `focus-director.ts` — `go(name)`, `cancel()`, `tick(dt)`, `settled`, `reducedMotion`.
