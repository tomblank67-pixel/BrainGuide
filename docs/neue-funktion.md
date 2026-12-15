# Anleitung: Neue Funktion in der App

Für alles, was Code braucht (Kalender, Push, neuer Quiztyp, neue Seite …). Erst [`../CLAUDE.md`](../CLAUDE.md) lesen.

## Technik

- Vite + React 19 + TypeScript, `HashRouter` (Routen in `src/App.tsx`), keine UI-Bibliothek, kein Tailwind.
- Styling ausschließlich in `src/styles.css` mit CSS-Variablen (`--brand`, `--bg`, `--surface`, `--text`, `--muted`,
  `--border`) → Tag/Nacht funktioniert automatisch. Vorhandene Klassen wiederverwenden.
- Daten: `supabase` aus `src/lib/supabase.ts`, aktueller Nutzer über `useAuth()` aus `src/lib/auth.tsx`.
- Inhalte: Typen und Loader in `src/lib/content.ts`.
- PWA über `vite-plugin-pwa` (`vite.config.ts`). Für Web-Push muss später auf `injectManifest` mit eigenem
  Service Worker umgestellt werden.

## Lernpfad: neue Übungsart

Die Pfad-Engine (`src/lib/pfad/engine.ts`) wählt pro Kurs ein Profil: `chinesisch` → `generator.ts`,
`sprache` → `generator-sprache.ts`. Neue Übungsart:
1. Inhaltsformat (falls nötig) in `typen.ts` (`SAufgabe`) + `scripts/validate-content.mjs` + `CONTENT.md`.
2. Anzeigetyp in `typen.ts` (`Aufgabe`), Erzeugung im passenden Generator (bei `sprache`: `aufgabenAusRoh`, Name in
   `UEBUNGSARTEN`), Darstellung in `components/pfad/Uebungen.tsx` (Prüffunktion über `setPruefer`).
3. Texteingaben mit `vergleicheFremd` aus `lib/pfad/text.ts` prüfen (Kurzformen, Tippfehler, mehrere Lösungen).

## Neue Lernansicht / Übungsart → Lernkalender anschließen

Jede Seite, auf der gelernt wird, ruft `useLernzeit()` aus `src/lib/aktivitaet.ts` auf. Sonst taucht die Zeit
nicht im Kalender auf.

```tsx
const { aufgabe } = useLernzeit(
  geladen ? { lernfeld, kurs, bereich: lektionOderEinheitId, titel: 'Anzeigename', art: 'quiz' } : null,
)
// bei jeder beantworteten Aufgabe:
aufgabe(richtig)
```

- `art`: `lesen`, `karten`, `quiz`, `wiederholen`, `pfad` (neue Arten: Check-Constraint in einer **neuen** Migration
  erweitern und `ART_ICON`/`ART_TEXT` in `src/pages/Kalender.tsx` ergänzen).
- Den Hook **vor** frühen `return`s aufrufen (React-Hook-Regeln); `null` übergeben, solange nichts geladen ist
  oder die Runde beendet ist.
- Gemessen wird nur aktive Zeit (Tab sichtbar, Interaktion in den letzten 2 Minuten); gespeichert alle 30 s und beim
  Verlassen. Einträge desselben Tages mit gleichem `lernfeld/kurs/bereich/art` werden aufaddiert.

## Datenbank-Änderung

1. Neue Datei `supabase/migrations/<JJJJMMTTHHMMSS>_<name>.sql` (Zeitstempel größer als alle vorhandenen).
2. Jede Tabelle: `enable row level security`, Policy auf `auth.uid()`, und **ausdrücklich**
   `grant … to authenticated;` sowie `grant all … to service_role;` (Vorlage: `20261216000000_karten_fortschritt.sql`).
3. Nie bestehende Migrationen ändern.
4. Beim Push auf `main` spielt die Action `supabase` sie automatisch ein (`supabase db push`).

## Edge Function

Ordner `supabase/functions/<name>/index.ts` (Deno). Braucht sie keinen eingeloggten Nutzer, in `supabase/config.toml`
`[functions.<name>] verify_jwt = false` setzen. Secret Key: `SUPABASE_SECRET_KEYS` (JSON) bzw.
`SUPABASE_SERVICE_ROLE_KEY` – siehe `register/index.ts`. Wird beim Push auf `main` automatisch deployt.

## Neuer Inhaltstyp (z. B. neuer Quiztyp)

1. Typ in `src/lib/content.ts` ergänzen.
2. Darstellung in der passenden Komponente (`src/components/Quiz.tsx` …).
3. Prüfung in `scripts/validate-content.mjs` ergänzen.
4. Format in `CONTENT.md` dokumentieren (mit Beispiel) – sonst wissen Inhalts-Chats nichts davon.

## Testen

- `npm run build` muss fehlerfrei sein.
- UI-Test ohne echtes Supabase: mit `VITE_SUPABASE_URL=https://mock.supabase.co VITE_SUPABASE_ANON_KEY=test npm run build`
  bauen, `npx vite preview` starten und mit Playwright die Supabase-Aufrufe per `context.route()` simulieren;
  Session per `localStorage['sb-mock-auth-token']` setzen. Echtes Supabase ist aus der Sandbox nicht erreichbar.
- Nach Abschluss: Fahrplan in `CLAUDE.md` aktualisieren.
