import { describe, expect, it } from "vitest";
import {
  buildPotpourriQueue,
  createPotpourriQuestion,
  createQuestionForQueueItem,
  isPotpourriAudioMode,
  isPotpourriWon,
  nextPotpourriScore,
  potpourriQuestionTarget,
} from "./engine";
import type { PotpourriCard } from "./types";

const cards: PotpourriCard[] = [
  { id: 1, thai: "น้ำ", german: "Wasser" },
  { id: 2, thai: "ข้าว", german: "Reis" },
  { id: 3, thai: "บ้าน", german: "Haus" },
  { id: 4, thai: "รถ", german: "Auto" },
  { id: 5, thai: "แมว", german: "Katze" },
];

const weekdays: PotpourriCard[] = [
  { id: 11, thai: "วันจันทร์", german: "Montag" },
  { id: 12, thai: "วันอังคาร", german: "Dienstag" },
  { id: 13, thai: "วันพุธ", german: "Mittwoch" },
  { id: 14, thai: "วันศุกร์", german: "Freitag" },
];

describe("Punkte", () => {
  it("gibt +1 für richtig und -3 für falsch, nie unter 0", () => {
    expect(nextPotpourriScore(4, true)).toBe(5);
    expect(nextPotpourriScore(4, false)).toBe(1);
    expect(nextPotpourriScore(2, false)).toBe(0);
  });

  it("ist gewonnen, sobald das Ziel erreicht ist", () => {
    expect(isPotpourriWon(9, 10)).toBe(false);
    expect(isPotpourriWon(10, 10)).toBe(true);
    expect(isPotpourriWon(0, 0)).toBe(false);
  });

  it("verlangt zwei Fragen pro Karte", () => {
    expect(potpourriQuestionTarget(5)).toBe(10);
    expect(potpourriQuestionTarget(-1)).toBe(0);
  });
});

describe("buildPotpourriQueue", () => {
  it("fragt jede Karte genau zweimal ab: einmal per Audio, einmal als Text", () => {
    const queue = buildPotpourriQueue(cards);
    expect(queue).toHaveLength(cards.length * 2);
    for (const card of cards) {
      const items = queue.filter((item) => item.entryId === card.id);
      expect(items).toHaveLength(2);
      expect(items.filter((item) => item.mode === "AUDIO_TH_DE")).toHaveLength(1);
      expect(items.filter((item) => !isPotpourriAudioMode(item.mode))).toHaveLength(1);
    }
  });

  it("liest nie Deutsch vor", () => {
    const queue = buildPotpourriQueue(cards);
    expect(queue.some((item) => item.mode === "AUDIO_DE_TH")).toBe(false);
  });
});

describe("createPotpourriQuestion", () => {
  it("baut vier verschiedene Antworten inklusive der richtigen", () => {
    const question = createPotpourriQuestion(cards, cards, cards, 1, "TH_DE");
    expect(question).not.toBeNull();
    expect(question!.correctAnswer).toBe("Wasser");
    expect(question!.promptText).toBe("น้ำ");
    expect(question!.options).toHaveLength(4);
    expect(new Set(question!.options).size).toBe(4);
    expect(question!.options).toContain("Wasser");
    expect(question!.answerIsThai).toBe(false);
  });

  it("zeigt bei Audio keinen Text, liest aber Thai vor", () => {
    const question = createPotpourriQuestion(cards, cards, cards, 2, "AUDIO_TH_DE");
    expect(question).toMatchObject({ promptText: "", speakText: "ข้าว", speakLang: "th-TH", correctAnswer: "Reis" });
  });

  it("fragt bei Deutsch → Thai die Thai-Antwort ab", () => {
    const question = createPotpourriQuestion(cards, cards, cards, 3, "DE_TH");
    expect(question).toMatchObject({ promptText: "Haus", correctAnswer: "บ้าน", answerIsThai: true });
  });

  it("liefert null, wenn es weniger als drei falsche Antworten gibt", () => {
    const small = cards.slice(0, 3);
    expect(createPotpourriQuestion(small, small, small, 1, "TH_DE")).toBeNull();
  });

  it("nimmt bei Wochentagen andere Wochentage als falsche Antworten", () => {
    const catalog = [...cards, ...weekdays];
    for (let i = 0; i < 20; i += 1) {
      const question = createPotpourriQuestion(weekdays, cards, catalog, 11, "TH_DE");
      expect(question!.options.sort()).toEqual(["Dienstag", "Freitag", "Mittwoch", "Montag"]);
    }
  });

  it("liefert null für eine Karte, die nicht im Pool ist", () => {
    expect(createPotpourriQuestion(cards, cards, cards, 999, "TH_DE")).toBeNull();
  });
});

describe("createQuestionForQueueItem", () => {
  it("verwendet den geplanten Modus, wenn möglich", () => {
    const question = createQuestionForQueueItem({ entryId: 4, mode: "DE_TH" }, cards, cards, cards);
    expect(question).toMatchObject({ entryId: 4, mode: "DE_TH" });
  });

  it("weicht auf die andere Textrichtung aus, wenn die geplante nicht genug Antworten hat", () => {
    const pool: PotpourriCard[] = [
      { id: 1, thai: "ก", german: "gleich" },
      { id: 2, thai: "ข", german: "gleich" },
      { id: 3, thai: "ค", german: "gleich" },
      { id: 4, thai: "ง", german: "anders" },
    ];
    const question = createQuestionForQueueItem({ entryId: 4, mode: "TH_DE" }, pool, pool, pool);
    expect(question).toMatchObject({ entryId: 4, mode: "DE_TH", correctAnswer: "ง" });
  });
});
