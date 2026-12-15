# Lerninhalte für BrainGuide

Alle Lerninhalte liegen als JSON-Dateien unter `public/content/` und werden zur Laufzeit von der App geladen.
**Neue Inhalte brauchen keine Code-Änderung** – Datei anlegen, auf `main` pushen, fertig.

> ⚠️ Alles in diesem Ordner ist öffentlich lesbar (GitHub Pages + öffentliches Repo).
> Keine privaten Daten, keine urheberrechtlich geschützten Skripte hier ablegen.

## Aufbau

```
public/content/
├── index.json                 # Katalog: alle Lernfelder (erscheinen unter „Entdecken“)
└── <lernfeld-id>/
    └── lernfeld.json          # Lernfeld mit seinen Themen
```

### `index.json`

```json
{
  "lernfelder": [
    { "id": "sprachen", "titel": "Sprachen", "beschreibung": "…", "emoji": "🌍", "farbe": "#E63946" }
  ]
}
```

### `<lernfeld-id>/lernfeld.json`

```json
{
  "id": "sprachen",
  "titel": "Sprachen",
  "beschreibung": "…",
  "emoji": "🌍",
  "farbe": "#E63946",
  "hinweis": "Optionaler Text, solange es noch keine Themen gibt.",
  "themen": [
    { "id": "spanisch-a1", "titel": "Spanisch A1", "beschreibung": "…" }
  ]
}
```

## Regeln

- **IDs sind dauerhaft.** `id`-Werte (Lernfeld, Thema, später Karten/Fragen) nie umbenennen oder wiederverwenden –
  daran hängt der gespeicherte Lernfortschritt der Nutzer. Nur Kleinbuchstaben, Zahlen und `-`.
- Lernfeld-`id` = Ordnername.
- Neues Lernfeld = Eintrag in `index.json` **und** Ordner mit `lernfeld.json`.
- Texte auf Deutsch (außer die Lerninhalte selbst, z. B. Vokabeln).

## Geplant (Phase 2)

Einheiten innerhalb eines Themas mit Lerntext, Zusammenfassung, Karteikarten (Spaced Repetition) und Quizfragen.
Das genaue Format wird hier ergänzt, sobald es gebaut ist.
