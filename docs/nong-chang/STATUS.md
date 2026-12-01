# Nong Chang – Stand (Fortsetzung)

**Zuletzt bearbeitet:** 2026-11-30  
**Status:** Konzept + Skript Weg A aktualisiert; Audio vom Sohn noch ausstehend; **noch nicht in der App**

## Entscheidungen

| Thema | Entscheidung |
|-------|----------------|
| Figur | Junger Thai-Elefant, Name **Nong Chang** |
| Look | **Look C** – Blüte + oranges Tuch (`look-C-thai.jpg`) |
| Sprecher | Nur Nong Chang (Monolog) |
| Stimme | Browser-TTS verworfen → **Audioaufnahme Sohn** geplant |
| Ort der Arbeit | Zuerst **außerhalb der App** (`docs/nong-chang/`), später Einbau |
| Weg A Didaktik | Erst **wenige Vokabeln L1 + Lautschrift + Anhören**, dann kurz Thai-Schrift |

## Dateien

| Datei | Inhalt |
|-------|--------|
| `look-C-thai.jpg` | Gewähltes Charakterbild |
| `look-A-soft.jpg` / `look-B-flat.jpg` | Verworfene Look-Varianten (Referenz) |
| `script-erste-schritte.md` | Skript Weg A (aktualisiert) + Weg B (älter) |
| `preview.html` | Lokale Vorschau (Bild + Text; Audio wenn Dateien da) |
| `audio/README.md` | Anleitung für `path-A` / `path-B` Aufnahmen |
| `audio/` | Hier `path-A.m4a` / `path-B.m4a` (oder mp3/wav) ablegen |

## Offene nächste Schritte

1. **Weg B** Text ggf. ebenfalls überarbeiten (noch alter Stand mit „Los geht’s!“).
2. Sohn nimmt **Weg A** (und später B) auf → Dateien nach `audio/`.
3. Vorschau prüfen: `preview.html` (lokal z. B. `npx serve docs/nong-chang -p 5179`).
4. Danach: **In-App** „Erste Schritte“ mit Nong Chang + Audio (oder externes Video mit Einblendung).

## Kurz: aktueller Weg-A-Ablauf (Inhalt)

1. Begrüßung สวัสดีครับ + Vorstellung  
2. Lektion 1: 5–10 Karten, Lautschrift nutzen, anhören  
3. Kurz Thai-Schrift (Mittelklasse, Vokale 1, Leseübungen – Silben erkennen)  
4. Tests (Zuletzt gelernt / L1)  
5. Optional Zahlen  
6. Töne/Sätze später  
7. Abschluss: klein & regelmäßig; พร้อมแล้วไหม?

## Nicht vergessen

- Kein Release/App-Commit speziell für Nong Chang nötig, solange nur `docs/`  
- Look A/B nur Archiv; **C** ist kanonisch  
