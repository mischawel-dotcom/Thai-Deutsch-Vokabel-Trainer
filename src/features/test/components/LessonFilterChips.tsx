import { Button } from "@/components/ui/button";

type LessonFilterChipsProps = {
  /** count = gelernte Karten der Lektion */
  lessonOptions: Array<{ lesson: number; count: number }>;
  /** Leer = alle Lektionen */
  selectedLessons: number[];
  onSelectedLessonsChange: (lessons: number[]) => void;
};

const chipClass = (selected: boolean) =>
  `h-9 min-w-[44px] transition-all ${
    selected
      ? "shadow-sm ring-2 ring-primary/30"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`;

export function LessonFilterChips({
  lessonOptions,
  selectedLessons,
  onSelectedLessonsChange,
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
    <div className="space-y-2">
      <p className="text-sm font-medium">Lektionen</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lektionen auswählen">
        <Button
          type="button"
          size="sm"
          variant={allSelected ? "default" : "secondary"}
          className={chipClass(allSelected)}
          onClick={() => onSelectedLessonsChange([])}
          aria-pressed={allSelected}
          aria-label={`Alle Lektionen, ${totalCount} gelernte Karten`}
        >
          Alle <span className="ml-1 opacity-75">({totalCount})</span>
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
              aria-label={`Lektion ${lesson}, ${count} gelernte Karten`}
            >
              L{lesson} <span className="ml-1 opacity-75">({count})</span>
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        In Klammern: gelernte Karten. Mehrere Lektionen sind wählbar.
      </p>
    </div>
  );
}
