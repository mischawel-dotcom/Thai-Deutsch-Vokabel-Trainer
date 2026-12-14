import "fake-indexeddb/auto";
import Dexie from "dexie";
import { describe, expect, it } from "vitest";

const DB_NAME = "thaiVocabTrainer_v4";

describe("Datenbank-Version 11", () => {
  it("schreibt „bestanden“ für Altbestand mit 5+ Wiederholungen einmalig fest", async () => {
    const legacy = new Dexie(DB_NAME);
    legacy.version(10).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
      numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
      numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
      sentencesVocab: "++id, thai, german, lesson, rangeStart, rangeEnd, viewed, createdAt, updatedAt",
      sentencesProgress: "entryId, dueAt, lastReviewed, updatedAt",
    });
    const base = { ease: 2.5, intervalDays: 1, dueAt: 0, updatedAt: 0 };
    await legacy.table("progress").bulkPut([
      { ...base, entryId: 1, repetitions: 5 },
      { ...base, entryId: 2, repetitions: 4 },
      { ...base, entryId: 3, repetitions: 0, dueTestPassed: true },
      { ...base, entryId: 4, repetitions: 9 },
    ]);
    await legacy.table("numbersProgress").put({ ...base, entryId: 1, repetitions: 7 });
    legacy.close();

    const { db } = await import("./db");
    const rows = await db.progress.toArray();
    const passed = (id: number) => rows.find((row) => row.entryId === id)?.dueTestPassed === true;

    expect(db.verno).toBe(11);
    expect(passed(1)).toBe(true);
    expect(passed(2)).toBe(false);
    expect(passed(3)).toBe(true);
    expect(passed(4)).toBe(true);
    expect(rows.find((row) => row.entryId === 1)?.repetitions).toBe(5);
    expect((await db.numbersProgress.get(1))?.dueTestPassed).toBeUndefined();
  });
});
