import { describe, expect, it, vi } from "vitest";
import {
  applyDueDirectionAnswer,
  DUE_DIRECTION_TARGET,
  emptyDueDirectionCounts,
  pickDuePromptDirection,
} from "./dueDirection";

describe("pickDuePromptDirection", () => {
  it("wählt zufällig, solange beide Richtungen offen sind", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    expect(pickDuePromptDirection({ thDe: 1, deTh: 2 })).toBe("TH_DE");
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    expect(pickDuePromptDirection({ thDe: 1, deTh: 2 })).toBe("DE_TH");
  });

  it("fragt nur noch Deutsch → Thai, wenn Thai → Deutsch fertig ist", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    expect(pickDuePromptDirection({ thDe: DUE_DIRECTION_TARGET, deTh: 0 })).toBe("DE_TH");
  });

  it("fragt nur noch Thai → Deutsch, wenn Deutsch → Thai fertig ist", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    expect(pickDuePromptDirection({ thDe: 2, deTh: DUE_DIRECTION_TARGET })).toBe("TH_DE");
  });
});

describe("applyDueDirectionAnswer", () => {
  it("zählt richtige Antworten nur für die gefragte Richtung", () => {
    const step1 = applyDueDirectionAnswer(emptyDueDirectionCounts(), "TH_DE", true);
    expect(step1).toEqual({ counts: { thDe: 1, deTh: 0 }, done: false });
    const step2 = applyDueDirectionAnswer(step1.counts, "DE_TH", true);
    expect(step2).toEqual({ counts: { thDe: 1, deTh: 1 }, done: false });
  });

  it("setzt bei einer falschen Antwort beide Richtungen auf 0", () => {
    expect(applyDueDirectionAnswer({ thDe: 3, deTh: 2 }, "DE_TH", false)).toEqual({
      counts: { thDe: 0, deTh: 0 },
      done: false,
    });
  });

  it("ist erst fertig, wenn beide Richtungen 3 erreicht haben", () => {
    expect(applyDueDirectionAnswer({ thDe: 3, deTh: 1 }, "DE_TH", true).done).toBe(false);
    expect(applyDueDirectionAnswer({ thDe: 3, deTh: 2 }, "DE_TH", true)).toEqual({
      counts: { thDe: 3, deTh: 3 },
      done: true,
    });
  });

  it("braucht ohne Fehler genau 6 richtige Antworten", () => {
    let counts = emptyDueDirectionCounts();
    let answers = 0;
    let done = false;
    while (!done) {
      const direction = pickDuePromptDirection(counts);
      ({ counts, done } = applyDueDirectionAnswer(counts, direction, true));
      answers += 1;
      expect(answers).toBeLessThanOrEqual(DUE_DIRECTION_TARGET * 2);
    }
    expect(answers).toBe(DUE_DIRECTION_TARGET * 2);
  });

  it("verändert die übergebenen Zähler nicht", () => {
    const counts = { thDe: 1, deTh: 1 };
    applyDueDirectionAnswer(counts, "TH_DE", true);
    expect(counts).toEqual({ thDe: 1, deTh: 1 });
  });
});
