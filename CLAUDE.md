# BrainGuide – Anleitung für Claude

Persönliche Lern-App (PWA) des Repo-Besitzers und eingeladener Freunde. **Oberfläche und Doku auf Deutsch.**
Live: https://tomblank67-pixel.github.io/BrainGuide/

## Was willst du tun? → Lies genau diese Datei

| Aufgabe | Anleitung | Code anfassen? |
|---|---|---|
| Neuen **Kurs** in einem bestehenden Lernfeld (z. B. Chinesisch unter Sprachen) | [`docs/neuer-kurs.md`](docs/neuer-kurs.md) | ❌ nein, nur JSON |
| Neue **Einheit im Chinesisch-Lernpfad** | [`CONTENT.md`](CONTENT.md) → Abschnitt „Lernpfad-Kurse“ | ❌ nein, nur JSON |
| Neue **Einheit im Englisch-Pfad** (oder neue Sprache mit Niveaus A1–C2) | [`CONTENT.md`](CONTENT.md) → Abschnitt „Sprachkurse mit Niveaus“ | ❌ nein, nur JSON |
| Neue **Lektionen** zu einem bestehenden Kurs | [`docs/neuer-kurs.md`](docs/neuer-kurs.md) → Abschnitt „Lektion ergänzen“ | ❌ nein |
| Komplett neues **Lernfeld** (z. B. „Geschichte“) | [`docs/neues-lernfeld.md`](docs/neues-lernfeld.md) | ❌ nein |
| Neue **Funktion** in der App (Kalender, Push, neuer Quiztyp …) | [`docs/neue-funktion.md`](docs/neue-funktion.md) | ✅ ja |
| Genaues **Inhaltsformat** nachschlagen | [`CONTENT.md`](CONTENT.md) | – |

Für reine Inhaltsarbeit musst du **keine** Dateien unter `src/` lesen – das spart Tokens.

## Projektkarte

```
public/content/          ← ALLE Lerninhalte (JSON). Format: CONTENT.md
  index.json             ← Katalog der Lernfelder
  <lernfeld>/lernfeld.json
  <lernfeld>/<kurs>/kurs.json
  <lernfeld>/<kurs>/<lektion>.json
  sprachen/chinesisch/einheiten/<id>.json  ← Lernpfad-Einheiten (Wörter, Sätze, Zeichen)
  sprachen/englisch/einheiten/<id>.json    ← Englisch-Pfad A1–C2 (Wörter, Sätze, Aufgaben: Umformung, Fehler …)
scripts/validate-content.mjs  ← prüft Inhalte, läuft vor jedem Build
src/
  pages/                 ← Seiten (Home, Entdecken, LernfeldSeite, KursSeite, LektionSeite, Wiederholen, PfadSitzung, Kalender, Einstellungen, Login, Register)
  components/            ← Karteikarten (Spaced Repetition), Quiz, Markdown, Layout, Logo
  components/pfad/       ← Lernpfad: PfadUebersicht (Pfad, Niveau-Abschnitte), Uebungen (alle Übungstypen), Einstufung
                           (adaptiver Einstufungstest), Hanzi (Pinyin über Zeichen)
  lib/                   ← content.ts (Typen + Laden), srs.ts (Wiederholungsplan), auth.tsx, supabase.ts, config.ts, theme.ts, speech.ts (Vorlesen + Spracherkennung),
                           aktivitaet.ts (Lernzeit-Erfassung für den Kalender: useLernzeit, Login-Tage)
  lib/pfad/              ← engine.ts (wählt per kurs.json → pfad.profil den Generator), generator.ts (Chinesisch),
                           generator-sprache.ts (Englisch & Co.: Niveaus, Einstufung, Sprung), text.ts (tolerante
                           Antwortprüfung), typen.ts, fortschritt.ts (XP, Serie, Sync), pinyin.ts, daten.ts
  styles.css             ← komplettes Design, CSS-Variablen für Tag/Nacht
supabase/migrations/     ← Datenbankschema (nur neue Dateien anlegen, nie alte ändern)
supabase/functions/      ← Edge Functions (register = Registrierung mit Einladungscode)
.github/workflows/       ← deploy (Pages), supabase (DB + Functions), keepalive
```

## Feste Regeln

1. **Git:** Arbeite auf deinem zugewiesenen Branch. Auf `main` pushen **nur**, wenn der Nutzer es ausdrücklich sagt
   („push auf main“). Dann: `git push origin <dein-branch>:main`. Vorher `git fetch origin main` und ggf. mergen,
   weil andere Chats parallel arbeiten.
2. **Vor jedem Commit:** `npm install` (falls nötig) und `npm run build` – muss fehlerfrei durchlaufen.
   Für reine Inhalte reicht `npm run check-content`.
