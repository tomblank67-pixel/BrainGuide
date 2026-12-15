# Anleitung: Neuer Kurs / neue Lektionen in einem bestehenden Lernfeld

Beispiel: Kurs „Chinesisch“ im Lernfeld `sprachen`. **Du schreibst nur JSON – kein Code.**
Format-Details: [`../CONTENT.md`](../CONTENT.md). Kein Blick in `src/` nötig.

## Neuer Kurs – Schritte

1. Bestehende Lernfelder ansehen: `cat public/content/index.json` und `cat public/content/<lernfeld>/lernfeld.json`.
2. Kurs in `public/content/<lernfeld>/lernfeld.json` unter `"kurse"` eintragen (`id`, `titel`, `beschreibung`, `emoji`).
   Steht dort ein `"hinweis"` für leere Lernfelder, kann er weg.
3. Ordner `public/content/<lernfeld>/<kurs-id>/` anlegen mit `kurs.json` (inkl. `sprache` bei Sprachkursen und
   Liste `lektionen`).
4. Pro Lektion eine Datei `public/content/<lernfeld>/<kurs-id>/<lektion-id>.json`.
5. `npm install` (einmal pro Chat) und `npm run check-content` → muss ✅ zeigen.
6. Commit auf deinem Branch. Auf `main` erst, wenn der Nutzer „push auf main“ sagt (siehe `CLAUDE.md`).

## Lektion ergänzen

1. Neue Datei `<lektion-id>.json` im Kursordner.
2. In `kurs.json` unter `"lektionen"` an der gewünschten Stelle eintragen.
3. `npm run check-content`.

Bestehende Lektionen dürfen erweitert werden (neue Karten/Fragen anhängen, Texte verbessern).
**Vorhandene IDs nicht ändern oder entfernen.**

## Tipps für Sprachkurse

- `kurs.json`: `"sprache"` setzen (z. B. `zh-CN`, `es-ES`, `ja-JP`) → Vorlesen-Knopf auf den Karten.
- Karten: `vorne` = Wort in der Fremdsprache, `aussprache` = Umschrift (Pinyin mit Tonzeichen, Romaji …),
  `hinten` = Deutsch, `beispiel` = kurzer Satz mit Übersetzung.
- Quiz: beide Richtungen mischen; bei `eingabe` Varianten angeben (`"zàijiàn"`, `"zài jiàn"`).
- Viele kleine Lektionen (Themen wie Begrüßung, Zahlen, Familie …) statt weniger großer.
- Größere Kurse in mehreren Chats/Commits aufbauen: erst Kursgerüst + 2–3 Lektionen, später ergänzen.
