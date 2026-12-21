import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db, type VocabEntry } from "../../db/db";
import { reconcileDefaultVocab } from "./reconcileDefaultVocab";

function card(partial: Partial<VocabEntry> & Pick<VocabEntry, "thai" | "german">): VocabEntry {
  return {
    lesson: 1,
    tags: ["A1"],
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

beforeEach(async () => {
  await db.vocab.clear();
  await db.progress.clear();
});

describe("reconcileDefaultVocab", () => {
  it("übernimmt eine neue Lautschrift auf die bestehende Karte", async () => {
    const id = await db.vocab.add(
      card({ thai: "แดด", german: "Sonne", transliteration: "phra athit", viewed: true, lesson: 2 })
    );
    await db.progress.put({
      entryId: id,
      ease: 2.5,
      intervalDays: 10,
      repetitions: 6,
      dueAt: 1,
      dueTestPassed: true,
      updatedAt: 1,
    });

    await reconcileDefaultVocab([
      card({ thai: "แดด", german: "Sonne", transliteration: "daet", lesson: 2 }),
    ]);

    const rows = await db.vocab.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id, transliteration: "daet", viewed: true });
    expect(await db.progress.get(id)).toMatchObject({ dueTestPassed: true, repetitions: 6 });
  });

  it("entfernt die Dublette und behält den Lernfortschritt der alten Karte", async () => {
    const oldId = await db.vocab.add(
      card({ thai: "รถเมล์", german: "Bus", transliteration: "rot bat", viewed: true, lesson: 3 })
    );
    const newId = await db.vocab.add(
      card({ thai: "รถเมล์", german: "Bus", transliteration: "rot me", viewed: false, lesson: 3 })
    );
    await db.progress.put({
      entryId: oldId,
      ease: 2.5,
      intervalDays: 8,
      repetitions: 5,
      dueAt: 1,
      dueTestPassed: true,
      updatedAt: 1,
    });
    await db.progress.put({
      entryId: newId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: 1,
      updatedAt: 1,
    });

    await reconcileDefaultVocab([
      card({ thai: "รถเมล์", german: "Bus", transliteration: "rot me", lesson: 3 }),
    ]);

    const rows = await db.vocab.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: oldId, transliteration: "rot me", viewed: true });
    expect(await db.vocab.get(newId)).toBeUndefined();
    expect(await db.progress.get(oldId)).toMatchObject({ dueTestPassed: true, repetitions: 5 });
    expect(await db.progress.get(newId)).toBeUndefined();
  });

  it("übernimmt die korrigierte Thai-Schreibweise und behält den Lernstand", async () => {
    const id = await db.vocab.add(
      card({
        thai: "อินเทอร์เณ็ต",
        german: "Internet",
        transliteration: "in-thoe-noet",
        viewed: true,
        lesson: 4,
      })
    );
    await db.progress.put({
      entryId: id,
      ease: 2.5,
      intervalDays: 6,
      repetitions: 4,
      dueAt: 1,
      dueTestPassed: true,
      updatedAt: 1,
    });

    await reconcileDefaultVocab([
      card({
        thai: "อินเทอร์เน็ต",
        german: "Internet",
        transliteration: "in-thoe-noet",
        lesson: 4,
        exampleThai: "อินเทอร์เน็ตเร็วมาก",
        exampleGerman: "Das Internet ist schnell.",
      }),
    ]);

    const rows = await db.vocab.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id,
      thai: "อินเทอร์เน็ต",
      exampleThai: "อินเทอร์เน็ตเร็วมาก",
      viewed: true,
    });
    expect(await db.progress.get(id)).toMatchObject({ dueTestPassed: true, repetitions: 4 });
  });
});
