import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
      <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Fällige Karten testen</DialogTitle>
          <DialogDescription>
            Gelernte Karten, die diesen Test noch nicht bestanden haben. Beide Richtungen, je 3×
            hintereinander richtig.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={showTransliteration}
              onChange={(e) => onShowTransliterationChange(e.target.checked)}
              aria-label="Lautschrift im Schnellstart anzeigen"
            />
            Lautschrift anzeigen
          </label>

          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="quickStartLimit">
              Kartenlimit (optional)
            </label>
            <input
              id="quickStartLimit"
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              placeholder="z.B. 20"
              value={limit}
              onChange={(e) => onLimitChange(e.target.value)}
              aria-label="Optionales Kartenlimit für Schnellstart"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Die Richtung wird zufällig gewählt, bis eine Richtung 3× richtig ist – danach nur noch
            die offene Richtung. Eine falsche Antwort setzt beide Zähler auf 0. Einmal bestanden,
            bleibt die Karte bestanden.
          </p>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row">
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
