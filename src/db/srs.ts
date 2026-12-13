import { db } from "./db";

export type Grade = 0 | 1 | 2 | 3;

type SrsProgress = {
  entryId: number;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastGrade?: number;
  lastReviewed?: number;
  wrongCount?: number;
  dueTestPassed?: boolean;
  updatedAt: number;
};

const DAY = 24 * 60 * 60 * 1000;

/** Im Test bestanden: „Fällige Karten“ einmal bestanden oder Altbestand mit 5× richtig in Folge. */
export function isVocabTestPassed(
  row: Pick<SrsProgress, "repetitions" | "dueTestPassed"> | undefined | null
): boolean {
  if (!row) return false;
  return row.dueTestPassed === true || (typeof row.repetitions === "number" && row.repetitions >= 5);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function nextProgress(prev: SrsProgress | undefined, grade: Grade): SrsProgress {
  const now = Date.now();
  const p: SrsProgress = prev ?? {
    entryId: -1,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    wrongCount: 0,
    updatedAt: now,
  };

  let ease = p.ease;
  let repetitions = p.repetitions;
  let intervalDays = p.intervalDays;
  const wrongCount = p.wrongCount ?? 0;

  if (grade === 0) {
    repetitions = 0;
    intervalDays = 0;
    ease = clamp(ease - 0.2, 1.3, 3.0);
    return {
      ...p,
      ease,
      repetitions,
      intervalDays,
      wrongCount: wrongCount + 1,
      dueAt: now + 10 * 60 * 1000,
      lastGrade: grade,
      updatedAt: now,
    };
  }

  repetitions += 1;
  if (grade === 1) ease = clamp(ease - 0.05, 1.3, 3.0);
  if (grade === 3) ease = clamp(ease + 0.05, 1.3, 3.0);

  if (repetitions === 1) intervalDays = 1;
  else if (repetitions === 2) intervalDays = grade === 3 ? 4 : 3;
  else {
    const mult = grade === 1 ? 1.2 : grade === 2 ? ease : ease * 1.3;
    intervalDays = Math.max(1, Math.round(intervalDays * mult));
  }

  return {
    ...p,
    ease,
    repetitions,
    intervalDays,
    wrongCount,
    dueAt: now + intervalDays * DAY,
    lastGrade: grade,
    updatedAt: now,
  };
}

export async function ensureProgress(entryId: number) {
  const existing = await db.table<SrsProgress, number>("progress").get(entryId);
  if (existing) return;
  const now = Date.now();
  await db.table<SrsProgress, number>("progress").put({
    entryId,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    wrongCount: 0,
    updatedAt: now,
  });
}

export async function ensureProgressForEntries(entryIds: number[]) {
  const uniqueIds = Array.from(new Set(entryIds.filter((id) => Number.isFinite(id) && id > 0)));
  if (uniqueIds.length === 0) return;

  const table = db.table<SrsProgress, number>("progress");
  const existing = await table.bulkGet(uniqueIds);
  const now = Date.now();

  const missing = uniqueIds
    .filter((_, idx) => !existing[idx])
    .map((entryId) => ({
      entryId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now,
      wrongCount: 0,
      updatedAt: now,
    }));

  if (missing.length > 0) {
    await table.bulkPut(missing);
  }
}

export async function ensureProgressForNumberEntries(entryIds: number[]) {
  const uniqueIds = Array.from(new Set(entryIds.filter((id) => Number.isFinite(id) && id > 0)));
  if (uniqueIds.length === 0) return;

  const table = db.table<SrsProgress, number>("numbersProgress");
  const existing = await table.bulkGet(uniqueIds);
  const now = Date.now();

  const missing = uniqueIds
    .filter((_, idx) => !existing[idx])
    .map((entryId) => ({
      entryId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now,
      wrongCount: 0,
      updatedAt: now,
    }));

  if (missing.length > 0) {
    await table.bulkPut(missing);
  }
}

export async function ensureProgressForSentenceEntries(entryIds: number[]) {
  const uniqueIds = Array.from(new Set(entryIds.filter((id) => Number.isFinite(id) && id > 0)));
  if (uniqueIds.length === 0) return;

  const table = db.table<SrsProgress, number>("sentencesProgress");
  const existing = await table.bulkGet(uniqueIds);
  const now = Date.now();

  const missing = uniqueIds
    .filter((_, idx) => !existing[idx])
    .map((entryId) => ({
      entryId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now,
      wrongCount: 0,
      updatedAt: now,
    }));

  if (missing.length > 0) {
    await table.bulkPut(missing);
  }
}

export async function gradeCard(entryId: number, grade: Grade) {
  const table = db.table<SrsProgress, number>("progress");
  const prev = await table.get(entryId);
  const stickyPassed = isVocabTestPassed(prev);
  const next = nextProgress(prev, grade);
  next.entryId = entryId;
  next.lastReviewed = Date.now();
  if (stickyPassed) next.dueTestPassed = true;
  await table.put(next);
}

/** „Fällige Karten“ bestanden. Einmal gesetzt, bleibt das Flag. */
export async function markDueTestPassed(entryId: number) {
  const table = db.table<SrsProgress, number>("progress");
  const prev = await table.get(entryId);
  const now = Date.now();
  if (!prev) {
    await table.put({
      entryId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now,
      wrongCount: 0,
      dueTestPassed: true,
      updatedAt: now,
    });
    return;
  }
  if (prev.dueTestPassed === true) return;
  await table.put({ ...prev, dueTestPassed: true, updatedAt: now });
}

export async function gradeNumberCard(entryId: number, grade: Grade) {
  const table = db.table<SrsProgress, number>("numbersProgress");
  const prev = await table.get(entryId);
  const next = nextProgress(prev, grade);
  next.entryId = entryId;
  next.lastReviewed = Date.now();
  await table.put(next);
}

export async function gradeSentenceCard(entryId: number, grade: Grade) {
  const table = db.table<SrsProgress, number>("sentencesProgress");
  const prev = await table.get(entryId);
  const next = nextProgress(prev, grade);
  next.entryId = entryId;
  next.lastReviewed = Date.now();
  await table.put(next);
}
