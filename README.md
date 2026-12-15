<p align="center"><img src="public/logo.svg" width="96" alt="BrainGuide Logo"></p>
<h1 align="center">BrainGuide</h1>
<p align="center">Persönliche Lern-App · installierbar auf iPhone & PC</p>

## Einrichtung (einmalig)

### 1. Supabase-Projekt
1. Auf [supabase.com](https://supabase.com) kostenlos registrieren → **New project** (Region: *Frankfurt*). Datenbank-Passwort notieren.
2. **Authentication → Sign In / Providers → Email**: *Confirm email* **ausschalten**.
   *Allow new users to sign up* kann ebenfalls aus – Registrierung läuft nur über Einladungscodes.

### 2. Werte in GitHub hinterlegen
Im Repo unter **Settings → Secrets and variables → Actions**:

| Art | Name | Woher |
|---|---|---|
| Variable | `SUPABASE_URL` | Supabase → Project Settings → API (Project URL) |
| Variable | `SUPABASE_ANON_KEY` | dort: *anon public* bzw. *publishable* Key |
| Variable | `SUPABASE_PROJECT_REF` | der Teil `xxxx` aus `https://xxxx.supabase.co` |
| Secret | `SUPABASE_DB_PASSWORD` | Datenbank-Passwort aus Schritt 1 |
| Secret | `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access Tokens → *Generate new token* |

> Der *service_role*/*secret* Key wird nirgends eingetragen.

### 3. GitHub Pages
**Settings → Pages → Source: GitHub Actions**.

### 4. Start
Nach dem nächsten Push auf `main` laufen die Actions, danach ist die App erreichbar unter
**https://tomblank67-pixel.github.io/BrainGuide/**.
Der **erste registrierte Account braucht keinen Einladungscode und wird Admin** – also direkt selbst registrieren.
Einladungscodes für Freunde erstellst du danach unter *Einstellungen*.

**Auf dem iPhone installieren:** Seite in Safari öffnen → Teilen → *Zum Home-Bildschirm*.

## Entwicklung

```bash
npm install
VITE_SUPABASE_URL=… VITE_SUPABASE_ANON_KEY=… npm run dev
```

- Lerninhalte: siehe [`CONTENT.md`](CONTENT.md)
- Datenbank-Änderungen: neue Datei in `supabase/migrations/` – wird per Action automatisch eingespielt.
