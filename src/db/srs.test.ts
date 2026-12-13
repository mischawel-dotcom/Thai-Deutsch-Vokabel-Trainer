import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db, type SrsProgress } from "./db";
import {
  ensureProgressForEntries,
  gradeCard,
  gradeNumberCard,
  isVocabTestPassed,
  markDueTestPassed,
  nextProgress,
} from "./srs";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-12T10:00:00").getTime();

function progress(overrides: Partial<SrsProgress> = {}): SrsProgress {
  return {
    entryId: 1,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: NOW,
    wrongCount: 0,
    updatedAt: NOW,
    ...overrides,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("nextProgress", () => {
  it("startet eine neue Karte mit Standardwerten", () => {
    const next = nextProgress(undefined, 2);
    expect(next).toMatchObject({
      ease: 2.5,
      repetitions: 1,
      intervalDays: 1,
      wrongCount: 0,
      lastGrade: 2,
      dueAt: NOW + DAY,
      updatedAt: NOW,
    });
  });

  it("setzt bei falscher Antwort zurück und legt die Karte in 10 Minuten wieder vor", () => {
    const next = nextProgress(progress({ repetitions: 4, intervalDays: 20, ease: 2.5, wrongCount: 2 }), 0);
    expect(next.repetitions).toBe(0);
    expect(next.intervalDays).toBe(0);
    expect(next.ease).toBeCloseTo(2.3);
    expect(next.wrongCount).toBe(3);
    expect(next.dueAt).toBe(NOW + 10 * 60 * 1000);
    expect(next.lastGrade).toBe(0);
  });

  it("zählt wrongCount auch bei altem Fortschritt ohne das Feld", () => {
    const legacy = progress();
    delete legacy.wrongCount;
    expect(nextProgress(legacy, 0).wrongCount).toBe(1);
    expect(nextProgress(legacy, 2).wrongCount).toBe(0);
  });

  it("lässt wrongCount bei richtigen Antworten unverändert", () => {
    expect(nextProgress(progress({ wrongCount: 5 }), 3).wrongCount).toBe(5);
  });

  it("verwendet 3 bzw. 4 Tage bei der zweiten Wiederholung", () => {
    const afterFirst = progress({ repetitions: 1, intervalDays: 1 });
    expect(nextProgress(afterFirst, 2).intervalDays).toBe(3);
    expect(nextProgress(afterFirst, 1).intervalDays).toBe(3);
    expect(nextProgress(afterFirst, 3).intervalDays).toBe(4);
  });

  it("multipliziert ab der dritten Wiederholung je nach Bewertung", () => {
    const base = progress({ repetitions: 2, intervalDays: 10, ease: 2.5 });

    const hard = nextProgress(base, 1);
    expect(hard.ease).toBeCloseTo(2.45);
    expect(hard.intervalDays).toBe(12);

    const good = nextProgress(base, 2);
    expect(good.ease).toBe(2.5);
    expect(good.intervalDays).toBe(25);

    const easy = nextProgress(base, 3);
    expect(easy.ease).toBeCloseTo(2.55);
    expect(easy.intervalDays).toBe(Math.round(10 * 2.55 * 1.3));
    expect(easy.dueAt).toBe(NOW + easy.intervalDays * DAY);
  });

  it("hält ease zwischen 1.3 und 3.0", () => {
    expect(nextProgress(progress({ ease: 1.35 }), 0).ease).toBe(1.3);
    expect(nextProgress(progress({ ease: 1.3 }), 1).ease).toBe(1.3);
    expect(nextProgress(progress({ ease: 3.0 }), 3).ease).toBe(3.0);
  });

  it("vergibt nie weniger als einen Tag", () => {
    const next = nextProgress(progress({ repetitions: 5, intervalDays: 0, ease: 1.3 }), 1);
    expect(next.intervalDays).toBe(1);
  });

  it("verändert den übergebenen Fortschritt nicht", () => {
    const prev = progress({ repetitions: 2, intervalDays: 10 });
    const snapshot = { ...prev };
    nextProgress(prev, 3);
    expect(prev).toEqual(snapshot);
  });

  it("behält unbekannte Felder wie dueTestPassed bei", () => {
    expect(nextProgress(progress({ dueTestPassed: true }), 0).dueTestPassed).toBe(true);
  });
});

describe("isVocabTestPassed", () => {
  it("gilt nach bestandenem Fällige-Test oder ab 5 Wiederholungen", () => {
    expect(isVocabTestPassed(progress({ dueTestPassed: true, repetitions: 0 }))).toBe(true);
    expect(isVocabTestPassed(progress({ repetitions: 5 }))).toBe(true);
    expect(isVocabTestPassed(progress({ repetitions: 4 }))).toBe(false);
    expect(isVocabTestPassed(undefined)).toBe(false);
  });
});

describe("Fortschritt in der Datenbank", () => {
  beforeEach(async () => {
    await db.progress.clear();
    await db.numbersProgress.clear();
  });

  it("ensureProgressForEntries legt nur fehlende Einträge an und ignoriert ungültige IDs", async () => {
    await db.progress.put(progress({ entryId: 1, repetitions: 3 }));
    await ensureProgressForEntries([1, 2, 2, 0, -5, Number.NaN]);

    expect(await db.progress.count()).toBe(2);
    expect((await db.progress.get(1))?.repetitions).toBe(3);
    expect(await db.progress.get(2)).toMatchObject({ repetitions: 0, ease: 2.5, wrongCount: 0 });
  });

  it("gradeCard speichert den neuen Stand", async () => {
    await gradeCard(7, 2);
    expect(await db.progress.get(7)).toMatchObject({
      entryId: 7,
      repetitions: 1,
      lastReviewed: NOW,
    });
  });

  it("gradeCard behält „Fällige bestanden“ auch nach einer falschen Antwort", async () => {
    await db.progress.put(progress({ entryId: 3, dueTestPassed: true, repetitions: 2 }));
    await gradeCard(3, 0);
    expect((await db.progress.get(3))?.dueTestPassed).toBe(true);
  });

  it("gradeCard setzt „Fällige bestanden“ ab 5 Wiederholungen dauerhaft", async () => {
    await db.progress.put(progress({ entryId: 4, repetitions: 5, intervalDays: 30 }));
    await gradeCard(4, 0);
    const stored = await db.progress.get(4);
    expect(stored?.repetitions).toBe(0);
    expect(stored?.dueTestPassed).toBe(true);
    expect(isVocabTestPassed(stored)).toBe(true);
  });

  it("gradeCard setzt „Fällige bestanden“ nicht bei weniger als 5 Wiederholungen", async () => {
    await db.progress.put(progress({ entryId: 5, repetitions: 4, intervalDays: 10 }));
    await gradeCard(5, 3);
    expect((await db.progress.get(5))?.dueTestPassed).toBeUndefined();
  });

  it("markDueTestPassed legt fehlenden Fortschritt an", async () => {
    await markDueTestPassed(9);
    expect(await db.progress.get(9)).toMatchObject({ dueTestPassed: true, repetitions: 0 });
  });

  it("markDueTestPassed lässt den übrigen Fortschritt unverändert", async () => {
    await db.progress.put(progress({ entryId: 10, repetitions: 3, intervalDays: 8, ease: 2.2 }));
    await markDueTestPassed(10);
    expect(await db.progress.get(10)).toMatchObject({
      dueTestPassed: true,
      repetitions: 3,
      intervalDays: 8,
      ease: 2.2,
    });
  });

  it("gradeNumberCard schreibt in den Zahlen-Fortschritt, nicht in den Vokabel-Fortschritt", async () => {
    await gradeNumberCard(11, 2);
    expect(await db.numbersProgress.get(11)).toMatchObject({ repetitions: 1 });
    expect(await db.progress.get(11)).toBeUndefined();
  });
});
