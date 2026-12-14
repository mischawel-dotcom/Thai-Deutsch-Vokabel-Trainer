import Dexie from "dexie";

export type VocabEntry = {
  id?: number;
  thai: string;
  german: string;
  transliteration?: string;
  pos?: string;
  lesson?: number;
  exampleThai?: string;
  exampleGerman?: string;
  tags?: string[];
  viewed?: boolean;
  /** Zeitpunkt der Markierung „gelernt“ unter Lernen (nicht Test). */
  learnedAt?: number;
  createdAt: number;
  updatedAt: number;
};

export type NumberEntry = {
  id?: number;
  arabic: number;
  thaiWord: string;
  thaiDigit: string;
  german: string;
  transliteration?: string;
  lesson?: number;
  tags?: string[];
  viewed?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type SentenceEntry = {
  id?: number;
  thai: string;
  german: string;
  lesson: number;
  rangeStart: number;
  rangeEnd: number;
  unlockThresholdTestPassed: number;
  sourceThaiWord?: string;
  tags?: string[];
  viewed?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type SrsProgress = {
  entryId: number;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastGrade?: number;
  lastReviewed?: number;
  /** Lebenszeit: +1 bei falsch, sinkt nie (auch nach späteren richtigen Antworten). */
  wrongCount?: number;
  /**
   * „Fällige Karten“ dauerhaft bestanden (3× je Richtung).
   * Wird nie wieder gelöscht, auch nicht bei späteren falschen Antworten.
   */
  dueTestPassed?: boolean;
  updatedAt: number;
};

/** Schreibt „bestanden“ für Altbestand (vor DB-Version 11) mit repetitions >= 5 fest. */
export function freezeLegacyDueTestPassed(row: SrsProgress): void {
  if (row.dueTestPassed !== true && typeof row.repetitions === "number" && row.repetitions >= 5) {
    row.dueTestPassed = true;
  }
}

class AppDB extends Dexie {
  vocab!: Dexie.Table<VocabEntry, number>;
  progress!: Dexie.Table<SrsProgress, number>;
  numbersVocab!: Dexie.Table<NumberEntry, number>;
  numbersProgress!: Dexie.Table<SrsProgress, number>;
  sentencesVocab!: Dexie.Table<SentenceEntry, number>;
  sentencesProgress!: Dexie.Table<SrsProgress, number>;

  constructor() {
    // Updated to v4 to force clean slate after fixing duplication bug
    super("thaiVocabTrainer_v4");

    // Version 3: Original schema
    this.version(3).stores({
      vocab: "++id, thai, german, lesson, createdAt, updatedAt",
      progress: "entryId, dueAt, updatedAt",
    });

    // Version 4: Add lastReviewed field for daily progress tracking
    this.version(4).stores({
      vocab: "++id, thai, german, lesson, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 5: Add viewed flag for learning tracking
    this.version(5).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 6: Force clean slate after fixing duplication bug
    this.version(6).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 7: Add separate numbers world tables
    this.version(7).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
      numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
      numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 8: Add separate sentence learning tables
    this.version(8).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
      numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
      numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
      sentencesVocab: "++id, thai, german, lesson, rangeStart, rangeEnd, viewed, createdAt, updatedAt",
      sentencesProgress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 9: wrongCount on progress rows (unindexed; missing => 0)
    this.version(9).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
      numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
      numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
      sentencesVocab: "++id, thai, german, lesson, rangeStart, rangeEnd, viewed, createdAt, updatedAt",
      sentencesProgress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 10: dueTestPassed on vocab progress (unindexed; missing => false)
    this.version(10).stores({
      vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
      progress: "entryId, dueAt, lastReviewed, updatedAt",
      numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
      numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
      sentencesVocab: "++id, thai, german, lesson, rangeStart, rangeEnd, viewed, createdAt, updatedAt",
      sentencesProgress: "entryId, dueAt, lastReviewed, updatedAt",
    });

    // Version 11: Ab jetzt markiert nur „Fällige Karten“ als bestanden.
    // Altbestand mit repetitions >= 5 wird einmalig festgeschrieben.
    this.version(11)
      .stores({
        vocab: "++id, thai, german, lesson, viewed, createdAt, updatedAt",
        progress: "entryId, dueAt, lastReviewed, updatedAt",
        numbersVocab: "++id, arabic, thaiWord, thaiDigit, lesson, viewed, createdAt, updatedAt",
        numbersProgress: "entryId, dueAt, lastReviewed, updatedAt",
        sentencesVocab: "++id, thai, german, lesson, rangeStart, rangeEnd, viewed, createdAt, updatedAt",
        sentencesProgress: "entryId, dueAt, lastReviewed, updatedAt",
      })
      .upgrade((tx) =>
        tx
          .table<SrsProgress, number>("progress")
          .toCollection()
          .modify(freezeLegacyDueTestPassed)
      );

    this.vocab = this.table("vocab");
    this.progress = this.table("progress");
    this.numbersVocab = this.table("numbersVocab");
    this.numbersProgress = this.table("numbersProgress");
    this.sentencesVocab = this.table("sentencesVocab");
    this.sentencesProgress = this.table("sentencesProgress");
  }
}

export const db = new AppDB();
