import { describe, expect, it } from "vitest";
import type { NumberEntry, VocabEntry } from "../../db/db";
import { generateNumber } from "../../lib/number-generator";
import {
  buildExamQuestions,
  buildWeightedGeneratedNumberExamEntries,
  getAvailableLessons,
  groupEntriesByLesson,
} from "./engine";

function vocab(id: number, thai: string, german: string, lesson?: number): VocabEntry {
  return { id, thai, german, lesson, createdAt: 0, updatedAt: 0 };
}

function number(id: number, value: number, lesson = 1): NumberEntry {
  const generated = generateNumber(value);
  return { id, ...generated, lesson, createdAt: 0, updatedAt: 0 };
}

const vocabPool = [
  vocab(1, "น้ำ", "Wasser", 1),
  vocab(2, "ข้าว", "Reis", 1),
  vocab(3, "บ้าน", "Haus", 2),
  vocab(4, "รถ", "Auto", 2),
  vocab(5, "แมว", "Katze"),
];

describe("groupEntriesByLesson", () => {
  it("gruppiert nach Lektion, Einträge ohne Lektion unter 0", () => {
    const grouped = groupEntriesByLesson(vocabPool);
    expect(grouped[1].map((e) => e.id)).toEqual([1, 2]);
    expect(grouped[2].map((e) => e.id)).toEqual([3, 4]);
    expect(grouped[0].map((e) => e.id)).toEqual([5]);
  });
});

describe("getAvailableLessons", () => {
  it("listet Lektionen sortiert und ohne Lektion 0", () => {
    const vocabByLesson = groupEntriesByLesson([vocab(1, "a", "b", 10), ...vocabPool]);
    expect(getAvailableLessons("vocab", vocabByLesson, {})).toEqual([1, 2, 10]);
  });

  it("verwendet für Zahlen die Zahlen-Lektionen", () => {
    const numbersByLesson = groupEntriesByLesson([number(1, 5, 3)]);
    expect(getAvailableLessons("numbers", groupEntriesByLesson(vocabPool), numbersByLesson)).toEqual([3]);
  });
});

describe("buildExamQuestions für Vokabeln", () => {
  it("baut pro Karte eine Frage mit vier verschiedenen Antworten", () => {
    const questions = buildExamQuestions(vocabPool, "vocab", "TH_DE");
    expect(questions).toHaveLength(vocabPool.length);
    for (const question of questions) {
      const source = vocabPool.find((v) => v.id === question.entryId)!;
      expect(question.questionText).toBe(source.thai);
      expect(question.correctAnswer).toBe(source.german);
      expect(question.options).toContain(source.german);
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
    }
  });

  it("fragt bei Deutsch → Thai die Thai-Antwort ab", () => {
    const question = buildExamQuestions(vocabPool, "vocab", "DE_TH").find((q) => q.entryId === 3)!;
    expect(question.questionText).toBe("Haus");
    expect(question.correctAnswer).toBe("บ้าน");
  });

  it("enthält keine doppelten Antworten, wenn zwei Karten dieselbe Bedeutung haben", () => {
    const pool = [...vocabPool, vocab(6, "ห้อง", "Haus", 2)];
    for (const question of buildExamQuestions(pool, "vocab", "TH_DE")) {
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  });
});

describe("buildExamQuestions für Zahlen", () => {
  it("nimmt als falsche Antworten Zahlen mit gleich vielen Stellen", () => {
    const pool = [number(1, 42), number(2, 7), number(3, 300)];
    for (const question of buildExamQuestions(pool, "numbers", "TH_DE")) {
      const source = pool.find((n) => n.id === question.entryId)!;
      const digits = String(source.arabic).length;
      expect(question.correctAnswer).toBe(String(source.arabic));
      expect(question.options).toHaveLength(4);
      for (const option of question.options) {
        expect(option).toHaveLength(digits);
      }
    }
  });

  it("zeigt bei Deutsch → Thai die arabische Zahl und erwartet Thai-Ziffern", () => {
    const [question] = buildExamQuestions([number(1, 42)], "numbers", "DE_TH");
    expect(question.questionText).toBe("42");
    expect(question.correctAnswer).toBe("๔๒");
    for (const option of question.options) {
      expect(option).toMatch(/^[๐-๙]{2}$/);
    }
  });
});

describe("buildWeightedGeneratedNumberExamEntries", () => {
  it("erzeugt 100 verschiedene Zahlen, gewichtet nach Größe", () => {
    const entries = buildWeightedGeneratedNumberExamEntries();
    const values = entries.map((e) => e.arabic);
    expect(entries).toHaveLength(100);
    expect(new Set(values).size).toBe(100);
    expect(values.filter((v) => v <= 100)).toHaveLength(60);
    expect(values.filter((v) => v > 100 && v <= 1_000)).toHaveLength(20);
    expect(values.filter((v) => v > 1_000 && v <= 100_000)).toHaveLength(15);
    expect(values.filter((v) => v > 100_000)).toHaveLength(5);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });

  it("vergibt eindeutige IDs, die nicht mit echten Zahlenkarten kollidieren", () => {
    const entries = buildWeightedGeneratedNumberExamEntries();
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    expect(entries.every((e) => (e.id ?? 0) >= 3_000_000_000)).toBe(true);
  });
});
