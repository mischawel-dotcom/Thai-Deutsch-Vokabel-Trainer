import { db } from "../db/db";
import type { VocabEntry } from "../db/db";
import { shuffle } from "../lib/shuffle";

type ProgressTableName = "progress" | "numbersProgress";

export function normalizeOptionalLimit(limit: number | undefined): number | undefined {
  if (typeof limit !== "number" || !Number.isFinite(limit) || limit <= 0) {
    return undefined;
  }
  return Math.floor(limit);
}

/**
 * Noch nicht „fertig getestet“: repetitions &lt; 5.
 * (Kein SRS-dueAt – der Quick-Start „Fällige Karten“ ist zum Aufholen auf 5× gedacht.)
 */
export async function filterDueOrUnfinishedLearnedIds(
  learnedIds: number[],
  progressTable: ProgressTableName
): Promise<number[]> {
  const progressRows = await db.table(progressTable).toArray();
  const eligibleIds = new Set(
    progressRows
      .filter((row) => {
        const entryId = row.entryId;
        if (typeof entryId !== "number") return false;
        const repetitions = typeof row.repetitions === "number" ? row.repetitions : 0;
        return repetitions < 5;
      })
      .map((row) => row.entryId)
      .filter((id): id is number => typeof id === "number")
  );
  return learnedIds.filter((id) => eligibleIds.has(id));
}

/**
 * Vocab für „Fällige Karten“: gelernte Karten, die diesen Test noch nicht bestanden haben.
 * Altbestand mit repetitions >= 5 gilt als bestanden und wird dauerhaft markiert.
 */
export async function filterVocabAwaitingDueTest(learnedIds: number[]): Promise<number[]> {
  if (learnedIds.length === 0) return [];
  const table = db.progress;
  const rows = await table.bulkGet(learnedIds);
  const awaiting: number[] = [];
  const legacyPass: number[] = [];

  learnedIds.forEach((id, idx) => {
    const row = rows[idx];
    const passed = row?.dueTestPassed === true || (row?.repetitions ?? 0) >= 5;
    if (passed) {
      if (row && row.dueTestPassed !== true) legacyPass.push(id);
      return;
    }
    awaiting.push(id);
  });

  if (legacyPass.length > 0) {
    const now = Date.now();
    await Promise.all(
      legacyPass.map(async (id) => {
        const row = await table.get(id);
        if (!row || row.dueTestPassed === true) return;
        await table.put({ ...row, dueTestPassed: true, updatedAt: now });
      })
    );
  }

  return awaiting;
}

/**
 * Zeitpunkt „als gelernt markiert“ unter Lernen (`learnedAt`).
 * Kein Test-Fortschritt, kein generisches `updatedAt` (wird u.a. bei Sync überschrieben).
 */
export function vocabLearnedRecencyScore(entry: VocabEntry): number {
  return typeof entry.learnedAt === "number" && entry.learnedAt > 0 ? entry.learnedAt : 0;
}

/**
 * Vokabeln nach Learn-Markierung, neueste zuerst, begrenzt auf `limit`.
 * Nur Karten mit `learnedAt` (unter Lernen als gelernt markiert).
 */
export async function selectRecentlyLearnedVocabIds(
  vocab: VocabEntry[],
  limit: number
): Promise<number[]> {
  const learned = vocab.filter(
    (entry) =>
      typeof entry.id === "number" &&
      typeof entry.learnedAt === "number" &&
      entry.learnedAt > 0
  );
  if (learned.length === 0) return [];

  const ranked = [...learned].sort((a, b) => {
    const scoreA = vocabLearnedRecencyScore(a);
    const scoreB = vocabLearnedRecencyScore(b);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return (b.id as number) - (a.id as number);
  });

  const safeLimit = Math.max(1, Math.floor(limit));
  return ranked.slice(0, safeLimit).map((entry) => entry.id as number);
}

/**
 * Zufällige Auswahl aus gelernten Karten (`viewed === true`).
 */
export function selectRandomLearnedVocabIds(
  vocab: VocabEntry[],
  limit: number | undefined
): number[] {
  const learnedIds = vocab
    .filter((entry) => entry.viewed === true && typeof entry.id === "number")
    .map((entry) => entry.id as number);
  if (learnedIds.length === 0) return [];
  const shuffled = shuffle(learnedIds);
  if (limit === undefined) return shuffled;
  const safeLimit = Math.max(1, Math.floor(limit));
  return shuffled.slice(0, Math.min(safeLimit, shuffled.length));
}

/**
 * Gelernte Karten (`viewed`) nach Fehlerhäufigkeit: wrongCount absteigend,
 * bei Gleichstand länger nicht gesehen zuerst (`lastReviewed` aufsteigend, fehlend = 0).
 */
export async function selectOftenWrongVocabIds(
  vocab: VocabEntry[],
  limit: number | undefined
): Promise<number[]> {
  const learnedIds = vocab
    .filter((entry) => entry.viewed === true && typeof entry.id === "number")
    .map((entry) => entry.id as number);
  if (learnedIds.length === 0) return [];

  const progressRows = await db.progress.bulkGet(learnedIds);
  const ranked = learnedIds
    .map((id, idx) => {
      const row = progressRows[idx];
      const wrongCount = typeof row?.wrongCount === "number" ? row.wrongCount : 0;
      const lastReviewed =
        typeof row?.lastReviewed === "number" && row.lastReviewed > 0 ? row.lastReviewed : 0;
      return { id, wrongCount, lastReviewed };
    })
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      if (a.lastReviewed !== b.lastReviewed) return a.lastReviewed - b.lastReviewed;
      return a.id - b.id;
    });

  if (limit === undefined) {
    return ranked.map((row) => row.id);
  }
  const safeLimit = Math.max(1, Math.floor(limit));
  return ranked.slice(0, safeLimit).map((row) => row.id);
}

export function buildQuickStartSessionPayload(ids: number[]) {
  const currentRound = shuffle(ids);
  return {
    sessionActive: true,
    queue: ids,
    currentRound,
    roundIndex: 0,
    currentId: currentRound[0] ?? null,
    flipped: false,
    streaks: new Map(ids.map((id) => [id, 0])),
    doneIds: new Set<number>(),
    promptToken: Date.now(),
  };
}

