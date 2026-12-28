import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import type { VocabEntry } from "../db/db";
import {
  countLearnedVocabByLesson,
  filterVocabByLessons,
  parseQuickStartLimit,
} from "./quickStartShared";

function entry(id: number, lesson: number, viewed = false): VocabEntry {
  return {
    id,
    thai: `t${id}`,
    german: `d${id}`,
    lesson,
    viewed,
    createdAt: 0,
    updatedAt: 0,
  } as VocabEntry;
}

describe("filterVocabByLessons", () => {
  const vocab = [entry(1, 1), entry(2, 2), entry(3, 3)];

  it("gibt ohne Auswahl alle Karten zurück", () => {
    expect(filterVocabByLessons(vocab, undefined)).toEqual(vocab);
    expect(filterVocabByLessons(vocab, [])).toEqual(vocab);
  });

  it("behält nur Karten der gewählten Lektionen", () => {
    expect(filterVocabByLessons(vocab, [1, 3]).map((v) => v.id)).toEqual([1, 3]);
  });
});

describe("parseQuickStartLimit", () => {
  it("liefert bei leerem Feld oder „Alle“ keine Begrenzung", () => {
    expect(parseQuickStartLimit("", "all")).toBeUndefined();
    expect(parseQuickStartLimit("  ", "all")).toBeUndefined();
    expect(parseQuickStartLimit("all", "all")).toBeUndefined();
    expect(parseQuickStartLimit("0", "all")).toBeUndefined();
  });

  it("übernimmt eine eingegebene Anzahl", () => {
    expect(parseQuickStartLimit("50", "all")).toBe(50);
  });
});

describe("countLearnedVocabByLesson", () => {
  it("zählt gelernte Karten je Lektion und listet auch Lektionen ohne gelernte Karten", () => {
    const vocab = [entry(1, 2, true), entry(2, 1, true), entry(3, 1), entry(4, 1, true), entry(5, 3)];
    expect(countLearnedVocabByLesson(vocab)).toEqual([
      { lesson: 1, count: 2 },
      { lesson: 2, count: 1 },
      { lesson: 3, count: 0 },
    ]);
  });
});
