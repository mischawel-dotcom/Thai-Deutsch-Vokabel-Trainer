import { db, type SrsProgress, type VocabEntry } from "../../db/db";

/** Frühere Thai-Schreibweisen, damit der Lernstand beim Korrigieren erhalten bleibt. */
const PREVIOUS_THAI: Record<string, string[]> = {
  อินเทอร์เน็ต: ["อินเทอร์เณ็ต"],
};

function progressScore(row: SrsProgress | undefined, viewed: boolean | undefined): number {
  if (!row) return viewed ? 1 : 0;
  return (
    (row.dueTestPassed === true ? 1_000_000 : 0) +
    (row.repetitions ?? 0) * 1_000 +
    (row.wrongCount ?? 0) * 10 +
    (viewed ? 1 : 0)
  );
}

/**
 * Findet Standardkarten über das Thai-Wort, auch wenn sich die Lautschrift geändert hat.
 * Frühere Schreibweisen bleiben über PREVIOUS_THAI mit der korrigierten Karte verbunden.
 * Sonst legt der Abgleich über Thai+Lautschrift eine zweite Karte an und die alte bleibt liegen.
 * Bei Dubletten bleibt die Karte mit dem Lernfortschritt erhalten.
 */
export async function reconcileDefaultVocab(defaults: VocabEntry[]): Promise<number> {
  const existing = await db.vocab.toArray();
  const byThai = new Map<string, VocabEntry[]>();
  for (const entry of existing) {
    const key = entry.thai.trim();
    const list = byThai.get(key);
    if (list) list.push(entry);
    else byThai.set(key, [entry]);
  }

  const progressRows = await db.progress.toArray();
  const progressById = new Map(progressRows.map((row) => [row.entryId, row]));
  const idsToDelete: number[] = [];
  let updated = 0;

  for (const defaultsEntry of defaults) {
    const thaiKey = defaultsEntry.thai.trim();
    const matches = [
      ...(byThai.get(thaiKey) ?? []),
      ...(PREVIOUS_THAI[thaiKey] ?? []).flatMap((previous) => byThai.get(previous) ?? []),
    ];
    if (matches.length === 0) continue;

    const ranked = [...matches].sort((a, b) => {
      const scoreDiff =
        progressScore(b.id != null ? progressById.get(b.id) : undefined, b.viewed) -
        progressScore(a.id != null ? progressById.get(a.id) : undefined, a.viewed);
      if (scoreDiff !== 0) return scoreDiff;
      return (a.id ?? 0) - (b.id ?? 0);
    });
    const canonical = ranked[0];
    if (canonical.id == null) continue;

    const viewed = matches.some((entry) => entry.viewed === true);
    const learnedAt = matches
      .map((entry) => entry.learnedAt)
      .filter((value): value is number => typeof value === "number")
      .sort((a, b) => a - b)[0];

    const sameContent =
      canonical.thai === defaultsEntry.thai &&
      canonical.german === defaultsEntry.german &&
      (canonical.transliteration ?? "") === (defaultsEntry.transliteration ?? "") &&
      (canonical.pos ?? "") === (defaultsEntry.pos ?? "") &&
      Number(canonical.lesson) === Number(defaultsEntry.lesson) &&
      JSON.stringify(canonical.tags ?? []) === JSON.stringify(defaultsEntry.tags ?? []) &&
      (canonical.exampleThai ?? "") === (defaultsEntry.exampleThai ?? "") &&
      (canonical.exampleGerman ?? "") === (defaultsEntry.exampleGerman ?? "") &&
      canonical.viewed === viewed &&
      canonical.learnedAt === learnedAt;

    if (!sameContent) {
      await db.vocab.update(canonical.id, {
        thai: defaultsEntry.thai,
        german: defaultsEntry.german,
        transliteration: defaultsEntry.transliteration,
        pos: defaultsEntry.pos,
        lesson: defaultsEntry.lesson,
        tags: defaultsEntry.tags,
        exampleThai: defaultsEntry.exampleThai,
        exampleGerman: defaultsEntry.exampleGerman,
        viewed,
        learnedAt,
        updatedAt: Date.now(),
      });
      updated += 1;
    }

    const bestProgress = ranked
      .map((entry) => (entry.id != null ? progressById.get(entry.id) : undefined))
      .find((row) => row != null);
    if (bestProgress && bestProgress.entryId !== canonical.id) {
      await db.progress.put({ ...bestProgress, entryId: canonical.id });
    }

    for (const duplicate of ranked.slice(1)) {
      if (duplicate.id == null) continue;
      idsToDelete.push(duplicate.id);
    }
  }

  if (idsToDelete.length > 0) {
    await db.transaction("rw", db.vocab, db.progress, async () => {
      await db.vocab.bulkDelete(idsToDelete);
      await db.progress.bulkDelete(idsToDelete);
    });
  }

  return updated + idsToDelete.length;
}
