/**
 * Node proof for authoritative journal stack inventory (Task 4).
 * Run: node tools/test-journal-stack.mjs
 */

function journalCenters(thicknesses, openIndex, base, gap = 0) {
  const centers = thicknesses.map(() => null);
  let cursor = base;
  thicknesses.forEach((thickness, index) => {
    if (index === openIndex) return;
    centers[index] = cursor + thickness / 2;
    cursor += thickness + gap;
  });
  return centers;
}

function createJournalStack(thicknesses, base, gap = 0) {
  const centers = journalCenters(thicknesses, null, base, gap);
  return {
    base,
    gap,
    openIndex: null,
    records: thicknesses.map((thickness, index) => ({
      id: `journal-${index}`,
      index,
      thickness,
      homeY: centers[index],
      phase: "home",
    })),
  };
}

function reflowStack(state) {
  const centers = journalCenters(
    state.records.map((r) => r.thickness),
    state.openIndex,
    state.base,
    state.gap,
  );
  return {
    ...state,
    records: state.records.map((record, index) => ({
      ...record,
      homeY: centers[index],
      phase: state.openIndex === index ? "out" : "home",
    })),
  };
}

function removeFromStack(state, index) {
  return reflowStack({ ...state, openIndex: index });
}

function returnToStack(state) {
  return reflowStack({ ...state, openIndex: null });
}

function interruptStack(state) {
  const closed = reflowStack({ ...state, openIndex: null });
  return {
    ...closed,
    records: closed.records.map((r) => ({ ...r, phase: "home" })),
  };
}

function assertStackGaps(state) {
  const seated = state.records
    .filter((r) => r.homeY !== null)
    .sort((a, b) => a.homeY - b.homeY);
  for (let i = 1; i < seated.length; i += 1) {
    const below = seated[i - 1];
    const above = seated[i];
    const gap = above.homeY - below.thickness / 2 - (below.homeY + below.thickness / 2);
    if (Math.abs(gap - state.gap) > 1e-9) {
      return { ok: false, detail: `bad gap ${gap}` };
    }
  }
  if (state.openIndex !== null && state.records[state.openIndex].homeY !== null) {
    return { ok: false, detail: "open still seated" };
  }
  return { ok: true, detail: "ok" };
}

const thicknesses = [0.036, 0.036, 0.036, 0.036, 0.036];
const base = 0.76;
const gap = 0.004;
let stack = createJournalStack(thicknesses, base, gap);
const closed = assertStackGaps(stack);
if (!closed.ok) throw new Error(`closed stack failed: ${closed.detail}`);

// Middle-of-stack removal (index 2).
stack = removeFromStack(stack, 2);
const mid = assertStackGaps(stack);
if (!mid.ok) throw new Error(`middle remove failed: ${mid.detail}`);
if (stack.openIndex !== 2) throw new Error("openIndex not 2");
if (stack.records[2].homeY !== null) throw new Error("removed volume still has homeY");
const seatedY = stack.records.filter((r) => r.homeY !== null).map((r) => r.homeY);
if (seatedY.length !== 4) throw new Error("expected 4 seated");

// Interrupt mid-removal (simulates Esc): force closed.
stack = interruptStack(stack);
const afterInterrupt = assertStackGaps(stack);
if (!afterInterrupt.ok) throw new Error(`interrupt failed: ${afterInterrupt.detail}`);
if (stack.openIndex !== null) throw new Error("interrupt left openIndex");
if (!stack.records.every((r) => r.phase === "home" && r.homeY !== null)) {
  throw new Error("interrupt did not restore all home phases");
}

// Remove again then orderly return.
stack = removeFromStack(stack, 2);
stack = returnToStack(stack);
const returned = assertStackGaps(stack);
if (!returned.ok) throw new Error(`return failed: ${returned.detail}`);

console.log(
  JSON.stringify(
    {
      ok: true,
      tests: ["closed layout", "middle remove (index 2)", "interrupt recovery", "return reflow"],
      final: stack.records.map((r) => ({ id: r.id, homeY: r.homeY, phase: r.phase })),
    },
    null,
    2,
  ),
);
