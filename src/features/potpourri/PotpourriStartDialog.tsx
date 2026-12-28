import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PotpourriPoolMode } from "./loadPotpourriCards";

export const ALL_POTPOURRI_LIMIT = "all";

type PotpourriStartDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  limit: string;
  onLimitChange: (value: string) => void;
  poolMode: PotpourriPoolMode;
  onPoolModeChange: (mode: PotpourriPoolMode) => void;
  onStart: () => void;
};

export function PotpourriStartDialog({
  open,
  onOpenChange,
  limit,
  onLimitChange,
  poolMode,
  onPoolModeChange,
  onStart,
}: PotpourriStartDialogProps) {
  const allSelected = limit === ALL_POTPOURRI_LIMIT;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-sm max-h-[85dvh] overflow-y-auto"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Vokabel-Potpourri</DialogTitle>
          <DialogDescription>
            Text Thai↔Deutsch oder Audio nur Thai→Deutsch, 4 Antworten, Zähler bis zum Ziel.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Kartenauswahl</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={poolMode === "recent" ? "default" : "outline"}
                className="h-9"
                onClick={() => onPoolModeChange("recent")}
                aria-pressed={poolMode === "recent"}
              >
                Zuletzt gelernt
              </Button>
              <Button
                type="button"
                size="sm"
                variant={poolMode === "randomLearned" ? "default" : "outline"}
                className="h-9"
                onClick={() => onPoolModeChange("randomLearned")}
                aria-pressed={poolMode === "randomLearned"}
              >
                Zufällig
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {poolMode === "recent"
                ? "Die zuletzt unter Lernen markierten Karten."
                : "Zufällige Auswahl aus allen gelernten Karten."}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="potpourriLimit">
              Anzahl Karten
            </label>
            <input
              id="potpourriLimit"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              placeholder="z.B. 20"
              value={allSelected ? "" : limit}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Anzahl der Potpourri-Karten"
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
                onClick={() => onLimitChange(ALL_POTPOURRI_LIMIT)}
                aria-pressed={allSelected}
                aria-label="Alle passenden Karten"
              >
                Alle
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Jede Karte 2× (einmal Audio Thai, einmal Text – nicht dieselbe Art). Zielpunkte = 2 ×
            Kartenanzahl. Richtig +1 · Falsch −3 (min. 0). Distraktoren aus gelernten Karten; bei
            Wochentagen/Zahlwörtern möglichst gleiche Gruppe.
          </p>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={onStart} className="h-11 bg-violet-600 hover:bg-violet-700 text-white">
            Potpourri starten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
