import type { LearnDirection } from "../../../lib/sessionTypes";
import { Button } from "@/components/ui/button";

const LIMIT_PRESETS = [5, 10, 20, 50, 100];

export const quickStartDialogClass = "max-w-sm max-h-[90dvh] overflow-y-auto gap-3 p-4";
export const quickStartFooterClass = "grid grid-cols-2 gap-2 pt-1 sm:flex sm:space-x-0";

const toggleClass = (selected: boolean) =>
  `h-10 px-2 transition-all ${
    selected
      ? "shadow-sm ring-2 ring-primary/30"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`;

type DirectionToggleProps = {
  direction: LearnDirection;
  onDirectionChange: (direction: LearnDirection) => void;
};

export function DirectionToggle({ direction, onDirectionChange }: DirectionToggleProps) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Richtung">
      <Button
        type="button"
        size="sm"
        variant={direction === "TH_DE" ? "default" : "secondary"}
        className={toggleClass(direction === "TH_DE")}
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
        className={toggleClass(direction === "DE_TH")}
        onClick={() => onDirectionChange("DE_TH")}
        aria-pressed={direction === "DE_TH"}
        aria-label="Richtung: Deutsch nach Thai"
      >
        Deutsch → Thai
      </Button>
    </div>
  );
}

type TransliterationCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function TransliterationCheckbox({ checked, onChange }: TransliterationCheckboxProps) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="h-4 w-4 accent-primary"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label="Lautschrift anzeigen"
      />
      Lautschrift anzeigen
    </label>
  );
}

type LimitPresetFieldProps = {
  id: string;
  limit: string;
  allValue: string;
  onLimitChange: (value: string) => void;
  ariaLabel: string;
};

/** Leeres Feld = alle Karten. */
export function LimitPresetField({ id, limit, allValue, onLimitChange, ariaLabel }: LimitPresetFieldProps) {
  const allSelected = limit === allValue || limit.trim() === "";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <label className="shrink-0 text-sm font-medium" htmlFor={id}>
          Anzahl
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          placeholder="Leer = alle"
          value={allSelected ? "" : limit}
          onChange={(e) => onLimitChange(e.target.value)}
          aria-label={ariaLabel}
        />
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {LIMIT_PRESETS.map((preset) => (
          <Button
            key={preset}
            type="button"
            size="sm"
            variant={limit === String(preset) ? "default" : "outline"}
            className="h-9 px-0"
            onClick={() => onLimitChange(String(preset))}
          >
            {preset}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={allSelected ? "default" : "outline"}
          className="h-9 px-0"
          onClick={() => onLimitChange(allValue)}
          aria-pressed={allSelected}
          aria-label="Alle Karten"
        >
          Alle
        </Button>
      </div>
    </div>
  );
}
