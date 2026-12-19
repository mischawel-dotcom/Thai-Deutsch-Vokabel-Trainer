import { describe, expect, it } from "vitest";
import type { VocabEntry } from "../../db/db";
import { applyCefrFirstFilter, compareCefrLearnOrder } from "./cefrFirst";
import { DEFAULT_VOCAB } from "../../data/defaultVocab";

function entry(id: number, tags: string[], viewed = false): VocabEntry {
  return { id, thai: `t${id}`, german: `d${id}`, tags, viewed, createdAt: 0, updatedAt: 0 };
}

const ids = (entries: VocabEntry[]) => entries.map((e) => e.id);

describe("applyCefrFirstFilter", () => {
  it("blendet A2 aus, solange noch A1-Karten ungelernt sind", () => {
    const result = applyCefrFirstFilter([
      entry(1, ["A1"], true),
      entry(2, ["A1"]),
      entry(3, ["A2"]),
      entry(4, ["Food"]),
    ]);
    expect(result.activeGate).toBe("A1");
    expect(ids(result.entries)).toEqual([1, 2, 4]);
  });

  it("zeigt alles, sobald alle A1-Karten gelernt sind", () => {
    const result = applyCefrFirstFilter([entry(1, ["A1"], true), entry(3, ["A2"]), entry(4, [])]);
    expect(result.activeGate).toBeNull();
    expect(ids(result.entries)).toEqual([1, 3, 4]);
  });

  it("erkennt Stufen unabhängig von Groß-/Kleinschreibung und Leerzeichen", () => {
    const result = applyCefrFirstFilter([entry(1, [" a1 "]), entry(2, ["a2"])]);
    expect(result.activeGate).toBe("A1");
    expect(ids(result.entries)).toEqual([1]);
  });

  it("schließt Eigennamen immer aus", () => {
    const result = applyCefrFirstFilter([
      entry(1, ["A1", "ProperName"]),
      entry(2, ["A2"]),
      entry(3, ["propername"]),
    ]);
    expect(result.activeGate).toBeNull();
    expect(ids(result.entries)).toEqual([2]);
  });

  it("kommt mit Einträgen ohne Tags zurecht", () => {
    const noTags: VocabEntry = { id: 5, thai: "x", german: "y", createdAt: 0, updatedAt: 0 };
    expect(applyCefrFirstFilter([noTags]).entries).toEqual([noTags]);
  });
});

describe("compareCefrLearnOrder", () => {
  it("stellt A1 vor A2, auch wenn die A2-Karte eine kleinere ID hat", () => {
    const cards = [entry(1, ["A2"]), entry(9, ["A1"]), entry(3, ["A1"])];
    expect(cards.sort(compareCefrLearnOrder).map((card) => card.id)).toEqual([3, 9, 1]);
  });
});

describe("Standard-Vokabelliste", () => {
  const level = (entry: VocabEntry) =>
    (entry.tags ?? []).some((tag) => tag.trim().toLowerCase() === "a1") ? "A1" : "A2";

  it("legt alle A1-Karten vor die erste A2-Karte", () => {
    const levels = DEFAULT_VOCAB.map(level);
    const firstA2 = levels.indexOf("A2");
    expect(levels.filter((value) => value === "A1")).toHaveLength(502);
    expect(levels.slice(0, firstA2).every((value) => value === "A1")).toBe(true);
    expect(levels.slice(firstA2).every((value) => value === "A2")).toBe(true);
  });

  it("füllt die Lektionen der Reihe nach mit A1, danach mit A2", () => {
    const byLesson = (lesson: number) => DEFAULT_VOCAB.filter((entry) => entry.lesson === lesson);
    expect(byLesson(1).every((entry) => level(entry) === "A1")).toBe(true);
    expect(byLesson(2).every((entry) => level(entry) === "A1")).toBe(true);
    expect(byLesson(3).slice(0, 102).every((entry) => level(entry) === "A1")).toBe(true);
    expect(byLesson(3).slice(102).every((entry) => level(entry) === "A2")).toBe(true);
    expect(byLesson(4).every((entry) => level(entry) === "A2")).toBe(true);
    expect(byLesson(5).every((entry) => level(entry) === "A2")).toBe(true);
    expect(byLesson(1)).toHaveLength(200);
    expect(byLesson(2)).toHaveLength(200);
    expect(byLesson(3)).toHaveLength(200);
    expect(byLesson(4)).toHaveLength(200);
    expect(byLesson(5)).toHaveLength(274);
  });
});
