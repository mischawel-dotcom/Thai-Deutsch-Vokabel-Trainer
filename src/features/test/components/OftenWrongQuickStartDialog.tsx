import type { LearnDirection } from "../../../lib/sessionTypes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LessonFilterChips } from "./LessonFilterChips";
import {
  DirectionToggle,
  LimitPresetField,
  TransliterationCheckbox,
  quickStartDialogClass,
  quickStartFooterClass,
} from "./QuickStartFields";

const ALL_OFTEN_WRONG_LIMIT = "all";

type OftenWrongQuickStartDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  direction: LearnDirection;
  onDirectionChange: (direction: LearnDirection) => void;
  showTransliteration: boolean;
  onShowTransliterationChange: (checked: boolean) => void;
  lessonOptions: Array<{ lesson: number; count: number }>;
  selectedLessons: number[];
  onSelectedLessonsChange: (lessons: number[]) => void;
  limit: string;
  onLimitChange: (value: string) => void;
  onStart: () => void;
};

export function OftenWrongQuickStartDialog({
  open,
  onOpenChange,
  direction,
  onDirectionChange,
  showTransliteration,
  onShowTransliterationChange,
  lessonOptions,
  selectedLessons,
  onSelectedLessonsChange,
  limit,
  onLimitChange,
  onStart,
}: OftenWrongQuickStartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={quickStartDialogClass} aria-describedby={undefined}>
        <DialogHeader className="text-left">
          <DialogTitle>Kritische Karten</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <DirectionToggle direction={direction} onDirectionChange={onDirectionChange} />
          <TransliterationCheckbox
            checked={showTransliteration}
            onChange={onShowTransliterationChange}
          />
          <LessonFilterChips
            lessonOptions={lessonOptions}
            selectedLessons={selectedLessons}
            onSelectedLessonsChange={onSelectedLessonsChange}
            countLabel="Karten mit Fehlern"
          />
          <LimitPresetField
            id="oftenWrongLimit"
            limit={limit}
            allValue={ALL_OFTEN_WRONG_LIMIT}
            onLimitChange={onLimitChange}
            ariaLabel="Anzahl der kritischen Karten"
          />
        </div>

        <DialogFooter className={quickStartFooterClass}>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={onStart} className="h-11 bg-rose-600 hover:bg-rose-700 text-white">
            Test starten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ALL_OFTEN_WRONG_LIMIT };
