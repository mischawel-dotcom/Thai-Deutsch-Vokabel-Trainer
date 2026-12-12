import { useEffect, useState, useMemo } from "react";
import { db } from "../db/db";
import type { NumberEntry, VocabEntry } from "../db/db";
import { normalizeNumberAnswer } from "../features/exam/helpers";
import {
  buildExamQuestions,
  buildWeightedGeneratedNumberExamEntries,
  getAvailableLessons,
  groupEntriesByLesson,
} from "../features/exam/engine";
import type { Question } from "../features/exam/types";
import {
  SelectionScreen,
  type ExamBrowseStep,
} from "../features/exam/components/SelectionScreen";
import { DirectionScreen } from "../features/exam/components/DirectionScreen";
import { TestingScreen } from "../features/exam/components/TestingScreen";
import { ResultScreen } from "../features/exam/components/ResultScreen";
import { completeLessonViaExam } from "../lib/lessonProgress";
import {
  type ExamDomain,
  isExamSessionData,
  type ExamDirection,
  type ExamQuestionData,
  type ExamSessionData,
  type ExamState,
} from "../lib/sessionTypes";
import { usePersistedSession } from "../hooks/usePersistedSession";
import { setNavLock } from "../lib/navLock";
import { applyCefrFirstFilter } from "../features/vocab/cefrFirst";

