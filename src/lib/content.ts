// Lerninhalte liegen als JSON-Dateien unter public/content/ und werden zur Laufzeit geladen.
// Aufbau und Regeln: siehe CONTENT.md im Repo.

export type LernfeldInfo = {
  id: string
  titel: string
  beschreibung: string
  emoji: string
  farbe?: string
}

export type Thema = {
  id: string
  titel: string
  beschreibung?: string
  einheiten?: { id: string; titel: string }[]
}

export type Lernfeld = LernfeldInfo & {
  hinweis?: string
  themen: Thema[]
}

const base = `${import.meta.env.BASE_URL}content/`

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(base + path, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`Inhalt nicht gefunden: ${path}`)
  return res.json() as Promise<T>
}

export const loadKatalog = () =>
  getJson<{ lernfelder: LernfeldInfo[] }>('index.json').then((d) => d.lernfelder)

export const loadLernfeld = (id: string) => getJson<Lernfeld>(`${id}/lernfeld.json`)
