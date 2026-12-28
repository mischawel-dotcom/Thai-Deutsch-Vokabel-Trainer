import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LimitPresetField,
  quickStartDialogClass,
  quickStartFooterClass,
} from "@/features/test/components/QuickStartFields";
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

const poolModeClass = (selected: boolean) =>
  `h-10 px-2 transition-all ${
    selected
      ? "shadow-sm ring-2 ring-primary/30"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`;

export function PotpourriStartDialog({
  open,
  onOpenChange,
  limit,
  onLimitChange,
  poolMode,
  onPoolModeChange,
  onStart,
}: PotpourriStartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={quickStartDialogClass}
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="text-left">
          <DialogTitle>Vokabel-Potpourri</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Kartenauswahl">
            <Button
              type="button"
              size="sm"
              variant={poolMode === "recent" ? "default" : "secondary"}
              className={poolModeClass(poolMode === "recent")}
              onClick={() => onPoolModeChange("recent")}
              aria-pressed={poolMode === "recent"}
            >
              Zuletzt gelernt
            </Button>
            <Button
              type="button"
              size="sm"
              variant={poolMode === "randomLearned" ? "default" : "secondary"}
              className={poolModeClass(poolMode === "randomLearned")}
              onClick={() => onPoolModeChange("randomLearned")}
              aria-pressed={poolMode === "randomLearned"}
            >
              Zufällig
            </Button>
          </div>
          <LimitPresetField
            id="potpourriLimit"
            limit={limit}
            allValue={ALL_POTPOURRI_LIMIT}
            onLimitChange={onLimitChange}
            ariaLabel="Anzahl der Potpourri-Karten"
          />
        </div>

        <DialogFooter className={quickStartFooterClass}>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={onStart} className="h-11 bg-violet-600 hover:bg-violet-700 text-white">
            Starten
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
