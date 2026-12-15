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

Beispiel: `public/content/sprachen/<kurs>/<lektion>.json`. Sonderfall **Lernpfad-Kurse** (Chinesisch) → Abschnitt [Lernpfad](#lernpfad-kurse-z-b-chinesisch),
Sprachkurse mit GER-Niveaus und Einstufungstest (Englisch) → Abschnitt [Sprachkurse mit Niveaus](#sprachkurse-mit-niveaus-profil-sprache-z-b-englisch).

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

## Sprachkurse mit Niveaus (Profil `sprache`, z. B. Englisch)

Gleiche Pfad-Engine wie Chinesisch (Übersicht, Runden, XP, Serie, Truhen, Meisterrunden, Karteikarten), aber
**ohne** Hanzi/Pinyin/Töne/Radikale. Dafür: GER-Niveaus A1–C2 als Abschnitte im Pfad, **adaptiver
Einstufungstest** beim ersten Öffnen, **„Zu B2 springen“** an jedem Niveau-Abschnitt und Übungen für
Fortgeschrittene (Umformung, Wortbildung, Kollokationen, Fehler finden, Register, Lese-/Hörverstehen, Idioms/Synonyme).

```
public/content/sprachen/englisch/
├── kurs.json
└── einheiten/
    ├── a1-start.json
    ├── b2-arbeit.json
    └── …
```

### `kurs.json`

```json
{
  "id": "englisch",
  "titel": "Englisch",
  "emoji": "🇬🇧",
  "sprache": "en-GB",
  "lektionen": [],
  "pfad": {
    "profil": "sprache",
    "stimmen": ["en-GB", "en-US"],
    "niveaus": [
      { "id": "A1", "titel": "Einstieg", "beschreibung": "Erste Sätze" },
      { "id": "B2", "titel": "Gute Mittelstufe", "beschreibung": "Beruf & Diskussion" }
    ],
    "einheiten": ["a1-start", "b2-arbeit"],
    "uebungen": ["auswahl", "paare", "satzbau", "luecke", "umformung"]
  }
}
```

| Feld | Bedeutung |
|---|---|
| `profil` | `"sprache"` = dieses Format. Ohne Angabe: `"chinesisch"` (Format oben). |
| `sprache` | Standardstimme fürs Vorlesen und die Spracherkennung. |
| `stimmen` | optional: umschaltbare Stimmen (Knopf in der Pfad-Übersicht), z. B. britisch/amerikanisch. |
| `niveaus` | optional (Standard: A1–C2). Reihenfolge = Schwierigkeit. Mit Niveaus gibt es Einstufungstest und Niveau-Sprünge. |
| `einheiten` | **nach Niveau sortiert** (das Prüfskript meckert sonst). Neue Einheit ans **Ende ihres Niveaus**. Wer schon weiter ist, wird nicht zurückgeworfen – die neue Einheit erscheint als offener Knoten. |
| `uebungen` | optional: nur diese Übungsarten erzeugen. Mögliche Werte: `vokabel`, `auswahl`, `paare`, `satzbau`, `luecke`, `eingabe`, `hoeren`, `diktat`, `sprechen`, `kollokation`, `grammatik`, `register`, `idiom`, `synonym`, `umformung`, `wortbildung`, `fehler`, `lesen`, `hoerverstehen`. Ohne Angabe: alle. |

### `einheiten/<id>.json`

```json
{
  "id": "b2-arbeit",
  "titel": "Arbeit & Meetings",
  "beschreibung": "Ein Satz für das Banner",
  "emoji": "💼",
  "niveau": "B2",
  "stufe": 5,
  "tipps": "### Markdown\nGrammatik-Tipps, erscheinen über „📖 Tipps“.",
  "woerter": [
    { "id": "deadline", "fremd": "deadline", "de": "Frist", "alt": ["Abgabetermin"], "varianten": ["dead-line"],
      "hinweis": "Merkhilfe/False Friend", "beispiel": "The deadline is Friday." }
  ],
  "saetze": [
    { "id": "s1", "fremd": "We're running out of time.", "de": "Uns läuft die Zeit davon.", "alt": ["Die Zeit wird knapp."],
      "varianten": ["We are running out of time."], "luecke": "running out of", "falsch": ["running away from", "going out of"],
      "erklaerung": "run out of sth = etwas geht aus." }
  ],
  "aufgaben": [ … siehe unten … ]
}
```

| Feld | Regeln |
|---|---|
| `niveau` | eines der `niveaus` aus kurs.json |
| `stufe` | 1–9, steuert Optionenzahl und Eingabeaufgaben (Richtwert: A1 1, A2 2, B1 3–4, B2 5–6, C1 7–8, C2 9) |
| `woerter` | ≥ 4, ideal 10–12. `fremd` = Fremdsprache (Verben gern mit „to“), `de` kurz, Synonyme in `alt`, andere Schreibweisen (US/GB) in `varianten`. In 4er-Gruppen wird daraus je ein „Neue Wörter“-Knoten. |
| `saetze` | 6–10, mindestens 3 Wörter, **mit** Satzzeichen. `varianten` = weitere richtige Fassungen (auch Kurzformen – die werden aber ohnehin erkannt: *don't = do not*). |
| `luecke` + `falsch` | optional: Wort(e), die **genau so** in `fremd` vorkommen, plus 2–3 plausible falsche Optionen. |

**IDs von Wörtern, Sätzen und Aufgaben müssen innerhalb der Einheit gemeinsam eindeutig sein** (Fortschritt:
`<einheit>/<id>`).

### `aufgaben` – Übungen für Fortgeschrittene

Jede Aufgabe braucht eine **`erklaerung` auf Deutsch** (wird bei Fehlern gezeigt: Regel oder Bedeutungsunterschied).

```json
[
  { "id": "k1", "typ": "kollokation", "satz": "We've ___ good progress.", "optionen": ["made", "done", "had"], "richtig": 0,
    "erklaerung": "Fortschritte machen = make progress." },
  { "id": "g1", "typ": "grammatik", "satz": "If it ___ tomorrow, …", "optionen": ["rains", "will rain"], "richtig": 0, "erklaerung": "…" },
  { "id": "r1", "typ": "register", "frage": "Welcher Schluss passt in eine formelle E-Mail?", "optionen": ["…", "…"], "richtig": 0, "erklaerung": "…" },
  { "id": "i1", "typ": "idiom", "frage": "Was bedeutet „to cut corners“?", "satz": "Optionaler Kontextsatz", "optionen": ["…"], "richtig": 0, "erklaerung": "…" },
  { "id": "y1", "typ": "synonym", "satz": "We need a ___ amount of data.", "optionen": ["large", "big", "great"], "richtig": 0, "erklaerung": "…" },

  { "id": "u1", "typ": "umformung", "satz": "I'm sorry I didn't go to university.", "schluessel": "WISH",
    "anfang": "I", "ende": "to university.", "loesungen": ["wish I had gone", "wish I'd gone"],
    "erklaerung": "Bedauern Vergangenheit: I wish + Past Perfect." },
  { "id": "w1", "typ": "wortbildung", "satz": "She is very ___ .", "stamm": "RELY", "loesungen": ["reliable"], "erklaerung": "…" },
  { "id": "f1", "typ": "fehler", "satz": "I have lived here since five years.", "fehler": "since", "korrektur": ["for"],
    "erklaerung": "Zeitraum → for." },

  { "id": "l1", "typ": "lesen", "titel": "Überschrift (optional)", "text": "Selbst geschriebener Text …\nAbsatz 2",
    "fragen": [ { "frage": "…?", "optionen": ["…", "…", "…"], "richtig": 0, "erklaerung": "…" } ] },
  { "id": "h1", "typ": "hoerverstehen", "text": "Wird vorgelesen (Ansage, kurzer Dialog) …",
    "fragen": [ { "frage": "…?", "optionen": ["…", "…"], "richtig": 0, "erklaerung": "…" } ] }
]
```

| Typ | Darstellung | Regeln |
|---|---|---|
| `kollokation`, `grammatik`, `register`, `idiom`, `synonym` | Auswahl (1–9). `___` in `satz` = Lücke, wird mit der Wahl gefüllt. | `frage` oder `satz` nötig; Optionen ohne Dubletten; `frage` ersetzt den Standardtitel. |
| `umformung` | Satz + Schlüsselwort + Rahmen `anfang ___ ende`, Eingabe | **jede** Lösung enthält das Schlüsselwort; mehrere Lösungen angeben. Wer den ganzen Satz tippt, wird auch verstanden. |
| `wortbildung` | Satz mit `___` + Stammwort, Eingabe | Pluralformen etc. ausschreiben (`complaints`). |
| `fehler` | Wörter antippen, dann ersetzen | `fehler` = ganze Wörter aus `satz` (auch mehrere: `"since three years"`); **nur ein Fehler pro Satz**; `korrektur` = Ersatz für genau diese Wörter. |
| `lesen` | Text + je Frage eine Auswahlübung | 60–120 Wörter, 1–3 Fragen, Fragen/Optionen auf Deutsch. |
| `hoerverstehen` | Vorlesen (🔊/🐢) + Fragen | 1–4 Sätze, ohne Sprechernamen („A:“ würde mitgelesen). |

**Eingaben** werden tolerant verglichen: Groß-/Kleinschreibung, Satzzeichen und Kurzformen (*I'd/I had/I would,
don't/do not, can't/cannot*) egal; ein kleiner Tippfehler in einem längeren Wort zählt als „fast richtig“ – außer am
Wortanfang (*un-/in-*) und an den letzten zwei Buchstaben (*-s, -ed*), weil dort meist Grammatikfehler stecken.

### Wie der Pfad entsteht

Pro Einheit: Neue Wörter (je 4) → Sätze bauen → Truhe → restliche Wörter → **Grammatik & Stil** (Hälfte der
Aufgaben) → **Lesen & Hören** (lesen/hoerverstehen + Diktat + Nachsprechen) → **Vertiefung** (andere Hälfte, ab 6
Aufgaben) → Schwache Stellen → Meilenstein. Danach endlose Meisterrunden.

- **Einstufungstest** (24 Aufgaben, adaptiv): zieht Aufgaben aus den Einheiten des jeweiligen Niveaus (keine Lese-/
  Hörtexte). Für eine gute Einstufung braucht jedes Niveau **mindestens ~10 Wörter und ~8 Aufgaben/Lücken-Sätze**.
- **Niveau-Sprung**: 12 Aufgaben über das Niveau darunter, höchstens 3 Fehler.
- **Übersprungenes** gilt als erledigt, bleibt offen; Fehler aus Test/Sprung landen bei „Schwache Stellen“ und in den
  Meisterrunden. Fortschritt wie bei Chinesisch in `pfad_fortschritt` (Felder `einstufung`, `stimme` zusätzlich).
