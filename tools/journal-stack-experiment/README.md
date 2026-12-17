# Journal stack visual experiment (isolated)

Uses the **same** inventory math as production (`app/room/world/inventory.ts`) without modifying the room.

## Run node proof (already green in prod tools)

```bash
node tools/test-journal-stack.mjs
```

## Browser demo

```bash
npx --yes serve tools/journal-stack-experiment -p 3457
```

Buttons: remove middle (index 2), return, interrupt mid-lift, Esc.

## Required capture before calling inventory “done”

Screen recording: middle journal lifts → stack settles → reading pose → notepad open → Esc reverse / interrupt.

Then extend the same API to shelf books (separate PR / approval).
