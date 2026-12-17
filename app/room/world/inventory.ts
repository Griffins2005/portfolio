/**
 * Authoritative vertical stack inventory for desk journals.
 * Positions are calculated from thicknesses — not free-form lerps.
 */

export type StackPhase = "home" | "lifting" | "out" | "read" | "returning";

export type JournalRecord = {
  id: string;
  index: number;
  thickness: number;
  /** Authoritative resting center Y while in the stack (null while removed). */
  homeY: number | null;
  phase: StackPhase;
};

export type JournalStackState = {
  base: number;
  gap: number;
  openIndex: number | null;
  records: JournalRecord[];
};

export function journalCenters(thicknesses: readonly number[], openIndex: number | null, base: number, gap = 0) {
  const centers: Array<number | null> = thicknesses.map(() => null);
  let cursor = base;
  thicknesses.forEach((thickness, index) => {
    if (index === openIndex) return;
    centers[index] = cursor + thickness / 2;
    cursor += thickness + gap;
  });
  return centers;
}

/** Build authoritative stack state from thicknesses. */
export function createJournalStack(
  thicknesses: readonly number[],
  base: number,
  gap = 0,
  idPrefix = "journal",
): JournalStackState {
  const centers = journalCenters(thicknesses, null, base, gap);
  return {
    base,
    gap,
    openIndex: null,
    records: thicknesses.map((thickness, index) => ({
      id: `${idPrefix}-${index}`,
      index,
      thickness,
      homeY: centers[index],
      phase: "home" as StackPhase,
    })),
  };
}

/** Recalculate homeY for every volume still in the stack. */
export function reflowStack(state: JournalStackState): JournalStackState {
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
      phase:
        state.openIndex === index
          ? record.phase === "home" || record.phase === "returning"
            ? "lifting"
            : record.phase
          : record.phase === "read" || record.phase === "out" || record.phase === "lifting"
            ? "returning"
            : "home",
    })),
  };
}

/** Remove middle (or any) index — remaining volumes settle via reflow. */
export function removeFromStack(state: JournalStackState, index: number): JournalStackState {
  if (index < 0 || index >= state.records.length) return state;
  if (state.openIndex === index) return state;
  return reflowStack({ ...state, openIndex: index });
}

/** Return the open volume; stack reflows to closed layout. */
export function returnToStack(state: JournalStackState): JournalStackState {
  if (state.openIndex === null) return state;
  return reflowStack({ ...state, openIndex: null });
}

/**
 * Interrupt recovery: cancel any in-flight removal/return and force a closed stack.
 * Idempotent — safe to call on Esc / focus change / double-click.
 */
export function interruptStack(state: JournalStackState): JournalStackState {
  const closed = reflowStack({ ...state, openIndex: null });
  return {
    ...closed,
    records: closed.records.map((record) => ({
      ...record,
      phase: "home",
      homeY: record.homeY,
    })),
  };
}

/** Pure layout assertion helper for tests / audit. */
export function assertStackGaps(state: JournalStackState): { ok: boolean; detail: string } {
  const seated = state.records
    .filter((r) => r.homeY !== null)
    .sort((a, b) => (a.homeY as number) - (b.homeY as number));
  for (let i = 1; i < seated.length; i += 1) {
    const below = seated[i - 1];
    const above = seated[i];
    const gap =
      (above.homeY as number) -
      below.thickness / 2 -
      ((below.homeY as number) + below.thickness / 2);
    if (Math.abs(gap - state.gap) > 1e-6) {
      return { ok: false, detail: `gap between ${below.id} and ${above.id} is ${gap}, expected ${state.gap}` };
    }
  }
  if (state.openIndex !== null) {
    const open = state.records[state.openIndex];
    if (open.homeY !== null) return { ok: false, detail: `open ${open.id} still has homeY` };
  }
  return { ok: true, detail: `${seated.length} seated, open=${state.openIndex}` };
}
