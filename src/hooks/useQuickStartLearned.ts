import { useCallback } from "react";
import { db } from "../db/db";
import { ensureProgressForEntries } from "../db/srs";
import type { VocabEntry } from "../db/db";
import { shuffle } from "../lib/shuffle";
import type { SessionDispatch } from "./useSessionState";
import {
  buildQuickStartSessionPayload,
  filterDueOrUnfinishedLearnedIds,
  normalizeOptionalLimit,
  selectOftenWrongVocabIds,
  selectRandomLearnedVocabIds,
  selectRecentlyLearnedVocabIds,
} from "./quickStartShared";

interface UseQuickStartLearnedProps {
  dispatchSession: SessionDispatch;
  setAllVocab: (vocab: VocabEntry[]) => void;
  setStatus: (msg: string) => void;
}

interface QuickStartLearnedOptions {
  includeAllLearned?: boolean;
  /** Neueste gelernte/getestete Karten statt Fälligkeitsfilter */
  recentLearned?: boolean;
  /** Gelernte Karten mit höchstem wrongCount zuerst */
  oftenWrong?: boolean;
  /** Zufällige gelernte Karten (Vokabel Mix) */
  randomLearned?: boolean;
  limit?: number;
}

/**
 * Hook fuer Quick-Start mit gelernten Karten.
 * Standard: gelernte Karten mit repetitions &lt; 5 (Aufholen auf 5×).
 */
export function useQuickStartLearned({
  dispatchSession,
  setAllVocab,
  setStatus,
}: UseQuickStartLearnedProps) {
  const quickStartLearned = useCallback(
    async (options?: QuickStartLearnedOptions) => {
      // Lade alle Vokabeln direkt aus der DB
      const vocab = await db.vocab.toArray();
      const includeAllLearned = options?.includeAllLearned ?? false;
      const recentLearned = options?.recentLearned ?? false;
      const oftenWrong = options?.oftenWrong ?? false;
      const randomLearned = options?.randomLearned ?? false;
      const limit = normalizeOptionalLimit(options?.limit);

      // Ensure progress fuer alle
      const idsToEnsure = vocab
        .map((v) => v.id)
        .filter((id): id is number => typeof id === "number");
      await ensureProgressForEntries(idsToEnsure);

      let ids: number[] = [];

      if (randomLearned) {
        ids = selectRandomLearnedVocabIds(vocab, limit);
        if (ids.length === 0) {
          setStatus(
            "Keine gelernten Karten für „Vokabel Mix“. Lerne zuerst Karten auf der Seite 'Lernen'."
          );
          return;
        }
      } else if (oftenWrong) {
        ids = await selectOftenWrongVocabIds(vocab, limit);
        if (ids.length === 0) {
          setStatus(
            "Keine gelernten Karten für „Kritische Karten“. Lerne zuerst Karten auf der Seite 'Lernen'."
          );
          return;
        }
      } else if (recentLearned) {
        const recentLimit = limit ?? 10;
        ids = await selectRecentlyLearnedVocabIds(vocab, recentLimit);
        if (ids.length === 0) {
          setStatus(
            "Keine Karten mit Learn-Markierung für „Zuletzt gelernt“. Markiere Karten unter Lernen als gelernt (auch erneut, falls nötig)."
          );
          return;
        }
      } else {
        // Filtere auf gelernt (viewed=true)
        const learnedIds = vocab
          .filter((v) => v.viewed === true && typeof v.id === "number")
          .map((v) => v.id as number);

        // Standard: nur faellige gelernte Karten (dueAt <= now)
        ids = learnedIds;
        if (!includeAllLearned) {
          ids = await filterDueOrUnfinishedLearnedIds(learnedIds, "progress");
        }

        if (ids.length === 0) {
          setStatus(
            includeAllLearned
              ? "Keine gelernten Karten verfuegbar. Lerne zuerst Karten auf der Seite 'Lernen'."
              : "Keine offenen gelernten Karten (<5x richtig). Lerne zuerst Karten auf der Seite 'Lernen'."
          );
          return;
        }
      }

      // Update allVocab damit current die Karten finden kann
      setAllVocab(vocab);

      const cardsToUse =
        randomLearned || oftenWrong || recentLearned
          ? shuffle(ids)
          : limit
            ? shuffle(ids).slice(0, limit)
            : shuffle(ids);

      dispatchSession({
        type: "set",
        payload: buildQuickStartSessionPayload(cardsToUse),
      });

      const modeLabel = randomLearned
        ? "zufällige gelernte Karten"
        : oftenWrong
          ? "Karten mit den meisten Fehlern"
          : recentLearned
            ? "zuletzt gelernte Karten"
            : includeAllLearned
              ? "gelernte Karten"
              : "noch nicht 5x richtige Karten";
      setStatus(`Session gestartet: ${cardsToUse.length} ${modeLabel}`);
    },
    [dispatchSession, setAllVocab, setStatus]
  );

  return { quickStartLearned };
}
