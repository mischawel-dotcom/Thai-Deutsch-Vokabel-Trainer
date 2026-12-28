import { Button } from "@/components/ui/button";

type LessonFilterChipsProps = {
  /** count = verfügbare Karten der Lektion */
  lessonOptions: Array<{ lesson: number; count: number }>;
  /** Leer = alle Lektionen */
  selectedLessons: number[];
  onSelectedLessonsChange: (lessons: number[]) => void;
  /** Was count zählt, für Screenreader */
  countLabel?: string;
};

const chipClass = (selected: boolean) =>
  `h-11 flex-col gap-0 px-0 leading-tight transition-all ${
    selected
      ? "shadow-sm ring-2 ring-primary/30"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`;

export function LessonFilterChips({
  lessonOptions,
  selectedLessons,
  onSelectedLessonsChange,
  countLabel = "gelernte Karten",
}: LessonFilterChipsProps) {
  const allSelected = selectedLessons.length === 0;
  const totalCount = lessonOptions.reduce((sum, option) => sum + option.count, 0);

  function toggleLesson(lesson: number) {
    const next = selectedLessons.includes(lesson)
      ? selectedLessons.filter((value) => value !== lesson)
      : [...selectedLessons, lesson].sort((a, b) => a - b);
    onSelectedLessonsChange(next);
  }

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">Lektionen</p>
      <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Lektionen auswählen">
        <Button
          type="button"
          size="sm"
          variant={allSelected ? "default" : "secondary"}
          className={chipClass(allSelected)}
          onClick={() => onSelectedLessonsChange([])}
          aria-pressed={allSelected}
          aria-label={`Alle Lektionen, ${totalCount} ${countLabel}`}
        >
          <span>Alle</span>
          <span className="text-[10px] opacity-75">{totalCount}</span>
        </Button>
        {lessonOptions.map(({ lesson, count }) => {
          const selected = selectedLessons.includes(lesson);
          return (
            <Button
              key={lesson}
              type="button"
              size="sm"
              variant={selected ? "default" : "secondary"}
              className={chipClass(selected)}
              onClick={() => toggleLesson(lesson)}
              disabled={count === 0 && !selected}
              aria-pressed={selected}
              aria-label={`Lektion ${lesson}, ${count} ${countLabel}`}
            >
              <span>L{lesson}</span>
              <span className="text-[10px] opacity-75">{count}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
