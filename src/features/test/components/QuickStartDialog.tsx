import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  TransliterationCheckbox,
  quickStartDialogClass,
  quickStartFooterClass,
} from "./QuickStartFields";

type QuickStartDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showTransliteration: boolean;
  onShowTransliterationChange: (checked: boolean) => void;
  limit: string;
  onLimitChange: (value: string) => void;
  onStart: () => void;
};

export function QuickStartDialog({
  open,
  onOpenChange,
  showTransliteration,
  onShowTransliterationChange,
  limit,
  onLimitChange,
  onStart,
}: QuickStartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={quickStartDialogClass} aria-describedby={undefined}>
        <DialogHeader className="text-left">
          <DialogTitle>Fällige Karten testen</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <TransliterationCheckbox
            checked={showTransliteration}
            onChange={onShowTransliterationChange}
          />
          <div className="flex items-center gap-3">
            <label className="shrink-0 text-sm font-medium" htmlFor="quickStartLimit">
              Kartenlimit
            </label>
            <input
              id="quickStartLimit"
              type="number"
              inputMode="numeric"
              min={1}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              placeholder="Leer = alle"
              value={limit}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Optionales Kartenlimit für Schnellstart"
            />
          </div>
        </div>

        <DialogFooter className={quickStartFooterClass}>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={onStart} className="h-11 bg-blue-600 hover:bg-blue-700 text-white">
            Test starten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
