import { describe, expect, it } from "vitest";
import { buildQuestionOrder, createQuestion, getValidBaseEntries } from "./engine";
import type { GameEntry } from "./types";

function entry(id: number, thai: string, german: string): GameEntry {
  return { id, thPrompt: thai, dePrompt: german, thAnswer: thai, deAnswer: german };
}

const pool: GameEntry[] = [
  entry(1, "น้ำ", "Wasser"),
  entry(2, "ข้าว", "Reis"),
  entry(3, "บ้าน", "Haus"),
  entry(4, "รถ", "Auto"),
];

describe("getValidBaseEntries", () => {
  it("akzeptiert Karten mit mindestens drei verschiedenen falschen Antworten", () => {
    expect(getValidBaseEntries(pool, "TH_DE").map((e) => e.id)).toEqual([1, 2, 3, 4]);
  });

  it("verwirft Karten, wenn gleiche Antworten zu wenige Alternativen übrig lassen", () => {
    const withDuplicates = [...pool.slice(0, 3), entry(5, "บ้าน", "Haus")];
    expect(getValidBaseEntries(withDuplicates, "TH_DE")).toEqual([]);
  });
});

describe("buildQuestionOrder", () => {
  it("liefert genau die gewünschte Anzahl", () => {
    expect(buildQuestionOrder([1, 2, 3], 10)).toHaveLength(10);
    expect(buildQuestionOrder([], 5)).toEqual([]);
    expect(buildQuestionOrder([1, 2], 0)).toEqual([]);
  });

  it("nimmt jede Karte einmal pro Durchgang", () => {
    const order = buildQuestionOrder([1, 2, 3, 4], 8);
    expect([...order.slice(0, 4)].sort()).toEqual([1, 2, 3, 4]);
    expect([...order.slice(4)].sort()).toEqual([1, 2, 3, 4]);
  });

  it("wiederholt nie dieselbe Karte direkt hintereinander", () => {
    for (let run = 0; run < 50; run += 1) {
      const order = buildQuestionOrder([1, 2, 3], 30);
      for (let i = 1; i < order.length; i += 1) {
        expect(order[i]).not.toBe(order[i - 1]);
      }
    }
  });
});

describe("createQuestion", () => {
  it("baut eine Frage mit vier verschiedenen Antworten", () => {
    const question = createQuestion(pool, "TH_DE", 2);
    expect(question).toMatchObject({ entryId: 2, prompt: "ข้าว", correctAnswer: "Reis" });
    expect(new Set(question!.options).size).toBe(4);
    expect(question!.options).toContain("Reis");
  });

  it("fragt in Richtung Deutsch → Thai die Thai-Antwort ab", () => {
    expect(createQuestion(pool, "DE_TH", 3)).toMatchObject({ prompt: "Haus", correctAnswer: "บ้าน" });
  });

  it("liefert null bei zu kleinem Pool", () => {
    expect(createQuestion(pool.slice(0, 3), "TH_DE")).toBeNull();
  });
});