export default function Exam() {
  const [state, setState] = useState<ExamState>("selection");
  const [browseStep, setBrowseStep] = useState<ExamBrowseStep>("root");
  const [examDomain, setExamDomain] = useState<ExamDomain>("vocab");
  const [selectedLesson, setSelectedLesson] = useState<number | null>(null);
  const [direction, setDirection] = useState<ExamDirection>("TH_DE");
  const [activeGeneratedNumbersExam, setActiveGeneratedNumbersExam] = useState(false);
  const [vocabByLesson, setVocabByLesson] = useState<Record<number, VocabEntry[]>>({});
  /** Anzeige-Zahlen wie Home: alle DB-Karten pro Lektion (ohne CEFR-/Übungsfilter) */
  const [vocabDisplayCountByLesson, setVocabDisplayCountByLesson] = useState<Record<number, number>>(
    {}
  );
  const [numbersByLesson, setNumbersByLesson] = useState<Record<number, NumberEntry[]>>({});
  const [loading, setLoading] = useState(true);

  // Exam State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<Record<number, string>>({});
  const [nextQuestionTimer, setNextQuestionTimer] = useState<NodeJS.Timeout | null>(null);
  const [confirmEndExamOpen, setConfirmEndExamOpen] = useState(false);
  const {
    hydrated: examSessionHydrated,
    restoredSession: restoredExamSession,
    savePersistedSession: saveExamSession,
    clearPersistedSession: clearExamSession,
  } = usePersistedSession<ExamSessionData>({
    key: "examSession",
    isValid: isExamSessionData,
  });

  // Load vocab auf Component Mount
  useEffect(() => {
    loadVocab();
  }, []);

  useEffect(() => {
    const shouldOpenNumbersExam = localStorage.getItem("openNumbersExamMode") === "true";
    if (!shouldOpenNumbersExam) return;
    setExamDomain("numbers");
    setActiveGeneratedNumbersExam(true);
    setSelectedLesson(null);
    setState("direction");
    localStorage.removeItem("openNumbersExamMode");
  }, []);

  // Restore session after data loads
  useEffect(() => {
    if (Object.keys(vocabByLesson).length === 0 && Object.keys(numbersByLesson).length === 0) return;
    const session = restoredExamSession;
    if (!session) return;

    const restoredQuestions = session.questions as Question[];
    if (session.state === "testing" && restoredQuestions.length > 0) {
      setExamDomain(session.domain ?? "vocab");
      setSelectedLesson(session.selectedLesson);
      setDirection(session.direction);
      const normalizedQuestions =
        (session.domain ?? "vocab") === "numbers"
          ? restoredQuestions.map((q) => ({
              ...q,
              correctAnswer: normalizeNumberAnswer(q.correctAnswer, session.direction),
              options: q.options.map((opt) => normalizeNumberAnswer(opt, session.direction)),
            }))
          : restoredQuestions;
      setQuestions(normalizedQuestions);
      setCurrentQuestionIndex(session.currentQuestionIndex);
      setScore(session.score);
      setAnswered(session.answered);
      setState("testing");
    } else {
      clearExamSession();
    }
  }, [vocabByLesson, numbersByLesson, restoredExamSession, clearExamSession]);

  // Save session on every change
  useEffect(() => {
    if (!examSessionHydrated) return;

    if (state === "testing" && questions.length > 0) {
      const sessionData = {
        state,
        selectedLesson,
        domain: examDomain,
        direction,
        questions: questions as ExamQuestionData[],
        currentQuestionIndex,
        score,
        answered,
      } satisfies ExamSessionData;
      saveExamSession(sessionData);
    } else {
      clearExamSession();
    }
  }, [examSessionHydrated, state, selectedLesson, examDomain, direction, questions, currentQuestionIndex, score, answered, saveExamSession, clearExamSession]);

  // Handle exam completion
  useEffect(() => {
    if (state !== "result" || questions.length === 0) return;

    const percentage = Math.round((score / questions.length) * 100);

    if (examDomain === "vocab" && selectedLesson !== null) {
      if (percentage >= 85) {
        completeLessonViaExam(selectedLesson, percentage);
      }
      return;
    }

    if (examDomain === "numbers") {
      const previousBestRaw = localStorage.getItem("numbersExamBestScore");
      const previousBest = previousBestRaw ? Number.parseInt(previousBestRaw, 10) : 0;
      const safePreviousBest = Number.isFinite(previousBest) ? previousBest : 0;
      const bestScore = Math.max(safePreviousBest, percentage);
      const passed = bestScore >= 85;

      localStorage.setItem("numbersExamLastScore", String(percentage));
      localStorage.setItem("numbersExamBestScore", String(bestScore));
      localStorage.setItem("numbersExamPassed", passed ? "true" : "false");
    }
  }, [state, selectedLesson, examDomain, score, questions.length]);

  async function loadVocab() {
    try {
      const rawVocab = await db.vocab.toArray();
      // Gleiche Zähllogik wie Home (useHomeDashboardData.refreshLessonProgress) – nur für die Anzeige
      const displayCounts: Record<number, number> = {};
      for (const entry of rawVocab) {
        const lesson = entry.lesson ?? 0;
        const id = entry.id;
        if (!Number.isFinite(lesson) || lesson <= 0 || typeof id !== "number") continue;
        displayCounts[lesson] = (displayCounts[lesson] ?? 0) + 1;
      }
      setVocabDisplayCountByLesson(displayCounts);

      const { entries: allVocab } = applyCefrFirstFilter(rawVocab);
      const allNumbers = await db.numbersVocab.toArray();

      setVocabByLesson(groupEntriesByLesson(allVocab));
      setNumbersByLesson(groupEntriesByLesson(allNumbers));
    } catch (err) {
      console.error("Error loading vocab:", err);
    } finally {
      setLoading(false);
    }
  }

  const availableLessons = useMemo(() => {
    return getAvailableLessons(examDomain, vocabByLesson, numbersByLesson);
  }, [examDomain, numbersByLesson, vocabByLesson]);

  function startExam(lesson: number, examDirection: ExamDirection) {
    const vocabForLesson =
      examDomain === "numbers"
        ? numbersByLesson[lesson]
        : vocabByLesson[lesson];
    if (!vocabForLesson || vocabForLesson.length === 0) return;

    const generatedQuestions = buildExamQuestions(vocabForLesson, examDomain, examDirection);

    setSelectedLesson(lesson);
    setDirection(examDirection);
    setActiveGeneratedNumbersExam(false);
    setQuestions(generatedQuestions);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswered({});
    setState("testing");
  }

  function startGeneratedNumbersExam(examDirection: ExamDirection) {
    const generatedEntries = buildWeightedGeneratedNumberExamEntries();
    const generatedQuestions = buildExamQuestions(generatedEntries, "numbers", examDirection);

    setSelectedLesson(null);
    setDirection(examDirection);
    setActiveGeneratedNumbersExam(true);
    setQuestions(generatedQuestions);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswered({});
    setState("testing");
  }

  function handleAnswer(selectedOption: string) {
    const question = questions[currentQuestionIndex];
    const isCorrect = selectedOption === question.correctAnswer;
    setAnswered({
      ...answered,
      [currentQuestionIndex]: selectedOption,
    });

    if (isCorrect) {
      setScore(score + 1);
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(isCorrect ? 40 : 120);
      } catch {
        // ignore unsupported vibration failures
      }
    }

    // Auto-continue after 2 seconds
    const timer = setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
        // Exam finished
        setState("result");
      }
    }, 2000);

    setNextQuestionTimer(timer);
  }

  function resetExam() {
    if (nextQuestionTimer) clearTimeout(nextQuestionTimer);
    clearExamSession();
    setState("selection");
    setBrowseStep("root");
    setSelectedLesson(null);
    setActiveGeneratedNumbersExam(false);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswered({});
  }

  const examNavLocked = state === "testing" && questions.length > 0;
  useEffect(() => {
    setNavLock("exam", examNavLocked);
    return () => setNavLock("exam", false);
  }, [examNavLocked]);

  // Selection State
  if (state === "selection") {
    return (
      <SelectionScreen
        loading={loading}
        browseStep={browseStep}
        onBrowseStepChange={setBrowseStep}
        availableLessons={availableLessons}
        vocabByLesson={vocabByLesson}
        vocabDisplayCountByLesson={vocabDisplayCountByLesson}
        onVocabCategoryClick={() => {
          setExamDomain("vocab");
          setActiveGeneratedNumbersExam(false);
        }}
        onNumbersExamClick={() => {
          setExamDomain("numbers");
          setActiveGeneratedNumbersExam(true);
          setSelectedLesson(null);
          setState("direction");
        }}
        onLessonSelect={(lesson) => {
          setActiveGeneratedNumbersExam(false);
          setSelectedLesson(lesson);
          setState("direction");
        }}
      />
    );
  }

  // Direction State
  if (state === "direction" && (selectedLesson !== null || (examDomain === "numbers" && activeGeneratedNumbersExam))) {
    return (
      <DirectionScreen
        examDomain={examDomain}
        selectedLesson={selectedLesson}
        numberGeneratorMode={examDomain === "numbers" && activeGeneratedNumbersExam}
        onStart={(examDirection) => {
          if (examDomain === "numbers" && activeGeneratedNumbersExam) {
            startGeneratedNumbersExam(examDirection);
            return;
          }
          if (selectedLesson !== null) {
            startExam(selectedLesson, examDirection);
          }
        }}
        onBack={() => {
          setState("selection");
          setSelectedLesson(null);
          if (examDomain === "numbers" && activeGeneratedNumbersExam) {
            setActiveGeneratedNumbersExam(false);
            setBrowseStep("root");
          } else {
            setBrowseStep("vocabLessons");
          }
        }}
      />
    );
  }

  // Testing State
  if (state === "testing" && questions.length > 0) {
    return (
      <TestingScreen
        examDomain={examDomain}
        direction={direction}
        questions={questions}
        currentQuestionIndex={currentQuestionIndex}
        score={score}
        answered={answered}
        confirmEndExamOpen={confirmEndExamOpen}
        onAnswer={handleAnswer}
        onContinue={() => {
          if (nextQuestionTimer) clearTimeout(nextQuestionTimer);
          if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
          } else {
            setState("result");
          }
        }}
        onConfirmDialogChange={setConfirmEndExamOpen}
        onEndRequest={() => setConfirmEndExamOpen(true)}
        onCancelEnd={() => setConfirmEndExamOpen(false)}
        onConfirmEnd={() => {
          setConfirmEndExamOpen(false);
          resetExam();
        }}
      />
    );
  }

  // Result State
  if (state === "result") {
    return (
      <ResultScreen
        examDomain={examDomain}
        score={score}
        totalQuestions={questions.length}
        onReset={resetExam}
        onRepeat={() => {
          resetExam();
          if (examDomain === "numbers" && activeGeneratedNumbersExam) {
            startGeneratedNumbersExam(direction);
            return;
          }
          startExam(selectedLesson || 1, direction);
        }}
      />
    );
  }

  return null;
}
