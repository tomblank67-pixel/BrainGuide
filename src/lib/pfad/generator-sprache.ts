// Lernpfad für allgemeine Sprachkurse (Profil "sprache", z. B. Englisch): Pfad mit GER-Niveaus,
// Übungsrunden, Einstufungstest und Niveau-Sprungtest. Chinesisch hat seinen eigenen Generator (generator.ts).
// Neue Übungsart: Inhaltstyp in typen.ts (SAufgabe), Umwandlung in `aufgabeAus`, Darstellung in Uebungen.tsx.
import type { Aufgabe, Knoten, NiveauInfo, Option, PfadEinheit, SAufgabe, SprachEinheit, SSatz, SWort } from './typen'
import type { PfadStand } from './fortschritt'
import { FARBEN, eins, mische, stueckeln, zufall } from './generator'
import { ohneRand, woerterVon } from './text'

export const NIVEAUS_STANDARD: NiveauInfo[] = [
  { id: 'A1', titel: 'Einstieg' },
  { id: 'A2', titel: 'Grundlagen' },
  { id: 'B1', titel: 'Mittelstufe' },
  { id: 'B2', titel: 'Gute Mittelstufe' },
  { id: 'C1', titel: 'Fortgeschritten' },
  { id: 'C2', titel: 'Fast muttersprachlich' },
]

// ---------------- Pfad aufbauen ----------------

const istVerstehen = (a: SAufgabe) => a.typ === 'lesen' || a.typ === 'hoerverstehen'

export function baueEinheitS(e: SprachEinheit, index: number): PfadEinheit<SprachEinheit> {
  const k = (art: Knoten['art'], nr: number, titel: string, woerter?: string[]): Knoten => ({ id: `${e.id}.${art}${nr}`, art, titel, einheit: e.id, woerter })
  const gruppen = stueckeln(e.woerter, 4)
  const lernen = gruppen.map((g, i) => k('lernen', i + 1, g.map((w) => w.fremd).join(' · '), g.map((w) => w.id)))
  const mitte = Math.max(1, Math.ceil(lernen.length / 2))
  const auf = e.aufgaben ?? []
  const uebung = auf.filter((a) => !istVerstehen(a))
  const knoten: Knoten[] = [...lernen.slice(0, mitte), k('saetze', 1, 'Sätze bauen'), k('truhe', 1, 'Schatztruhe'), ...lernen.slice(mitte)]
  if (uebung.length) knoten.push(k('training', 1, 'Grammatik & Stil'))
  knoten.push(k('hoeren', 1, auf.some(istVerstehen) ? 'Lesen & Hören' : 'Hören & Sprechen'))
  if (uebung.length >= 6) knoten.push(k('training', 2, 'Vertiefung'))
  knoten.push(k('praxis', 1, 'Schwache Stellen üben'), k('test', 1, 'Meilenstein'))
  return { ...e, index, farbe: FARBEN[index % FARBEN.length], knoten }
}

export function baueEndlosS(n: number, index: number): PfadEinheit<SprachEinheit> {
  const id = `endlos-${n}`
  const k = (art: Knoten['art'], nr: number, titel: string): Knoten => ({ id: `${id}.${art}${nr}`, art, titel, einheit: id })
  return {
    id,
    titel: `Meisterrunde ${n}`,
    beschreibung: 'Alles bisher Gelernte gemischt – mit Schwerpunkt auf deinen Fehlern und deinem Niveau.',
    emoji: n % 3 === 1 ? '🏆' : n % 3 === 2 ? '🎓' : '🌟',
    stufe: 9,
    niveau: 'endlos',
    woerter: [],
    saetze: [],
    index,
    farbe: FARBEN[index % FARBEN.length],
    endlos: true,
    knoten: [
      k('praxis', 1, 'Gemischte Wiederholung'),
      k('training', 1, 'Grammatik & Stil'),
      k('hoeren', 1, 'Lesen & Hören'),
      k('truhe', 1, 'Schatztruhe'),
      k('praxis', 2, 'Schwache Stellen'),
      k('saetze', 1, 'Übersetzen'),
      k('test', 1, `Meilenstein ${n}`),
    ],
  }
}

export function bauePfadS(einheiten: SprachEinheit[], endlosAnzahl: number): PfadEinheit<SprachEinheit>[] {
  const pfad = einheiten.map((e, i) => baueEinheitS(e, i))
  for (let n = 1; n <= Math.max(1, endlosAnzahl); n++) pfad.push(baueEndlosS(n, pfad.length))
  return pfad
}

