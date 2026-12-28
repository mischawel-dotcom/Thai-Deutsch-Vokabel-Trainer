import type { LearnDirection } from "../../../lib/sessionTypes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const allSelected = limit === ALL_LEARNED_LIMIT;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Zuletzt gelernt testen</DialogTitle>
          <DialogDescription>
            1×-Wiederholung: zuletzt markierte Karten oder alle gelernten.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Richtung</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={direction === "TH_DE" ? "default" : "secondary"}
                className={`min-h-[44px] transition-all ${
                  direction === "TH_DE"
                    ? "shadow-sm ring-2 ring-primary/30"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => onDirectionChange("TH_DE")}
                aria-pressed={direction === "TH_DE"}
                aria-label="Richtung: Thai nach Deutsch"
              >
                Thai → Deutsch
              </Button>
              <Button
                type="button"
                size="sm"
                variant={direction === "DE_TH" ? "default" : "secondary"}
                className={`min-h-[44px] transition-all ${
                  direction === "DE_TH"
                    ? "shadow-sm ring-2 ring-primary/30"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => onDirectionChange("DE_TH")}
                aria-pressed={direction === "DE_TH"}
                aria-label="Richtung: Deutsch nach Thai"
              >
                Deutsch → Thai
              </Button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={showTransliteration}
              onChange={(e) => onShowTransliterationChange(e.target.checked)}
              aria-label="Lautschrift anzeigen"
            />
            Lautschrift anzeigen
          </label>

          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="recentLearnedLimit">
              Anzahl Karten
            </label>
            <input
              id="recentLearnedLimit"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              placeholder="z.B. 10"
              value={allSelected ? "" : limit}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Anzahl der zuletzt gelernten Karten"
            />
            <div className="flex flex-wrap gap-2">
              {[5, 10, 20, 50, 100].map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant={limit === String(preset) ? "default" : "outline"}
                  className="h-9"
                  onClick={() => onLimitChange(String(preset))}
                >
                  {preset}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant={allSelected ? "default" : "outline"}
                className="h-9"
                onClick={() => onLimitChange(ALL_LEARNED_LIMIT)}
                aria-pressed={allSelected}
                aria-label="Alle gelernten Karten"
              >
                Alle
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Zahl / 5–20: zuletzt unter Lernen markiert. „Alle“: alle gelernten Karten. In beiden
            Fällen reicht <strong>1× richtig</strong> pro Karte.
          </p>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row">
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
