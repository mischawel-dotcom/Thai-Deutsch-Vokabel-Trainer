import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db, type SrsProgress } from "../../db/db";
import { importBackup } from "./backup";

const storage = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => void storage.set(key, String(value)),
  removeItem: (key) => void storage.delete(key),
  clear: () => storage.clear(),
  key: (index) => Array.from(storage.keys())[index] ?? null,
  get length() {
    return storage.size;
  },
};

function row(entryId: number, repetitions: number, dueTestPassed?: boolean): SrsProgress {
  return { entryId, ease: 2.5, intervalDays: 1, repetitions, dueAt: 0, updatedAt: 0, dueTestPassed };
}

function backupFile(version: string, progress: SrsProgress[]): File {
  const vocab = progress.map((p) => ({ id: p.entryId, thai: `t${p.entryId}`, german: `d${p.entryId}`, createdAt: 0, updatedAt: 0 }));
  return new File([JSON.stringify({ version, timestamp: 0, vocab, progress })], "backup.json");
}

const passedIds = async () =>
  (await db.progress.toArray()).filter((p) => p.dueTestPassed === true).map((p) => p.entryId).sort();

beforeEach(async () => {
  storage.clear();
  await db.progress.clear();
  await db.vocab.clear();
});

describe("importBackup – bestanden-Markierung", () => {
  it("schreibt bei alten Backups (2.0) Altbestand mit 5+ Wiederholungen als bestanden fest", async () => {
    await importBackup(backupFile("2.0", [row(1, 5), row(2, 4), row(3, 0, true)]));
    expect(await passedIds()).toEqual([1, 3]);
  });

  it("übernimmt bei neuen Backups (2.1) nur ausdrücklich bestandene Karten", async () => {
    await importBackup(backupFile("2.1", [row(1, 5), row(2, 4), row(3, 0, true)]));
    expect(await passedIds()).toEqual([3]);
  });
});