// ---------------- Einträge ----------------

/** Ein lernbarer Eintrag: Wort, Satz oder Aufgabe – mit dauerhaftem Schlüssel "<einheit>/<id>". */
type Eintrag = { key: string; e: SprachEinheit; niveau: number } & (
  | { art: 'wort'; w: SWort }
  | { art: 'satz'; s: SSatz }
  | { art: 'aufgabe'; a: SAufgabe }
)

const keyVon = (e: SprachEinheit, id: string) => `${e.id}/${id}`

function eintraege(e: SprachEinheit, niveaus: NiveauInfo[]): Eintrag[] {
  const niveau = Math.max(0, niveaus.findIndex((n) => n.id === e.niveau))
  return [
    ...e.woerter.map((w): Eintrag => ({ key: keyVon(e, w.id), e, niveau, art: 'wort', w })),
    ...e.saetze.map((s): Eintrag => ({ key: keyVon(e, s.id), e, niveau, art: 'satz', s })),
    ...(e.aufgaben ?? []).map((a): Eintrag => ({ key: keyVon(e, a.id), e, niveau, art: 'aufgabe', a })),
  ]
}

type Kontext = {
  stufe: number
  audio: boolean
  /** bekannte Wörter (für Ablenker) */
  woerter: (SWort & { key: string })[]
  saetze: SSatz[]
  erlaubt: Set<string> | null
}

const anzahlOptionen = (stufe: number) => (stufe <= 1 ? 3 : 4)

function mitOptionen(richtig: Option, falsche: Option[]) {
  const optionen = mische([richtig, ...falsche])
  return { optionen, richtig: optionen.indexOf(richtig) }
}

function andere<T extends { fremd: string; de: string }>(w: T, pool: T[], n: number, feld: 'de' | 'fremd') {
  const gesehen = new Set([w[feld].toLowerCase()])
  const out: T[] = []
  for (const x of mische(pool)) {
    if (out.length >= n) break
    if (gesehen.has(x[feld].toLowerCase())) continue
    gesehen.add(x[feld].toLowerCase())
    out.push(x)
  }
  return out
}

const wortInfo = (w: SWort) => `${w.fremd} = ${w.de}${w.hinweis ? `. ${w.hinweis}` : ''}`
const satzInfo = (s: SSatz) => `${s.fremd} – ${s.de}${s.erklaerung ? ` ${s.erklaerung}` : ''}`

// ---------------- Übungen aus Wörtern und Sätzen ----------------

type W = SWort & { key: string }

