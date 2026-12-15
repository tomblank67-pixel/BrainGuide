# Anleitung: Komplett neues Lernfeld

Ein Lernfeld ist eine Kachel auf dem Startbildschirm (z. B. „Sprachen“, „Geschichte“, „Programmieren“).
Nutzer holen es sich über **Entdecken** auf ihre Startseite. **Kein Code nötig.** Format: [`../CONTENT.md`](../CONTENT.md).

## Schritte

1. Mit dem Nutzer klären: Titel, Emoji, Akzentfarbe, erste Kurse und deren Lektionen.
2. In `public/content/index.json` unter `"lernfelder"` eintragen:
   `{ "id": "geschichte", "titel": "Geschichte", "beschreibung": "…", "emoji": "🏛️", "farbe": "#2A9D8F" }`
   Farbe so wählen, dass sie sich von den vorhandenen unterscheidet und auf Weiß wie Dunkel lesbar ist.
3. Ordner `public/content/<id>/` mit `lernfeld.json` anlegen (`kurse` darf anfangs `[]` sein → App zeigt
   „Hier entsteht gerade etwas“ mit dem Text aus `hinweis`).
4. Kurse und Lektionen wie in [`neuer-kurs.md`](neuer-kurs.md) anlegen.
5. `npm install` und `npm run check-content` → ✅. Commit; auf `main` erst nach „push auf main“.

## Wenn das Lernfeld etwas braucht, das es noch nicht gibt

Die Engine kann: Lerntext (Markdown inkl. Tabellen), Kurzfassung, Karteikarten mit Wiederholungsplan, Quiz
(Auswahl, Freitext), Vorlesen. Braucht ein Lernfeld mehr (z. B. Bilder, Zuordnungsaufgaben, Lückentexte, Code-Übungen),
ist das eine **neue Funktion** → [`neue-funktion.md`](neue-funktion.md). Dann allgemein bauen, damit alle Lernfelder
sie nutzen können – nicht speziell für ein Lernfeld.
