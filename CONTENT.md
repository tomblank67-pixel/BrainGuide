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

Beispiel: `public/content/sprachen/<kurs>/<lektion>.json`. Sonderfall **Lernpfad-Kurse** (Chinesisch) → Abschnitt [Lernpfad](#lernpfad-kurse-z-b-chinesisch).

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

## Lernpfad-Kurse (z. B. Chinesisch)

Ein Kurs mit `"pfad"` in `kurs.json` wird nicht als Lektionsliste, sondern als **endloser Lernpfad** angezeigt
(Duolingo-Prinzip). Die App erzeugt aus jeder **Einheit** automatisch die Knoten (Neue Wörter, Sätze, Truhe,
Schriftzeichen, Hören & Sprechen, Grammatik, Schwache Wörter, Meilenstein) und alle Übungen
(Auswahl, Paare, Satzbau, Satzpuzzle, Lückentext, Pinyin-/Ton-Drill, Radikale, Minimalpaare, Nachzeichnen, Diktat,
Sprechen). Nach der letzten Einheit folgen automatisch endlose „Meisterrunden“ aus allem Gelernten.

```
public/content/sprachen/chinesisch/
├── kurs.json                  "pfad": { "einheiten": ["grundlagen", "ich-und-du", …] }
└── einheiten/
    ├── grundlagen.json
    └── …
```

`kurs.json`: wie oben, zusätzlich `"pfad": { "einheiten": [...] }` und `"lektionen": []`. Reihenfolge = Reihenfolge im Pfad.
**Neue Einheit = neue Datei in `einheiten/` + ID ans Ende von `pfad.einheiten`** (nie mitten hinein, sonst
verschiebt sich der Pfad für alle, die schon weiter sind).

### `einheiten/<id>.json`

```json
{
  "id": "essen",
  "titel": "Essen & Trinken",
  "beschreibung": "Ein Satz für das Einheiten-Banner",
  "emoji": "🍜",
  "stufe": 2,
  "tipps": "### Markdown\nGrammatik-Tipps, erscheinen über „📖 Tipps“ am Banner.",
  "woerter": [
    { "id": "cha", "zh": "茶", "py": "chá", "de": "Tee", "alt": ["Tee (Getränk)"], "hinweis": "Optional: Merkhilfe" }
  ],
  "saetze": [
    {
      "id": "s1",
      "zh": "我 想 喝 茶",
      "py": "wǒ xiǎng hē chá",
      "de": "Ich möchte Tee trinken.",
      "alt": ["Ich will Tee trinken."],
      "luecke": 1,
      "falsch": ["是", "有"],
      "erklaerung": "想 + Verb = etwas tun möchten."
    }
  ],
  "zeichen": [
    { "id": "z-cha", "zh": "茶", "py": "chá", "de": "Tee", "teile": [{ "zh": "艹", "de": "Gras" }, { "zh": "木", "de": "Baum" }], "merk": "Optional" }
  ],
  "verwechslungen": [
    { "id": "v-he", "a": { "zh": "喝", "py": "hē", "de": "trinken" }, "b": { "zh": "渴", "py": "kě", "de": "durstig" }, "merk": "Optional" }
  ]
}
```

| Feld | Regeln |
|---|---|
| `stufe` | 1–9. Steuert Hilfen und Schwierigkeit: 1–2 Pinyin sichtbar, 3–4 Pinyin erst auf Tippen, ab 5 ohne Pinyin; ab 2 Pinyin tippen, ab 3 Diktat/Deutsch tippen, ab 4 Chinesisch tippen, ab 5 ganze Sätze übersetzen. |
| `woerter` | ≥ 4, ideal 10–16. `py` mit **Tonzeichen** (nǐ), keine Ziffern. `de` kurz (1–3 Wörter), Synonyme in `alt`. In 4er-Gruppen wird daraus je ein „Neue Wörter“-Knoten. |
| `saetze` | 6–10. `zh` und `py` **Wort für Wort mit Leerzeichen getrennt, gleich viele Teile**. Keine Satzzeichen in `zh`/`py` – `？`/`！`/`。` werden aus dem Ende von `de` abgeleitet. Mehrsilbige Wörter in `py` zusammenschreiben (`xuésheng`). `alt` = weitere deutsche Übersetzungen (gleiche Wörter in anderer Reihenfolge funktionieren auch beim Satzbau). |
| `luecke` + `falsch` | optional: Index (ab 0) des Teils, der als Lückentext abgefragt wird, plus 2–3 plausible falsche Optionen (Partikel wie 了, 吗, 的, 在 …). `erklaerung` wird bei Fehlern gezeigt. |
| `zeichen` | optional: Zerlegung in Radikale/Bestandteile (≥ 2 `teile`). Werden auch zum Nachzeichnen verwendet. |
| `verwechslungen` | optional: Minimalpaare (ähnliche Zeichen oder gleiche Aussprache), z. B. 买/卖. |

IDs der Einheiten, Wörter und Sätze sind dauerhaft (Fortschritt hängt daran). Fortschritt: Tabelle
`pfad_fortschritt` (+ `localStorage`); Karteikarten der Wörter laufen über `karten_fortschritt` mit dem Schlüssel
`<lernfeld>/<kurs>/<einheit>/<wort-id>`.
