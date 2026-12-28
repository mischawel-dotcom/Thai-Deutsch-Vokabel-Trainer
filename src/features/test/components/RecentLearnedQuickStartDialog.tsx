import type { LearnDirection } from "../../../lib/sessionTypes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DirectionToggle,
  LimitPresetField,
  TransliterationCheckbox,
  quickStartDialogClass,
  quickStartFooterClass,
} from "./QuickStartFields";

const ALL_LEARNED_LIMIT = "all";

type RecentLearnedQuickStartDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  direction: LearnDirection;
  onDirectionChange: (direction: LearnDirection) => void;
  showTransliteration: boolean;
  onShowTransliterationChange: (checked: boolean) => void;
  limit: string;
  onLimitChange: (value: string) => void;
  onStart: () => void;
};

export function RecentLearnedQuickStartDialog({
  open,
  onOpenChange,
  direction,
  onDirectionChange,
  showTransliteration,
  onShowTransliterationChange,
  limit,
  onLimitChange,
  onStart,
}: RecentLearnedQuickStartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={quickStartDialogClass} aria-describedby={undefined}>
        <DialogHeader className="text-left">
          <DialogTitle>Zuletzt gelernt testen</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <DirectionToggle direction={direction} onDirectionChange={onDirectionChange} />
          <TransliterationCheckbox
            checked={showTransliteration}
            onChange={onShowTransliterationChange}
          />
          <LimitPresetField
            id="recentLearnedLimit"
            limit={limit}
            allValue={ALL_LEARNED_LIMIT}
            onLimitChange={onLimitChange}
            ariaLabel="Anzahl der zuletzt gelernten Karten"
          />
        </div>

        <DialogFooter className={quickStartFooterClass}>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={onStart} className="h-11 bg-emerald-600 hover:bg-emerald-700 text-white">
            Test starten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ALL_LEARNED_LIMIT };
