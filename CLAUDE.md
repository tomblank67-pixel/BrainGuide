# BrainGuide – Hinweise für Claude

Persönliche Lern-App (PWA) von und für den Repo-Besitzer und eingeladene Freunde. Oberfläche auf Deutsch.

- **Frontend:** Vite + React + TypeScript, `HashRouter`, ausgeliefert über GitHub Pages unter `/BrainGuide/`.
- **Backend:** Supabase (Auth, Postgres mit RLS, Edge Functions). Schema-Änderungen nur als neue Datei in
  `supabase/migrations/`, nie bestehende Migrationen ändern. Jede Tabelle bekommt RLS.
- **Login:** nur Benutzername + Passwort; intern `<name>@users.brainguide.app` (keine Mails). Registrierung nur
  über die Edge Function `register` mit Einladungscode. Der erste Account wird Admin.
- **Inhalte:** JSON unter `public/content/`, Format und Regeln in `CONTENT.md`. Öffentlich – nichts Privates.
- **Kosten:** alles muss im kostenlosen Rahmen bleiben (Supabase Free, GitHub Free). Keine Live-KI.
- **Design:** schlicht, modern, Akzent `#E63946`, Tag-/Nachtmodus über CSS-Variablen in `src/styles.css`.
- **Veröffentlichen:** Nur auf `main` pushen, wenn der Nutzer das ausdrücklich sagt.
- Vor dem Commit: `npm run build` muss fehlerfrei durchlaufen.
