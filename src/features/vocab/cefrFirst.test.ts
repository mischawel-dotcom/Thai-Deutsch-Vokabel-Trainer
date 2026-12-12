import { describe, expect, it } from "vitest";
import type { VocabEntry } from "../../db/db";
import { applyCefrFirstFilter } from "./cefrFirst";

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