3. **Nach dem Push auf main** laufen GitHub Actions automatisch (App ca. 1 Min., Datenbank nur bei Änderungen in
   `supabase/`). Status prüfen: `gh api repos/tomblank67-pixel/BrainGuide/commits/main/check-runs --jq '.check_runs[] | [.name,.status,.conclusion] | @tsv'`
4. **IDs sind dauerhaft.** Lernfeld-, Kurs-, Lektions- und Karten-IDs nie umbenennen oder löschen, wenn sie schon
   online waren – daran hängt der Lernfortschritt aller Nutzer. Nur ergänzen.
5. **Alles im Repo ist öffentlich** (öffentliches Repo + GitHub Pages). Keine privaten Daten, keine Secrets,
   keine urheberrechtlich geschützten Texte (z. B. Uni-Skripte) in `public/content/`.
6. **Kosten: 0 €.** Supabase Free, GitHub Free, keine Live-KI/API-Kosten. Inhalte werden im Chat erstellt.
7. **Datenbank:** Änderungen nur als neue Datei `supabase/migrations/<JJJJMMTTHHMMSS>_<name>.sql`. Jede Tabelle
   bekommt RLS **und** ausdrückliche `grant`s (neue Supabase-Projekte vergeben keine Rechte automatisch).
8. **Login:** nur Benutzername + Passwort (intern `<name>@users.brainguide.app`, keine Mails). Registrierung nur
   über die Edge Function `register` mit Einladungscode.
9. **Supabase-Abfragen** starten erst mit `await`/`.then()` – ein `void supabase.from(...)…` ohne `.then()` sendet nichts.
10. **Design:** schlicht, modern, Akzent `#E63946`, Tag-/Nachtmodus. Neue UI nutzt die vorhandenen Klassen
   (`card`, `btn`, `btn primary`, `grid`, `list`, `muted`, `segmented` …) aus `src/styles.css`.
   **Hub-Seiten** (Start, Entdecken, Kalender, Einstellungen, Login) haben ein verspieltes Design: animierter
   Hintergrund (`components/HubHintergrund.tsx`), Glas-Karten, Kacheln `feld-kachel`, Einblend-Animationen
   (Abschnitt „Hub-Design“ in `styles.css`). Welche Routen dazugehören: `HUB` in `components/Layout.tsx`.
   Lernfeld-/Kurs-/Übungsseiten bleiben bewusst ruhig. Animationen respektieren `prefers-reduced-motion`.

## Stand & Fahrplan

- ✅ Phase 1: Login, Einladungscodes, Startbildschirm, Entdecken, Tag/Nacht, PWA
- ✅ Phase 2 (Engine): Lernfeld → Kurs → Lektion mit Lerntext, Kurzfassung, Karteikarten (Spaced Repetition,
  Tabelle `karten_fortschritt`), Quiz (Auswahl/Eingabe), Vorlesen per Sprachausgabe
- ✅ Chinesisch-Lernpfad: 12 Einheiten (Töne bis Redewendungen), endlose Meisterrunden, 8 Übungsarten, XP/Serie/
  Tagesziel, „Springen“-Test, Truhen, Karteikarten; Tabelle `pfad_fortschritt`. Neue Übungstypen: `lib/pfad/generator.ts`
  + `components/pfad/Uebungen.tsx`
- ✅ Englisch-Lernpfad (Profil `sprache`): 16 Einheiten A1–C2, Schwerpunkt B2/C1; GER-Niveau-Abschnitte, adaptiver
  Einstufungstest, „Zu B2/C1 springen“, Stimme en-GB/en-US, Übungen: Umformung, Wortbildung, Kollokation, Fehler finden,
  Register, Lese-/Hörverstehen, Idioms/Synonyme. Die Pfad-Engine ist sprachunabhängig: Profil in `kurs.json`
  (`chinesisch` | `sprache`) legt Generator und Übungsarten fest – neue Sprachen (Spanisch …) brauchen nur JSON.
- ✅ Phase 3: Kalender (`/kalender`): Login-Tage, Lerntage farblich nach Dauer, Serie, Tagesdetail (was/wie lange/
  wie viele richtig), Lernzeit nachtragen. Tabellen `login_tage`, `lern_aktivitaet`, RPC `aktivitaet_erfassen`.
  **Jede Lernansicht muss `useLernzeit()` aufrufen** (siehe `docs/neue-funktion.md`), sonst fehlt sie im Kalender.
- ⏳ Phase 4: Termine/Erinnerungen pro Lernfeld, Web-Push (iPhone nur als installierte PWA), iCal-Feed