const f = {
  vokabel: (w: W): Aufgabe => ({ typ: 'vokabel', wort: w, woerter: [w.key] }),

  bedeutung(w: W, k: Kontext): Aufgabe {
    const falsch = andere(w, k.woerter, anzahlOptionen(k.stufe) - 1, 'de').map((x) => ({ text: x.de }))
    return { typ: 'auswahl', titel: 'Was bedeutet das?', vorgabe: { fremd: w.fremd }, audio: w.fremd, ...mitOptionen({ text: w.de }, falsch), woerter: [w.key], erklaerung: wortInfo(w) }
  },

  wahl(w: W, k: Kontext): Aufgabe {
    const falsch = andere(w, k.woerter, anzahlOptionen(k.stufe) - 1, 'fremd').map((x) => ({ text: x.fremd }))
    return { typ: 'auswahl', titel: `Wie sagt man „${w.de}“?`, ...mitOptionen({ text: w.fremd }, falsch), woerter: [w.key], erklaerung: wortInfo(w) }
  },

  hoerWahl(w: W, k: Kontext): Aufgabe | null {
    if (!k.audio) return null
    const falsch = andere(w, k.woerter, anzahlOptionen(k.stufe) - 1, 'de').map((x) => ({ text: x.de }))
    return { typ: 'auswahl', titel: 'Hör zu: Was bedeutet das?', audio: w.fremd, nurAudio: true, ...mitOptionen({ text: w.de }, falsch), woerter: [w.key], erklaerung: wortInfo(w) }
  },

  paare(ws: W[]): Aufgabe | null {
    const eindeutig = ws.filter((w, i) => ws.findIndex((x) => x.fremd === w.fremd || x.de === w.de) === i).slice(0, 5)
    if (eindeutig.length < 3) return null
    return { typ: 'paare', titel: 'Finde die Paare', paare: eindeutig.map((w) => ({ links: { text: w.fremd }, rechts: { text: w.de } })), woerter: eindeutig.map((w) => w.key) }
  },

  eingabeFremd: (w: W): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Schreibe auf Englisch',
    vorgabe: { text: w.de },
    modus: 'fremd',
    antworten: [w.fremd, ...(w.varianten ?? [])],
    platzhalter: 'Auf Englisch',
    woerter: [w.key],
    erklaerung: wortInfo(w),
  }),

  eingabeDe: (w: W): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Übersetze ins Deutsche',
    vorgabe: { fremd: w.fremd },
    audio: w.fremd,
    modus: 'de',
    antworten: [w.de, ...(w.alt ?? [])],
    platzhalter: 'Auf Deutsch',
    woerter: [w.key],
    erklaerung: wortInfo(w),
  }),

  satzbau(s: SSatz, key: string, k: Kontext, nurAudio = false): Aufgabe | null {
    const teile = woerterVon(s.fremd).map(ohneRand).filter(Boolean)
    if (teile.length < 3 || (nurAudio && !k.audio)) return null
    const vorhanden = new Set(teile.map((t) => t.toLowerCase()))
    const ablenker: Option[] = []
    for (const x of mische(k.saetze)) {
      if (ablenker.length >= Math.min(4, 1 + Math.floor(k.stufe / 3))) break
      const t = ohneRand(eins(woerterVon(x.fremd)) ?? '')
      if (t && !vorhanden.has(t.toLowerCase())) {
        vorhanden.add(t.toLowerCase())
        ablenker.push({ text: t })
      }
    }
    const sortiert = (a: string[]) => [...a].map((x) => x.toLowerCase()).sort().join('|')
    const varianten = (s.varianten ?? []).map((v) => woerterVon(v).map(ohneRand)).filter((v) => sortiert(v) === sortiert(teile))
    return {
      typ: 'bauen',
      titel: nurAudio ? 'Schreibe, was du hörst' : 'Übersetze ins Englische',
      richtung: 'fremd',
      vorgabe: nurAudio ? undefined : { text: s.de },
      audio: nurAudio ? s.fremd : undefined,
      nurAudio,
      kacheln: mische([...teile.map((text) => ({ text })), ...ablenker]),
      loesungen: [teile, ...varianten],
      anzeige: s.fremd,
      woerter: [key],
      erklaerung: s.erklaerung,
    }
  },

  satzDe(s: SSatz, key: string, k: Kontext): Aufgabe | null {
    const de = (x: string) => x.replace(/[.,!?;:„“"()–]/g, ' ').trim().split(/\s+/).filter(Boolean)
    const woerter = de(s.de)
    if (woerter.length < 2) return null
    const vorhanden = new Set(woerter.map((x) => x.toLowerCase()))
    const ablenker: Option[] = []
    for (const x of mische(k.saetze)) {
      if (ablenker.length >= 3) break
      const t = eins(de(x.de))
      if (t && !vorhanden.has(t.toLowerCase())) {
        vorhanden.add(t.toLowerCase())
        ablenker.push({ text: t })
      }
    }
    const sortiert = (a: string[]) => [...a].map((x) => x.toLowerCase()).sort().join('|')
    return {
      typ: 'bauen',
      titel: 'Übersetze ins Deutsche',
      richtung: 'de',
      vorgabe: { fremd: s.fremd },
      audio: s.fremd,
      kacheln: mische([...woerter.map((text) => ({ text })), ...ablenker]),
      loesungen: [woerter, ...(s.alt ?? []).map(de).filter((a) => sortiert(a) === sortiert(woerter))],
      anzeige: s.de,
      woerter: [key],
      erklaerung: s.erklaerung,
    }
  },

  luecke(s: SSatz, key: string): Aufgabe | null {
    if (!s.luecke || !s.falsch?.length || !s.fremd.includes(s.luecke)) return null
    return {
      typ: 'auswahl',
      titel: 'Was passt in die Lücke?',
      // kein Vorlesen vor der Antwort – das würde die Lösung verraten
      vorgabe: { fremd: s.fremd.replace(s.luecke, '___'), unter: s.de },
      ...mitOptionen({ text: s.luecke }, s.falsch.map((text) => ({ text }))),
      woerter: [key],
      erklaerung: satzInfo(s),
    }
  },

  diktat(s: SSatz, key: string, k: Kontext): Aufgabe | null {
    if (!k.audio) return null
    return {
      typ: 'eingabe',
      titel: 'Diktat: Schreibe, was du hörst',
      audio: s.fremd,
      nurAudio: true,
      modus: 'fremd',
      antworten: [s.fremd, ...(s.varianten ?? [])],
      platzhalter: 'Auf Englisch',
      woerter: [key],
      erklaerung: satzInfo(s),
    }
  },

  sprechen: (s: SSatz, key: string): Aufgabe => ({ typ: 'sprechen', text: s.fremd, de: s.de, ziel: s.fremd, woerter: [key] }),
}

const AUSWAHL_TITEL: Record<string, string> = {
  kollokation: 'Welches Wort passt?',
  grammatik: 'Welche Form ist richtig?',
  register: 'Welche Formulierung passt?',
  idiom: 'Was ist gemeint?',
  synonym: 'Welches Wort passt am besten?',
}

/** Übungen aus selbst geschriebenen Aufgaben (deren Art wird schon beim Eintrag geprüft). */
const autor = new WeakSet<Aufgabe>()

/** Wandelt eine selbst geschriebene Aufgabe in Übungen um (Lesen/Hören: eine Übung pro Frage). */
function aufgabenAus(a: SAufgabe, key: string, k: Kontext): Aufgabe[] {
  if (k.erlaubt && !k.erlaubt.has(a.typ)) return []
  const liste = aufgabenAusRoh(a, key, k)
  for (const x of liste) autor.add(x)
  return liste
}

function aufgabenAusRoh(a: SAufgabe, key: string, k: Kontext): Aufgabe[] {
  switch (a.typ) {
    case 'kollokation':
    case 'grammatik':
    case 'register':
    case 'idiom':
    case 'synonym': {
      const richtig = { text: a.optionen[a.richtig] }
      return [
        {
          typ: 'auswahl',
          titel: a.frage ?? AUSWAHL_TITEL[a.typ],
          vorgabe: a.satz ? { fremd: a.satz } : undefined,
          audio: a.satz && !a.satz.includes('___') ? a.satz : undefined,
          ...mitOptionen(richtig, a.optionen.filter((_, i) => i !== a.richtig).map((text) => ({ text }))),
          woerter: [key],
          erklaerung: a.erklaerung,
        },
      ]
    }
    case 'umformung':
      return [
        {
          typ: 'eingabe',
          titel: 'Formuliere um – mit dem Schlüsselwort',
          vorgabe: { fremd: a.satz },
          modus: 'fremd',
          schluessel: a.schluessel,
          rahmen: { vor: a.anfang ?? '', nach: a.ende ?? '' },
          antworten: a.loesungen,
          platzhalter: 'Fehlende Wörter (mit dem Schlüsselwort)',
          woerter: [key],
          erklaerung: a.erklaerung,
        },
      ]
    case 'wortbildung':
      return [
        {
          typ: 'eingabe',
          titel: 'Bilde das passende Wort',
          vorgabe: { fremd: a.satz },
          modus: 'fremd',
          schluessel: a.stamm,
          antworten: a.loesungen,
          platzhalter: 'Wort für die Lücke',
          woerter: [key],
          erklaerung: a.erklaerung,
        },
      ]
    case 'fehler': {
      const teile = woerterVon(a.satz)
      const fehlerTeile = woerterVon(a.fehler)
      const start = teile.findIndex((_, i) => fehlerTeile.every((t, j) => ohneRand(teile[i + j] ?? '') === ohneRand(t)))
      if (start < 0) return []
      return [
        {
          typ: 'fehler',
          titel: 'Finde den Fehler und korrigiere ihn',
          teile,
          fehler: [start, start + fehlerTeile.length - 1],
          korrektur: a.korrektur,
          anzeige: `${a.fehler} → ${a.korrektur[0]}`,
          woerter: [key],
          erklaerung: a.erklaerung,
        },
      ]
    }
    case 'lesen':
      return a.fragen.map((q) => ({
        typ: 'auswahl',
        titel: q.frage,
        kontext: { titel: a.titel, text: a.text },
        ...mitOptionen({ text: q.optionen[q.richtig] }, q.optionen.filter((_, i) => i !== q.richtig).map((text) => ({ text }))),
        woerter: [key],
        erklaerung: q.erklaerung,
      }))
    case 'hoerverstehen':
      if (!k.audio) return []
      return a.fragen.map((q) => ({
        typ: 'auswahl',
        titel: q.frage,
        audio: a.text,
        nurAudio: true,
        ...mitOptionen({ text: q.optionen[q.richtig] }, q.optionen.filter((_, i) => i !== q.richtig).map((text) => ({ text }))),
        woerter: [key],
        erklaerung: `${q.erklaerung} – Text: „${a.text}“`,
      }))
  }
}

/** Übungsart eines Ergebnisses (für pfad.uebungen in kurs.json). */
function art(a: Aufgabe): string {
  if (autor.has(a)) return 'autor'
  if (a.typ === 'auswahl') return a.nurAudio ? 'hoeren' : a.vorgabe?.fremd?.includes('___') ? 'luecke' : 'auswahl'
  if (a.typ === 'bauen') return a.nurAudio ? 'hoeren' : 'satzbau'
  if (a.typ === 'eingabe') return a.nurAudio ? 'diktat' : 'eingabe'
  return a.typ
}

export const UEBUNGSARTEN = [
  'vokabel', 'auswahl', 'paare', 'satzbau', 'luecke', 'eingabe', 'hoeren', 'diktat', 'sprechen',
  'kollokation', 'grammatik', 'register', 'idiom', 'synonym', 'umformung', 'wortbildung', 'fehler', 'lesen', 'hoerverstehen',
]

function wortAufgabe(w: W, k: Kontext): Aufgabe {
  const moeglich: (() => Aufgabe | null)[] = [() => f.bedeutung(w, k), () => f.wahl(w, k), () => f.hoerWahl(w, k)]
  if (k.stufe >= 3) moeglich.push(() => f.eingabeFremd(w), () => f.eingabeDe(w))
  if (k.stufe >= 5) moeglich.push(() => f.eingabeFremd(w))
  for (const v of mische(moeglich)) {
    const a = v()
    if (a && (!k.erlaubt || k.erlaubt.has(art(a)))) return a
  }
  return f.bedeutung(w, k)
}

function satzAufgabe(s: SSatz, key: string, k: Kontext): Aufgabe | null {
  const moeglich: (() => Aufgabe | null)[] = [() => f.satzbau(s, key, k), () => f.satzDe(s, key, k), () => f.luecke(s, key), () => f.luecke(s, key)]
  if (k.stufe >= 3) moeglich.push(() => f.satzbau(s, key, k, true))
  if (k.stufe >= 5) moeglich.push(() => f.diktat(s, key, k))
  for (const v of mische(moeglich)) {
    const a = v()
    if (a && (!k.erlaubt || k.erlaubt.has(art(a)))) return a
  }
  return null
}

/** Eine Übung zu einem beliebigen Eintrag. */
function eintragAufgabe(x: Eintrag, k: Kontext): Aufgabe | null {
  if (x.art === 'wort') return wortAufgabe({ ...x.w, key: x.key }, k)
  if (x.art === 'satz') return satzAufgabe(x.s, x.key, k)
  return eins(aufgabenAus(x.a, x.key, k)) ?? null
}

/**
 * Wie dringend sollte ein Eintrag geübt werden? Fehler zählen stark, lange nicht Geübtes etwas.
 * Nie Gesehenes aus übersprungenen Einheiten bleibt niedrig – es kommt erst, wenn man dort Fehler macht.
 */
function schwaeche(key: string, stand: PfadStand, uebersprungen: boolean) {
  const s = stand.woerter[key]
  if (!s) return uebersprungen ? 0.4 : 1.2
  const tage = (Date.now() - new Date(s.z).getTime()) / 864e5
  return (s.f * 2 + 1) / (s.r + 1) + Math.min(tage / 7, 2)
}

// ---------------- Runden ----------------

export type SitzungS = { aufgaben: Aufgabe[]; stufe: number; knoten: Knoten | null; einheit: PfadEinheit<SprachEinheit>; maxFehler?: number }

export type OptionenS = { audio: boolean; niveaus: NiveauInfo[]; uebungen?: string[] }

const niveauIndex = (niveaus: NiveauInfo[], id?: string) => Math.max(0, niveaus.findIndex((n) => n.id === id))

export function baueSitzungS(knotenId: string, pfad: PfadEinheit<SprachEinheit>[], einheiten: SprachEinheit[], stand: PfadStand, opt: OptionenS): SitzungS | null {
  const sprung = knotenId.startsWith('sprung.')
  const einheitId = sprung ? knotenId.slice(7) : knotenId.split('.')[0]
  const eIndex = pfad.findIndex((e) => e.id === einheitId)
  if (eIndex < 0) return null
  const einheit = pfad[eIndex]
  const knoten = sprung ? null : einheit.knoten.find((k) => k.id === knotenId) ?? null
  if (!sprung && !knoten) return null

  const alle = einheiten.flatMap((e) => eintraege(e, opt.niveaus))
  const uebersprungen = new Set(einheiten.filter((e) => stand.erledigt[`${e.id}.test1`]?.uebersprungen).map((e) => e.id))
  const bekannteEinheiten = einheit.endlos ? einheiten : einheiten.slice(0, Math.min(eIndex + 1, einheiten.length))
  const bekannt = alle.filter((x) => bekannteEinheiten.includes(x.e))
  const wortPool = (xs: Eintrag[]) => xs.flatMap((x) => (x.art === 'wort' ? [{ ...x.w, key: x.key }] : []))
  const erlaubt = opt.uebungen?.length ? new Set(opt.uebungen) : null

  const k: Kontext = {
    stufe: einheit.stufe,
    audio: opt.audio,
    woerter: wortPool(bekannt).length >= 4 ? wortPool(bekannt) : wortPool(alle),
    saetze: bekannt.flatMap((x) => (x.art === 'satz' ? [x.s] : [])),
    erlaubt,
  }
  const add = (liste: Aufgabe[], a: Aufgabe | null | undefined) => {
    if (a && (!erlaubt || erlaubt.has(art(a)) || art(a) === 'autor' || a.typ === 'vokabel')) liste.push(a)
  }
  const nachSchwaeche = (xs: Eintrag[], n: number, bonus?: (x: Eintrag) => number) =>
    [...xs]
      .map((x) => [x, schwaeche(x.key, stand, uebersprungen.has(x.e.id)) + (bonus?.(x) ?? 0) + Math.random() * 0.6] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([x]) => x)

  // ----- Sprung zu einem Niveau: kurzer Test über das Niveau darunter -----
  if (sprung) {
    const ziel = niveauIndex(opt.niveaus, einheit.niveau)
    const unten = alle.filter((x) => x.niveau === ziel - 1)
    const frueher = alle.filter((x) => x.niveau < ziel - 1)
    const kT = { ...k, stufe: Math.max(k.stufe - 1, einheiten.find((e) => niveauIndex(opt.niveaus, e.niveau) === ziel - 1)?.stufe ?? 1) }
    const aufgaben: Aufgabe[] = []
    for (const x of mische([...zufall(unten, 14), ...zufall(frueher.length ? frueher : unten, 6)])) {
      if (aufgaben.length >= 12) break
      if (x.art === 'aufgabe' && istVerstehen(x.a)) continue
      add(aufgaben, eintragAufgabe(x, kT))
    }
    return { aufgaben, stufe: kT.stufe, knoten: null, einheit, maxFehler: 3 }
  }

  const art_ = knoten!.art
  const eigene = einheit.endlos ? [] : eintraege(einheit, opt.niveaus)
  const eigeneWoerter = eigene.filter((x) => x.art === 'wort')
  const eigeneSaetze = eigene.filter((x) => x.art === 'satz')
  const eigeneAufgaben = eigene.filter((x): x is Eintrag & { art: 'aufgabe' } => x.art === 'aufgabe')
  const uebungAufgaben = eigeneAufgaben.filter((x) => !istVerstehen(x.a))
  const frueher = bekannt.filter((x) => x.e.id !== einheit.id)
  // Meisterrunden: Fehler zuerst, dann Inhalte ab dem eigenen Niveau.
  const start = niveauIndex(opt.niveaus, stand.einstufung?.niveau)
  const niveauBonus = (x: Eintrag) => (x.niveau >= start - 1 ? 0.8 : 0)
  const aufgaben: Aufgabe[] = []

  if (art_ === 'lernen') {
    const neu = wortPool(eigeneWoerter).filter((w) => knoten!.woerter?.includes(w.id))
    const wiederholung = !!stand.erledigt[knotenId]
    const rest: Aufgabe[] = []
    for (const w of neu) {
      add(aufgaben, wiederholung ? wortAufgabe(w, k) : f.vokabel(w))
      add(aufgaben, f.bedeutung(w, k))
      add(rest, f.wahl(w, k))
      add(rest, k.stufe >= 3 && Math.random() < 0.6 ? f.eingabeFremd(w) : f.hoerWahl(w, k) ?? f.wahl(w, k))
    }
    add(rest, f.paare(mische([...neu, ...zufall(wortPool(frueher), 5 - neu.length)])))
    const passend = eigeneSaetze.filter((x) => x.art === 'satz' && neu.some((w) => x.s.fremd.toLowerCase().includes(w.fremd.toLowerCase())))
    for (const x of zufall(passend, 2)) if (x.art === 'satz') add(rest, satzAufgabe(x.s, x.key, k))
    for (const x of nachSchwaeche(frueher, k.stufe >= 3 ? 2 : 1)) add(rest, eintragAufgabe(x, k))
    aufgaben.push(...mische(rest))
  } else if (art_ === 'saetze') {
    const quelle = einheit.endlos ? nachSchwaeche(bekannt.filter((x) => x.art === 'satz'), 10, niveauBonus) : eigeneSaetze
    for (const x of zufall(quelle, 9)) if (x.art === 'satz') add(aufgaben, satzAufgabe(x.s, x.key, k))
    add(aufgaben, f.paare(zufall(einheit.endlos ? k.woerter : wortPool(eigeneWoerter), 5)))
    for (const x of zufall(frueher.filter((x) => x.art === 'satz'), 2)) if (x.art === 'satz') add(aufgaben, satzAufgabe(x.s, x.key, k))
  } else if (art_ === 'training') {
    let quelle: Eintrag[]
    if (einheit.endlos) quelle = nachSchwaeche(bekannt.filter((x) => x.art === 'aufgabe' && !istVerstehen(x.a)), 10, niveauBonus)
    else {
      // Training 1 = jede zweite Aufgabe ab der ersten, Training 2 = der Rest (gibt es nur bei ≥ 6 Aufgaben)
      const zwei = einheit.knoten.some((x) => x.id === `${einheit.id}.training2`)
      const teil = !zwei ? uebungAufgaben : uebungAufgaben.filter((_, i) => i % 2 === (knotenId.endsWith('2') ? 1 : 0))
      const gleiches = frueher.filter((x) => x.art === 'aufgabe' && !istVerstehen(x.a) && x.e.niveau === einheit.niveau)
      quelle = [...teil, ...zufall(gleiches, knotenId.endsWith('2') ? 2 : 0)]
    }
    for (const x of quelle) add(aufgaben, eintragAufgabe(x, k))
    for (const x of zufall(eigeneSaetze.length ? eigeneSaetze : bekannt.filter((x) => x.art === 'satz'), 3))
      if (x.art === 'satz') add(aufgaben, f.luecke(x.s, x.key) ?? satzAufgabe(x.s, x.key, k))
  } else if (art_ === 'hoeren') {
    const verstehen = einheit.endlos
      ? zufall(bekannt.filter((x): x is Eintrag & { art: 'aufgabe' } => x.art === 'aufgabe' && istVerstehen(x.a) && x.niveau >= start - 1), 2)
      : eigeneAufgaben.filter((x) => istVerstehen(x.a))
    for (const x of verstehen) for (const a of aufgabenAus(x.a, x.key, k)) add(aufgaben, a)
    const saetze = zufall(einheit.endlos ? nachSchwaeche(bekannt.filter((x) => x.art === 'satz'), 8, niveauBonus) : eigeneSaetze, 5)
    const ws = zufall(einheit.endlos ? wortPool(nachSchwaeche(bekannt.filter((x) => x.art === 'wort'), 6)) : wortPool(eigeneWoerter), 2)
    for (const w of ws) add(aufgaben, f.hoerWahl(w, k) ?? f.bedeutung(w, k))
    saetze.forEach((x, i) => {
      if (x.art !== 'satz') return
      if (i === 0) add(aufgaben, f.diktat(x.s, x.key, k) ?? f.satzDe(x.s, x.key, k))
      else if (i === 1) add(aufgaben, f.satzbau(x.s, x.key, k, true) ?? f.satzDe(x.s, x.key, k))
      else if (i <= 3) add(aufgaben, f.sprechen(x.s, x.key))
      else add(aufgaben, f.diktat(x.s, x.key, k) ?? f.luecke(x.s, x.key))
    })
  } else if (art_ === 'praxis') {
    for (const x of nachSchwaeche(bekannt, 12, einheit.endlos ? niveauBonus : undefined)) {
      if (x.art === 'aufgabe' && istVerstehen(x.a)) continue
      add(aufgaben, eintragAufgabe(x, k))
    }
    add(aufgaben, f.paare(wortPool(nachSchwaeche(bekannt.filter((x) => x.art === 'wort'), 5))))
  } else if (art_ === 'test') {
    const kT = { ...k, stufe: k.stufe + 1 }
    const quelle = einheit.endlos
      ? nachSchwaeche(bekannt, 16, niveauBonus)
      : [...zufall(eigeneWoerter, 4), ...zufall(eigeneSaetze, 4), ...zufall(uebungAufgaben, 6), ...nachSchwaeche(frueher, 2)]
    for (const x of quelle) {
      if (x.art === 'aufgabe' && istVerstehen(x.a)) continue
      add(aufgaben, eintragAufgabe(x, kT))
    }
    const s = eins(eigeneSaetze)
    if (s?.art === 'satz') add(aufgaben, f.sprechen(s.s, s.key))
  }

  const ohneNeu = aufgaben.filter((a) => a.typ !== 'vokabel')
  const maxLaenge = art_ === 'test' ? 15 : 14
  const begrenzt = art_ === 'lernen' ? aufgaben.slice(0, maxLaenge + aufgaben.length - ohneNeu.length) : art_ === 'hoeren' ? aufgaben.slice(0, maxLaenge) : mische(aufgaben).slice(0, maxLaenge)
  if (art_ !== 'lernen') begrenzt.sort((a, b) => (a.typ === 'sprechen' ? 1 : 0) - (b.typ === 'sprechen' ? 1 : 0))
  return { aufgaben: begrenzt, stufe: art_ === 'test' ? einheit.stufe + 1 : einheit.stufe, knoten, einheit }
}

// ---------------- Einstufungstest ----------------

export const EINSTUFUNG_AUFGABEN = 24

/** Liefert für den adaptiven Einstufungstest eine noch nicht benutzte Aufgabe des Niveaus (Index) – oder eines Nachbarn. */
export function einstufungsAufgabe(niveau: number, benutzt: Set<string>, einheiten: SprachEinheit[], opt: OptionenS): { aufgabe: Aufgabe; key: string; niveau: number } | null {
  const alle = einheiten.flatMap((e) => eintraege(e, opt.niveaus)).filter((x) => !(x.art === 'aufgabe' && istVerstehen(x.a)))
  const max = opt.niveaus.length - 1
  for (const d of [0, -1, 1, -2, 2, -3, 3]) {
    const n = Math.min(max, Math.max(0, niveau + d))
    const kandidaten = alle.filter((x) => x.niveau === n && !benutzt.has(x.key))
    // Zuerst Grammatik-/Wortschatzaufgaben und Lücken, dann Wörter
    const bevorzugt = kandidaten.filter((x) => x.art === 'aufgabe' || (x.art === 'satz' && x.s.luecke))
    const x = eins(bevorzugt.length && Math.random() < 0.75 ? bevorzugt : kandidaten)
    if (!x) continue
    const stufe = einheiten.find((e) => e.id === x.e.id)?.stufe ?? 3
    const k: Kontext = {
      stufe,
      audio: false,
      woerter: alle.flatMap((y) => (y.art === 'wort' && Math.abs(y.niveau - n) <= 1 ? [{ ...y.w, key: y.key }] : [])),
      saetze: alle.flatMap((y) => (y.art === 'satz' && y.niveau === n ? [y.s] : [])),
      erlaubt: null,
    }
    const a = x.art === 'wort' ? (Math.random() < 0.5 ? f.bedeutung({ ...x.w, key: x.key }, k) : f.wahl({ ...x.w, key: x.key }, k)) : x.art === 'satz' ? f.luecke(x.s, x.key) ?? f.satzbau(x.s, x.key, k) : eintragAufgabe(x, k)
    benutzt.add(x.key)
    if (a) return { aufgabe: a, key: x.key, niveau: n }
  }
  return null
}

/**
 * Auswertung: Der Test pendelt sich dort ein, wo man etwa die Hälfte richtig hat. Vorgeschlagen wird das Niveau,
 * auf dem man zuletzt im Mittel stand (Mittelwert der letzten Schritte, robuster als der Endwert). Wer auf diesem
 * Niveau fast alles richtig hatte (≥ 90 %, mind. 5 Aufgaben), startet eins höher.
 */
export function einstufungsErgebnis(antworten: { niveau: number; ok: boolean }[], verlauf: number[], anzahl: number) {
  const proNiveau = Array.from({ length: anzahl }, (_, n) => {
    const xs = antworten.filter((a) => a.niveau === n)
    return { gesamt: xs.length, richtig: xs.filter((a) => a.ok).length }
  })
  const letzte = verlauf.slice(-10)
  const mittel = letzte.length ? letzte.reduce((a, b) => a + b, 0) / letzte.length : 0
  let vorschlag = Math.max(0, Math.min(anzahl - 1, Math.floor(mittel)))
  const p = proNiveau[vorschlag]
  if (p.gesamt >= 5 && p.richtig / p.gesamt >= 0.9 && vorschlag < anzahl - 1) vorschlag++
  return { vorschlag, proNiveau }
}
