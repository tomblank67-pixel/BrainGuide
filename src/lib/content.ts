// Lerninhalte liegen als JSON-Dateien unter public/content/ und werden zur Laufzeit geladen.
// Format, Regeln und Beispiele: CONTENT.md. Geprüft wird alles von scripts/validate-content.mjs.
import type { PfadKonfig } from './pfad/typen'

export type LernfeldInfo = {
  id: string
  titel: string
  beschreibung: string
  emoji: string
  farbe?: string
}

export type KursInfo = { id: string; titel: string; beschreibung?: string; emoji?: string }

export type Lernfeld = LernfeldInfo & {
  hinweis?: string
  kurse: KursInfo[]
}

export type LektionInfo = { id: string; titel: string; beschreibung?: string }

export type Kurs = KursInfo & {
  /** BCP-47-Sprachcode für die Sprachausgabe, z. B. "zh-CN", "es-ES". */
  sprache?: string
  lektionen: LektionInfo[]
  /** Lernpfad-Kurs (Chinesisch, Englisch …): Einheiten unter einheiten/<id>.json, Profil, Niveaus. Format: CONTENT.md */
  pfad?: PfadKonfig
}

export type Karte = {
  id: string
  vorne: string
  hinten: string
  /** z. B. Pinyin oder Lautschrift, wird unter "vorne" angezeigt (nach dem Umdrehen). */
  aussprache?: string
  beispiel?: string
  hinweis?: string
  /** Welche Seite vorgelesen wird. Standard: "vorne". false = gar nicht. */
  vorlesen?: 'vorne' | 'hinten' | false
}

export type QuizFrage =
  | { id: string; typ: 'auswahl'; frage: string; optionen: string[]; richtig: number; erklaerung?: string }
  | { id: string; typ: 'eingabe'; frage: string; antworten: string[]; erklaerung?: string }

export type Lektion = LektionInfo & {
  lerntext?: string
  zusammenfassung?: string
  karten?: Karte[]
  quiz?: QuizFrage[]
}

const base = `${import.meta.env.BASE_URL}content/`

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(base + path, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`Inhalt nicht gefunden: ${path}`)
  return res.json() as Promise<T>
}

export const loadKatalog = () =>
  getJson<{ lernfelder: LernfeldInfo[] }>('index.json').then((d) => d.lernfelder)

export const loadLernfeld = (feld: string) => getJson<Lernfeld>(`${feld}/lernfeld.json`)

export const loadKurs = (feld: string, kurs: string) => getJson<Kurs>(`${feld}/${kurs}/kurs.json`)

export const loadLektion = (feld: string, kurs: string, lektion: string) =>
  getJson<Lektion>(`${feld}/${kurs}/${lektion}.json`)

/** Eindeutiger, dauerhafter Schlüssel einer Karte für den Lernfortschritt. */
export const kartenSchluessel = (feld: string, kurs: string, lektion: string, karte: string) =>
  `${feld}/${kurs}/${lektion}/${karte}`
