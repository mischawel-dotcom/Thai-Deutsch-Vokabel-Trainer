import { db } from "../../db/db";
import { selectRecentlyLearnedVocabIds } from "../../hooks/quickStartShared";
import { shuffle } from "../../lib/shuffle";
import { potpourriQuestionTarget } from "./engine";
import type { PotpourriCard } from "./types";

export type PotpourriPoolMode = "recent" | "randomLearned";

function toCard(entry: {
  id?: number;
  thai?: string;
  german?: string;
}): PotpourriCard | null {
  if (typeof entry.id !== "number") return null;
  const thai = (entry.thai ?? "").trim();
  const german = (entry.german ?? "").trim();
  if (!thai || !german) return null;
  return { id: entry.id, thai, german };
}

function isLearnedEntry(entry: {
  viewed?: boolean;
  learnedAt?: number;
}): boolean {
  return (
    entry.viewed === true ||
    (typeof entry.learnedAt === "number" && entry.learnedAt > 0)
  );
}

export type PotpourriLoadResult =
  | {
      ok: true;
      pool: PotpourriCard[];
      learnedPool: PotpourriCard[];
      /** Gesamtkatalog für semantische Distraktoren (z.B. alle Wochentage). */
      catalogPool: PotpourriCard[];
      target: number;
    }
  | { ok: false; message: string };

/**
 * Lädt Potpourri-Pool, gelernte Distraktoren und Gesamtkatalog.
 * `recent` = zuletzt gelernt (`learnedAt`); `randomLearned` = Zufall aus gelernten.
 */
export async function loadPotpourriCards(
  limit: number,
  mode: PotpourriPoolMode = "recent"
): Promise<PotpourriLoadResult> {
  const safeLimit = Math.max(1, Math.floor(limit));
  const vocab = await db.vocab.toArray();

  let poolIds: number[] = [];

  if (mode === "randomLearned") {
    const learnedIds = vocab
      .filter((entry) => isLearnedEntry(entry) && typeof entry.id === "number")
      .map((entry) => entry.id as number);
    if (learnedIds.length === 0) {
      return {
        ok: false,
        message:
          "Keine gelernten Karten. Markiere zuerst Vokabeln unter Lernen als gelernt.",
      };
    }
    poolIds = shuffle(learnedIds).slice(0, Math.min(safeLimit, learnedIds.length));
  } else {
    poolIds = await selectRecentlyLearnedVocabIds(vocab, safeLimit);
    if (poolIds.length === 0) {
      return {
        ok: false,
        message:
          "Keine Karten mit Learn-Markierung. Markiere zuerst Vokabeln unter Lernen als gelernt.",
      };
    }
  }

  const byId = new Map(
    vocab
      .filter((entry) => typeof entry.id === "number")
      .map((entry) => [entry.id as number, entry])
  );

  const pool: PotpourriCard[] = [];
  for (const id of poolIds) {
    const card = toCard(byId.get(id) ?? {});
    if (card) pool.push(card);
  }

  const catalogPool = vocab
    .map((entry) => toCard(entry))
    .filter((card): card is PotpourriCard => card != null);

  const learnedPool = vocab
    .filter((entry) => isLearnedEntry(entry) && typeof entry.id === "number")
    .map((entry) => toCard(entry))
    .filter((card): card is PotpourriCard => card != null);

  if (pool.length === 0) {
    return {
      ok: false,
      message:
        mode === "randomLearned"
          ? "Die zufällig gewählten gelernten Karten haben unvollständige Texte."
          : "Die zuletzt gelernten Karten haben unvollständige Texte.",
    };
  }

  if (learnedPool.length < 4 && catalogPool.length < 4) {
    return {
      ok: false,
      message:
        "Für 4 Antwortmöglichkeiten brauchst du mindestens 4 Karten mit Thai und Deutsch.",
    };
  }

  // Zielpunkte = 2 Abfragen pro Karte
  return {
    ok: true,
    pool,
    learnedPool,
    catalogPool,
    target: potpourriQuestionTarget(pool.length),
  };
}
