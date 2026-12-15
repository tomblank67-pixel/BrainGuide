# Inhaltsformat (Referenz)

Alle Lerninhalte sind JSON-Dateien unter `public/content/`. Die App lädt sie zur Laufzeit – **neue Inhalte brauchen
keine Code-Änderung.** `npm run check-content` prüft alles; Fehler brechen den Build ab.

> ⚠️ Öffentlich lesbar. Nichts Privates, nichts urheberrechtlich Geschütztes.

## Hierarchie

```
public/content/
├── index.json                         Katalog: alle Lernfelder
└── <lernfeld>/
    ├── lernfeld.json                  Lernfeld + Liste seiner Kurse
    └── <kurs>/
        ├── kurs.json                  Kurs + Liste seiner Lektionen
        ├── <lektion-1>.json           Inhalt einer Lektion
        └── <lektion-2>.json
```

Beispiel: `public/content/sprachen/chinesisch/hsk1-begruessung.json`

**Jede Datei muss in der Ebene darüber eingetragen sein**, sonst erscheint sie nicht (das Prüfskript warnt).
Reihenfolge in den Listen = Reihenfolge in der App.

## IDs

- Nur `a-z`, `0-9` und `-` (z. B. `chinesisch`, `hsk1-zahlen`, `ni-hao`).
- Lernfeld-ID = Ordnername, Kurs-ID = Ordnername, Lektions-ID = Dateiname ohne `.json`.
- Karten- und Quiz-IDs müssen nur **innerhalb ihrer Lektion** eindeutig sein.
- **Nie umbenennen/löschen**, wenn sie schon online waren (Lernfortschritt hängt daran). Inhalte korrigieren ist ok.

## `index.json`

```json
{
  "lernfelder": [
    { "id": "sprachen", "titel": "Sprachen", "beschreibung": "Kurzer Satz", "emoji": "🌍", "farbe": "#E63946" }
  ]
}
```
`farbe` (optional) = Akzentfarbe als `#RRGGBB`.

## `<lernfeld>/lernfeld.json`

```json
{
  "id": "sprachen",
  "titel": "Sprachen",
  "beschreibung": "Kurzer Satz",
  "emoji": "🌍",
  "farbe": "#E63946",
  "hinweis": "Optional: Text, solange es noch keine Kurse gibt",
  "kurse": [
    { "id": "chinesisch", "titel": "Chinesisch", "beschreibung": "Mandarin von null an", "emoji": "🇨🇳" }
  ]
}
```

## `<lernfeld>/<kurs>/kurs.json`

```json
{
  "id": "chinesisch",
  "titel": "Chinesisch",
  "beschreibung": "Mandarin von null an",
  "emoji": "🇨🇳",
  "sprache": "zh-CN",
  "lektionen": [
    { "id": "hsk1-begruessung", "titel": "Begrüßung", "beschreibung": "Hallo, Tschüss, Danke" }
  ]
}
```
`sprache` (optional) = Sprachcode für das Vorlesen (`zh-CN`, `es-ES`, `en-US`, `fr-FR`, `ja-JP` …).
Ohne `sprache` gibt es keinen Vorlesen-Knopf.

## `<lernfeld>/<kurs>/<lektion>.json`

Alle Inhaltsfelder sind optional – die App zeigt nur die Reiter, die es gibt.

```json
{
  "id": "hsk1-begruessung",
  "titel": "Begrüßung",
  "beschreibung": "Hallo, Tschüss, Danke",

  "lerntext": "## Überschrift\n\nMarkdown: **fett**, *kursiv*, Listen, Tabellen, > Tipps …",
  "zusammenfassung": "- Kurze Stichpunkte in Markdown",

  "karten": [
    {
      "id": "ni-hao",
      "vorne": "你好",
      "hinten": "Hallo",
      "aussprache": "nǐ hǎo",
      "beispiel": "你好，老师！ – Hallo, Lehrer!",
      "hinweis": "你 = du, 好 = gut",
      "vorlesen": "vorne"
    }
  ],

  "quiz": [
    {
      "id": "q-ni-hao",
      "typ": "auswahl",
      "frage": "Was bedeutet 你好?",
      "optionen": ["Danke", "Hallo", "Tschüss"],
      "richtig": 1,
      "erklaerung": "你 = du, 好 = gut → „Dir geht's gut“ = Hallo"
    },
    {
      "id": "q-zai-jian",
      "typ": "eingabe",
      "frage": "Schreibe 再见 in Pinyin.",
      "antworten": ["zài jiàn", "zàijiàn"],
      "erklaerung": "Optional"
    }
  ]
}
```

### Felder einer Karte

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id` | ✅ | dauerhaft, eindeutig in der Lektion |
| `vorne` | ✅ | wird zuerst gezeigt (groß) – z. B. Fremdwort/Zeichen |
| `hinten` | ✅ | Lösung |
| `aussprache` | – | Pinyin/Lautschrift, erscheint beim Umdrehen (rot) |
| `beispiel` | – | Beispielsatz, kursiv |
| `hinweis` | – | Merkhilfe (💡) |
| `vorlesen` | – | `"vorne"` (Standard), `"hinten"` oder `false` |

Karten laufen automatisch über Spaced Repetition (Nochmal/Schwer/Gut/Leicht). Neue Karten gelten als fällig.
Im Kurs gibt es zusätzlich „Wiederholen“ über alle Lektionen.

### Quiztypen

- `auswahl`: `optionen` (≥ 2), `richtig` = Index **ab 0**.
- `eingabe`: `antworten` = Liste akzeptierter Antworten. Groß-/Kleinschreibung, Satzzeichen und doppelte Leerzeichen
  werden ignoriert. Stimmt nur der Akzent/Ton nicht, zählt es als „fast richtig“ (wird als richtig gewertet, mit Hinweis).
  Varianten (mit/ohne Leerzeichen, Synonyme) als weitere Einträge angeben.

## Gute Lektionen

- 8–20 Karten und 5–10 Quizfragen pro Lektion; lieber mehr kleine Lektionen.
- `lerntext` erklärt, `zusammenfassung` sind 3–8 Stichpunkte, Karten fragen ab, Quiz mischt Richtungen.
- Bei Sprachen: `vorne` = Fremdsprache, `hinten` = Deutsch; im Quiz auch Deutsch → Fremdsprache abfragen.
