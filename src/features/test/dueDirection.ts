import type { LearnDirection } from "@/lib/sessionTypes";

/** Richtige Antworten pro Richtung, bis eine Richtung in „Fällige Karten“ sitzt. */
export const DUE_DIRECTION_TARGET = 3;

export type DueDirectionCounts = {
  thDe: number;
  deTh: number;
};

export function emptyDueDirectionCounts(): DueDirectionCounts {
  return { thDe: 0, deTh: 0 };
}

/**
 * Solange beide Richtungen offen sind: Zufall.
 * Ist eine Richtung bei 3, nur noch die andere.
 */
export function pickDuePromptDirection(counts: DueDirectionCounts): LearnDirection {
  const thDone = counts.thDe >= DUE_DIRECTION_TARGET;
  const deDone = counts.deTh >= DUE_DIRECTION_TARGET;
  if (thDone && !deDone) return "DE_TH";
  if (deDone && !thDone) return "TH_DE";
  return Math.random() < 0.5 ? "TH_DE" : "DE_TH";
}

export function applyDueDirectionAnswer(
  counts: DueDirectionCounts,
  direction: LearnDirection,
  correct: boolean
): { counts: DueDirectionCounts; done: boolean } {
  if (!correct) {
    return { counts: emptyDueDirectionCounts(), done: false };
  }
  const next: DueDirectionCounts = {
    thDe: counts.thDe + (direction === "TH_DE" ? 1 : 0),
    deTh: counts.deTh + (direction === "DE_TH" ? 1 : 0),
  };
  const done = next.thDe >= DUE_DIRECTION_TARGET && next.deTh >= DUE_DIRECTION_TARGET;
  return { counts: next, done };
}
