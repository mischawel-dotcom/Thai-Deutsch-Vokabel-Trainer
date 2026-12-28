import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TestHelpId } from "../testHelp";

const LERNZIEL_HINT =
  "Richtige Antworten zählen für das heutige Lernziel auf Home, sobald die Karte den Test „Fällige Karten“ einmal bestanden hat.";

const HELP_CONTENT: Record<TestHelpId, { title: string; body: ReactNode }> = {
  due: {
    title: "Fällige Karten testen",
    body: (
      <>
        <p>
          Abgefragt werden gelernte Karten, die diesen Test noch nicht bestanden haben. Das ist der
          Test, mit dem eine Karte als <strong>bestanden</strong> gilt.
        </p>
        <ul>
          <li>Jede Karte muss in beiden Richtungen je 3× hintereinander richtig sein.</li>
          <li>
            Die Richtung wird zufällig gewählt, bis eine Richtung geschafft ist. Danach kommt nur
            noch die offene Richtung.
          </li>
          <li>Eine falsche Antwort setzt beide Zähler auf 0, die Karte kommt später wieder.</li>
          <li>Einmal bestanden, bleibt die Karte bestanden, auch nach späteren Fehlern.</li>
          <li>Bestandene Karten zählen für den Lektionsfortschritt und das Examen.</li>
        </ul>
        <p>Kartenlimit leer lassen = alle offenen Karten.</p>
      </>
    ),
  },
  recentLearned: {
    title: "Zuletzt gelernt testen",
    body: (
      <>
        <p>Eine schnelle Wiederholung der Karten, die du zuletzt unter Lernen markiert hast.</p>
        <ul>
          <li>Mit Zahl: die entsprechende Anzahl zuletzt markierter Karten, neueste zuerst.</li>
          <li>Leer oder „Alle“: alle gelernten Karten.</li>
          <li>Pro Karte reicht 1× richtig.</li>
          <li>Falsch beantwortete Karten kommen am Ende der Runde wieder, bis sie richtig sind.</li>
          <li>Falsche Antworten erhöhen den Fehlerzähler der Karte.</li>
        </ul>
        <p>{LERNZIEL_HINT}</p>
      </>
    ),
  },
  oftenWrong: {
    title: "Kritische Karten",
    body: (
      <>
        <p>Übt gezielt gelernte Karten, die in einem Vokabeltest mindestens einmal falsch waren.</p>
        <ul>
          <li>Der Fehlerzähler steigt bei jeder falschen Antwort und sinkt nie.</li>
          <li>
            Mit Anzahl: die Karten mit den meisten Fehlern, bei Gleichstand die länger nicht
            getesteten. Abgefragt wird in gemischter Reihenfolge.
          </li>
          <li>Anzahl leer lassen = alle Karten mit Fehlern in den gewählten Lektionen.</li>
          <li>
            Lektionen: „Alle“ oder eine bzw. mehrere Lektionen. Die kleine Zahl darunter ist die
            Anzahl der Karten mit Fehlern.
          </li>
          <li>Pro Karte reicht 1× richtig. Falsche Karten kommen am Ende der Runde wieder.</li>
        </ul>
        <p>{LERNZIEL_HINT}</p>
      </>
    ),
  },
  vocabMix: {
    title: "Vokabel Mix",
    body: (
      <>
        <p>Zufällige gelernte Karten: umdrehen und selbst bewerten.</p>
        <ul>
          <li>
            Lektionen: „Alle“ oder eine bzw. mehrere Lektionen. Die kleine Zahl darunter ist die
            Anzahl gelernter Karten.
          </li>
          <li>Anzahl leer lassen = alle Karten der gewählten Lektionen.</li>
          <li>Pro Karte reicht 1× richtig. Falsche Karten kommen am Ende der Runde wieder.</li>
          <li>Falsche Antworten erhöhen den Fehlerzähler (siehe „Kritische Karten“).</li>
        </ul>
        <p>{LERNZIEL_HINT}</p>
      </>
    ),
  },
  potpourri: {
    title: "Vokabel-Potpourri",
    body: (
      <>
        <p>Multiple Choice mit 4 Antworten und einem Punktezähler bis zum Ziel.</p>
        <ul>
          <li>
            Kartenauswahl: „Zuletzt gelernt“ nimmt die zuletzt unter Lernen markierten Karten,
            „Zufällig“ eine Zufallsauswahl aus allen gelernten.
          </li>
          <li>
            Jede Karte kommt 2×: einmal als Audio (Thai → Deutsch), einmal als Text in zufälliger
            Richtung.
          </li>
          <li>Ziel = 2 × Kartenanzahl. Richtig +1, falsch −3 (nie unter 0).</li>
          <li>
            Die falschen Antworten stammen aus deinen gelernten Karten, bei Wochentagen oder
            Zahlwörtern möglichst aus derselben Gruppe.
          </li>
          <li>Anzahl leer lassen = alle passenden Karten.</li>
        </ul>
        <p>Potpourri ändert deinen Lernstand nicht und zählt nicht fürs Lernziel.</p>
      </>
    ),
  },
};

type TestHelpDialogProps = {
  helpId: TestHelpId | null;
  onCancel: () => void;
  onContinue: (hideInFuture: boolean) => void;
};

export function TestHelpDialog({ helpId, onCancel, onContinue }: TestHelpDialogProps) {
  const [hideInFuture, setHideInFuture] = useState(false);
  const [shownId, setShownId] = useState<TestHelpId | null>(helpId);

  useEffect(() => {
    if (!helpId) return;
    setShownId(helpId);
    setHideInFuture(false);
  }, [helpId]);

  // shownId behält den Text während der Schließen-Animation.
  const contentId = helpId ?? shownId;
  const content = contentId ? HELP_CONTENT[contentId] : null;

  return (
    <Dialog open={helpId !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        className="max-w-sm max-h-[85dvh] overflow-y-auto p-5"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="text-left">
          <DialogTitle>{content?.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm text-muted-foreground [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          {content?.body}
        </div>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-primary"
            checked={hideInFuture}
            onChange={(e) => setHideInFuture(e.target.checked)}
          />
          Diese Erklärung nicht mehr anzeigen
        </label>

        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:space-x-0">
          <Button variant="outline" onClick={onCancel} className="h-11">
            Abbrechen
          </Button>
          <Button onClick={() => onContinue(hideInFuture)} className="h-11 bg-blue-600 hover:bg-blue-700 text-white">
            Weiter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
