// Baut aus den Einheiten (JSON) den Lernpfad und erzeugt für jeden Knoten eine abwechslungsreiche Übungsrunde.
// Neue Übungstypen: Typ in typen.ts ergänzen, hier eine Fabrikfunktion schreiben, in components/pfad/Aufgabe.tsx darstellen.
import type { Aufgabe, Einheit, EinheitBasis, Knoten, Option, PfadEinheit, Satz, Wort, Zeichen, Zh } from './typen'
import { TON_NAMEN, ohneTon, setzeTon, tonVarianten, tonVon } from './pinyin'
import type { PfadStand } from './fortschritt'

export const FARBEN = ['#E63946', '#2A9D8F', '#F4A261', '#457B9D', '#9B5DE5', '#E76F51', '#06A77D', '#D4A017', '#3A86FF', '#FF006E', '#8338EC', '#0096C7']

export const mische = <T,>(a: T[]): T[] => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export const zufall = <T,>(a: T[], n: number) => mische(a).slice(0, n)
export const eins = <T,>(a: T[]): T | undefined => a[Math.floor(Math.random() * a.length)]

export const teile = (s: string) => s.trim().split(/\s+/)
export const satzzeichen = (de: string) => (/\?\s*$/.test(de) ? '？' : /!\s*$/.test(de) ? '！' : '。')
export const satzZh = (s: Satz): Zh => ({ teile: teile(s.zh), py: teile(s.py) })
export const satzText = (s: Satz) => teile(s.zh).join('') + satzzeichen(s.de)
const deWoerter = (de: string) => de.replace(/[.,!?;:„“"()–]/g, ' ').trim().split(/\s+/).filter(Boolean)

/** Schlüssel eines Wortes für Stärke-Statistik und Karteikarten. */
export const wortKey = (einheit: string, wort: string) => `${einheit}/${wort}`

// ---------------- Pfad aufbauen ----------------

export function stueckeln<T>(a: T[], groesse: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < a.length; i += groesse) out.push(a.slice(i, i + groesse))
  if (out.length > 1 && out[out.length - 1].length < 2) out[out.length - 2].push(...out.pop()!)
  return out
}

export function baueEinheit(e: Einheit, index: number): PfadEinheit {
  const k = (art: Knoten['art'], nr: number, titel: string, woerter?: string[]): Knoten => ({
    id: `${e.id}.${art}${nr}`,
    art,
    titel,
    einheit: e.id,
    woerter,
  })
  const gruppen = stueckeln(e.woerter, 4)
  const lernen = gruppen.map((g, i) => k('lernen', i + 1, g.map((w) => w.zh).join(' · '), g.map((w) => w.id)))
  const mitte = Math.max(1, Math.ceil(lernen.length / 2))
  const knoten: Knoten[] = [
    ...lernen.slice(0, mitte),
    k('saetze', 1, 'Sätze bauen'),
    k('truhe', 1, 'Schatztruhe'),
    ...lernen.slice(mitte),
  ]
  if (e.zeichen?.length || e.verwechslungen?.length) knoten.push(k('zeichen', 1, 'Schriftzeichen'))
  knoten.push(k('hoeren', 1, 'Hören & Sprechen'), k('saetze', 2, 'Grammatik & Lücken'), k('praxis', 1, 'Schwache Wörter üben'), k('test', 1, 'Meilenstein'))
  return { ...e, index, farbe: FARBEN[index % FARBEN.length], knoten }
}

/** Endlose Meisterrunde n (ab 1): mischt alles Gelernte, ohne Hilfen, mit steigender Schwierigkeit. */
export function baueEndlos(n: number, index: number, alle: Einheit[]): PfadEinheit {
  const id = `endlos-${n}`
  const k = (art: Knoten['art'], nr: number, titel: string): Knoten => ({ id: `${id}.${art}${nr}`, art, titel, einheit: id })
  return {
    id,
    titel: `Meisterrunde ${n}`,
    beschreibung: 'Alles bisher Gelernte – gemischt, schneller, ohne Hilfen. Danach wartet die nächste Runde.',
    emoji: n % 3 === 1 ? '🐉' : n % 3 === 2 ? '🏯' : '🧧',
    stufe: Math.min(9, 6 + n),
    woerter: [],
    saetze: [],
    index,
    farbe: FARBEN[index % FARBEN.length],
    endlos: true,
    knoten: [
      k('praxis', 1, 'Gemischte Wiederholung'),
      k('saetze', 1, 'Lange Sätze'),
      k('hoeren', 1, 'Hören & Sprechen'),
      k('truhe', 1, 'Schatztruhe'),
      k('praxis', 2, 'Schwache Wörter'),
      k('saetze', 2, 'Übersetzen'),
      k('test', 1, `Meilenstein ${alle.length + n}`),
    ],
  }
}

export function bauePfad(einheiten: Einheit[], endlosAnzahl: number): PfadEinheit[] {
  const pfad = einheiten.map((e, i) => baueEinheit(e, i))
  for (let n = 1; n <= Math.max(1, endlosAnzahl); n++) pfad.push(baueEndlos(n, pfad.length, einheiten))
  return pfad
}

export const alleKnoten = <E extends EinheitBasis>(pfad: PfadEinheit<E>[]) => pfad.flatMap((e) => e.knoten)

/** Index des ersten nicht erledigten Knotens (= aktueller Fokus). */
export function aktuellerIndex<E extends EinheitBasis>(pfad: PfadEinheit<E>[], erledigt: PfadStand['erledigt']) {
  const ks = alleKnoten(pfad)
  const i = ks.findIndex((k) => !erledigt[k.id])
  return i < 0 ? ks.length - 1 : i
}

// ---------------- Übungen ----------------

type W = Wort & { key: string }
type S = Satz & { einheit: string }

type Kontext = {
  stufe: number
  audio: boolean
  /** bekannte Wörter (für Ablenker) */
  pool: W[]
  saetzePool: S[]
  zeichenPool: Zeichen[]
}

const anzahlOptionen = (stufe: number) => (stufe <= 1 ? 3 : 4)
const zhVon = (w: Wort): Zh => ({ teile: [w.zh], py: [w.py] })

function andere(w: W, pool: W[], n: number, feld: 'de' | 'zh') {
  const gesehen = new Set([w[feld]])
  const out: W[] = []
  for (const x of mische(pool)) {
    if (out.length >= n) break
    if (gesehen.has(x[feld])) continue
    gesehen.add(x[feld])
    out.push(x)
  }
  return out
}

function mitOptionen(richtig: Option, falsche: Option[]) {
  const optionen = mische([richtig, ...falsche])
  return { optionen, richtig: optionen.indexOf(richtig) }
}

const f = {
  neu: (w: W): Aufgabe => ({ typ: 'neu', wort: w, woerter: [w.key] }),

  bedeutung(w: W, k: Kontext): Aufgabe {
    const falsch = andere(w, k.pool, anzahlOptionen(k.stufe) - 1, 'de').map((x) => ({ text: x.de }))
    return { typ: 'auswahl', titel: 'Was bedeutet das?', vorgabe: { zh: zhVon(w) }, audio: w.zh, ...mitOptionen({ text: w.de }, falsch), woerter: [w.key], erklaerung: w.hinweis }
  },

  zeichenWahl(w: W, k: Kontext): Aufgabe {
    const falsch = andere(w, k.pool, anzahlOptionen(k.stufe) - 1, 'zh').map((x) => ({ text: x.zh, zh: true, py: x.py }))
    return { typ: 'auswahl', titel: `Wähle „${w.de}“`, vorgabe: { text: w.de }, ...mitOptionen({ text: w.zh, zh: true, py: w.py }, falsch), woerter: [w.key] }
  },

  hoerWahl(w: W, k: Kontext): Aufgabe | null {
    if (!k.audio) return null
    const falsch = andere(w, k.pool, anzahlOptionen(k.stufe) - 1, 'zh').map((x) => ({ text: x.zh, zh: true, py: x.py }))
    return { typ: 'auswahl', titel: 'Was hörst du?', audio: w.zh, nurAudio: true, ...mitOptionen({ text: w.zh, zh: true, py: w.py }, falsch), woerter: [w.key], erklaerung: `${w.zh} (${w.py}) = ${w.de}` }
  },

  pinyinWahl(w: W, k: Kontext): Aufgabe | null {
    const varianten = tonVarianten(w.py, anzahlOptionen(k.stufe) - 1)
    if (varianten.length < 2) return null
    return {
      typ: 'auswahl',
      titel: 'Welches Pinyin ist richtig?',
      vorgabe: { zh: { teile: [w.zh] } },
      audio: w.zh,
      ...mitOptionen({ text: w.py }, varianten.map((text) => ({ text }))),
      woerter: [w.key],
      erklaerung: `${w.zh} = ${w.py} („${w.de}“). Achte auf die Tonzeichen: ā (1) á (2) ǎ (3) à (4).`,
    }
  },

  tonWahl(w: W, k: Kontext): Aufgabe | null {
    if ([...w.zh].length !== 1 || /\s/.test(w.py)) return null
    const ton = tonVon(w.py)
    if (ton > 4) return null
    const basis = ohneTon(w.py)
    const optionen = [1, 2, 3, 4].map((t) => ({ text: setzeTon(basis, t) }))
    return {
      typ: 'auswahl',
      titel: k.audio ? `Welchen Ton hat ${w.zh}? Hör genau hin.` : `Welchen Ton hat ${w.zh}?`,
      vorgabe: { zh: { teile: [w.zh] } },
      audio: w.zh,
      optionen,
      richtig: ton - 1,
      woerter: [w.key],
      erklaerung: `${w.zh} ${w.py}: ${TON_NAMEN[ton]}.`,
    }
  },

  paare(ws: W[]): Aufgabe | null {
    const eindeutig = ws.filter((w, i) => ws.findIndex((x) => x.zh === w.zh || x.de === w.de) === i).slice(0, 5)
    if (eindeutig.length < 3) return null
    return {
      typ: 'paare',
      titel: 'Finde die Paare',
      paare: eindeutig.map((w) => ({ links: { text: w.zh, zh: true, py: w.py }, rechts: { text: w.de } })),
      woerter: eindeutig.map((w) => w.key),
    }
  },

  pinyinEingabe: (w: W): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Schreibe das Pinyin',
    vorgabe: { zh: { teile: [w.zh] } },
    audio: w.zh,
    modus: 'pinyin',
    antworten: [w.py],
    platzhalter: 'z. B. ni3 hao3 oder nǐ hǎo',
    woerter: [w.key],
    erklaerung: `${w.zh} = ${w.py} („${w.de}“)`,
  }),

  deEingabe: (w: W): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Übersetze ins Deutsche',
    vorgabe: { zh: zhVon(w) },
    audio: w.zh,
    modus: 'de',
    antworten: [w.de, ...(w.alt ?? [])],
    platzhalter: 'Auf Deutsch',
    woerter: [w.key],
  }),

  zhEingabe: (w: W): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Schreibe auf Chinesisch',
    vorgabe: { text: w.de },
    modus: 'zh',
    antworten: [w.zh],
    pinyin: w.py,
    platzhalter: 'Zeichen oder Pinyin',
    woerter: [w.key],
    erklaerung: `${w.de} = ${w.zh} (${w.py})`,
  }),

  satzZh(s: S, k: Kontext, ohneAblenker = false, nurAudio = false): Aufgabe | null {
    const zh = teile(s.zh)
    const py = teile(s.py)
    if (zh.length < 2) return null
    const ablenkerZahl = ohneAblenker ? 0 : Math.min(4, 1 + Math.floor(k.stufe / 2))
    const vorhanden = new Set(zh)
    const ablenker: Option[] = []
    for (const x of mische(k.saetzePool)) {
      if (ablenker.length >= ablenkerZahl) break
      const xs = teile(x.zh), xp = teile(x.py)
      const i = Math.floor(Math.random() * xs.length)
      if (!vorhanden.has(xs[i])) {
        vorhanden.add(xs[i])
        ablenker.push({ text: xs[i], zh: true, py: xp[i] })
      }
    }
    if (nurAudio && !k.audio) return null
    return {
      typ: 'bauen',
      titel: nurAudio ? 'Schreibe, was du hörst' : ohneAblenker ? 'Bring die Wörter in die richtige Reihenfolge' : 'Übersetze ins Chinesische',
      richtung: 'zh',
      vorgabe: nurAudio ? undefined : { text: s.de },
      audio: nurAudio ? satzText(s) : undefined,
      nurAudio,
      kacheln: mische([...zh.map((t, i) => ({ text: t, zh: true, py: py[i] })), ...ablenker]),
      loesungen: [zh],
      anzeige: `${satzText(s)} – ${s.py}`,
      woerter: [],
      erklaerung: s.erklaerung,
    }
  },

  satzDe(s: S, k: Kontext): Aufgabe | null {
    const woerter = deWoerter(s.de)
    if (woerter.length < 2) return null
    const vorhanden = new Set(woerter.map((x) => x.toLowerCase()))
    const ablenker: Option[] = []
    for (const x of mische(k.saetzePool)) {
      if (ablenker.length >= Math.min(4, 2 + Math.floor(k.stufe / 3))) break
      const kandidat = eins(deWoerter(x.de))
      if (kandidat && !vorhanden.has(kandidat.toLowerCase())) {
        vorhanden.add(kandidat.toLowerCase())
        ablenker.push({ text: kandidat })
      }
    }
    const sortiert = (a: string[]) => [...a].map((x) => x.toLowerCase()).sort().join('|')
    const loesungen = [woerter, ...(s.alt ?? []).map(deWoerter).filter((a) => sortiert(a) === sortiert(woerter))]
    return {
      typ: 'bauen',
      titel: 'Übersetze ins Deutsche',
      richtung: 'de',
      vorgabe: { zh: satzZh(s) },
      audio: satzText(s),
      kacheln: mische([...woerter.map((text) => ({ text })), ...ablenker]),
      loesungen,
      anzeige: s.de,
      woerter: [],
      erklaerung: s.erklaerung,
    }
  },

  luecke(s: S): Aufgabe | null {
    if (s.luecke === undefined || !s.falsch?.length) return null
    const zh = teile(s.zh)
    const py = teile(s.py)
    const richtig = zh[s.luecke]
    if (!richtig) return null
    return {
      typ: 'auswahl',
      titel: 'Was passt in die Lücke?',
      luecke: { teile: zh.map((t, i) => (i === s.luecke ? null : t)), py: py.map((t, i) => (i === s.luecke ? null : t)), de: s.de },
      audio: satzText(s),
      ...mitOptionen({ text: richtig, zh: true, py: py[s.luecke] }, s.falsch.map((text) => ({ text, zh: true }))),
      woerter: [],
      erklaerung: s.erklaerung ?? `${satzText(s)} – ${s.de}`,
    }
  },

  diktat(s: S, k: Kontext): Aufgabe | null {
    if (!k.audio) return null
    return {
      typ: 'eingabe',
      titel: 'Schreibe, was du hörst',
      audio: satzText(s),
      nurAudio: true,
      modus: 'zh',
      antworten: [teile(s.zh).join('')],
      pinyin: s.py,
      platzhalter: 'Zeichen oder Pinyin',
      woerter: [],
      erklaerung: `${satzText(s)} – ${s.py} – ${s.de}`,
    }
  },

  satzUebersetzen: (s: S): Aufgabe => ({
    typ: 'eingabe',
    titel: 'Übersetze ins Chinesische',
    vorgabe: { text: s.de },
    modus: 'zh',
    antworten: [teile(s.zh).join('')],
    pinyin: s.py,
    platzhalter: 'Zeichen oder Pinyin',
    woerter: [],
    erklaerung: `${satzText(s)} – ${s.py}${s.erklaerung ? `. ${s.erklaerung}` : ''}`,
  }),

  sprechen: (s: S): Aufgabe => ({ typ: 'sprechen', zh: satzZh(s), de: s.de, ziel: teile(s.zh).join(''), woerter: [] }),

  radikal(z: Zeichen, k: Kontext): Aufgabe | null {
    const text = (x: Zeichen) => x.teile.map((t) => `${t.zh} ${t.de}`).join(' + ')
    const falsch = zufall(k.zeichenPool.filter((x) => x.zh !== z.zh && text(x) !== text(z)), 2).map((x) => ({ text: text(x) }))
    if (falsch.length < 2) return null
    return {
      typ: 'auswahl',
      titel: `Aus welchen Teilen besteht ${z.zh}?`,
      vorgabe: { zh: { teile: [z.zh], py: [z.py] } },
      ...mitOptionen({ text: text(z) }, falsch),
      woerter: [],
      erklaerung: `${z.zh} (${z.py}, „${z.de}“) = ${text(z)}.${z.merk ? ` ${z.merk}` : ''}`,
    }
  },

  radikalTeil(z: Zeichen, k: Kontext): Aufgabe | null {
    const teil = eins(z.teile)
    if (!teil) return null
    const andereTeile = [...new Set(k.zeichenPool.flatMap((x) => x.teile.map((t) => t.zh)))].filter((t) => !z.teile.some((x) => x.zh === t))
    const falsch = zufall(andereTeile, 3).map((text) => ({ text, zh: true }))
    if (falsch.length < 2) return null
    return {
      typ: 'auswahl',
      titel: `Welcher Bestandteil von ${z.zh} bedeutet „${teil.de}“?`,
      vorgabe: { zh: { teile: [z.zh], py: [z.py] } },
      ...mitOptionen({ text: teil.zh, zh: true }, falsch),
      woerter: [],
      erklaerung: `${z.zh} = ${z.teile.map((t) => `${t.zh} (${t.de})`).join(' + ')}.${z.merk ? ` ${z.merk}` : ''}`,
    }
  },

  verwechslung(v: NonNullable<Einheit['verwechslungen']>[number]): Aufgabe {
    const [ziel, anderes] = Math.random() < 0.5 ? [v.a, v.b] : [v.b, v.a]
    return {
      typ: 'auswahl',
      titel: `Welches bedeutet „${ziel.de}“?`,
      vorgabe: { text: ziel.de },
      ...mitOptionen({ text: ziel.zh, zh: true, py: ziel.py }, [{ text: anderes.zh, zh: true, py: anderes.py }]),
      woerter: [],
      erklaerung: `${v.a.zh} (${v.a.py}) = ${v.a.de}, ${v.b.zh} (${v.b.py}) = ${v.b.de}.${v.merk ? ` ${v.merk}` : ''}`,
    }
  },

  zeichnen: (z: Zeichen | W): Aufgabe => ({ typ: 'zeichnen', zeichen: z, woerter: 'key' in z ? [z.key as string] : [] }),
}

/** Eine Aufgabe zu einem Wort, passend zur Schwierigkeit. */
function wortAufgabe(w: W, k: Kontext): Aufgabe {
  const moeglich: (() => Aufgabe | null)[] = [
    () => f.bedeutung(w, k),
    () => f.zeichenWahl(w, k),
    () => f.pinyinWahl(w, k),
    () => f.hoerWahl(w, k),
  ]
  if (k.stufe >= 2) moeglich.push(() => f.pinyinEingabe(w))
  if (k.stufe >= 3) moeglich.push(() => f.deEingabe(w), () => f.zeichenWahl(w, k))
  if (k.stufe >= 4) moeglich.push(() => f.zhEingabe(w), () => f.zhEingabe(w))
  for (const versuch of mische(moeglich)) {
    const a = versuch()
    if (a) return a
  }
  return f.bedeutung(w, k)
}

function satzAufgabe(s: S, k: Kontext): Aufgabe {
  const moeglich: (() => Aufgabe | null)[] = [() => f.satzZh(s, k), () => f.satzDe(s, k), () => f.luecke(s), () => f.luecke(s)]
  if (k.stufe >= 3) moeglich.push(() => f.satzZh(s, k, false, true))
  if (k.stufe >= 5) moeglich.push(() => f.satzUebersetzen(s), () => f.diktat(s, k))
  for (const versuch of mische(moeglich)) {
    const a = versuch()
    if (a) return a
  }
  return f.satzUebersetzen(s)
}

/** Wie schwach ist ein Wort? Höher = öfter falsch / lange nicht geübt. */
function schwaeche(key: string, stand: PfadStand) {
  const s = stand.woerter[key]
  if (!s) return 2
  const tage = (Date.now() - new Date(s.z).getTime()) / 864e5
  return (s.f * 2 + 1) / (s.r + 1) + Math.min(tage / 7, 2)
}

export type SitzungsOptionen = { audio: boolean }

/** Erzeugt die Aufgaben für einen Knoten. sprungZiel: Index der Einheit, zu der gesprungen werden soll. */
export function baueSitzung(
  knotenId: string,
  pfad: PfadEinheit[],
  einheiten: Einheit[],
  stand: PfadStand,
  opt: SitzungsOptionen,
): { aufgaben: Aufgabe[]; stufe: number; knoten: Knoten | null; einheit: PfadEinheit } | null {
  const sprung = knotenId.startsWith('sprung.')
  const einheitId = sprung ? knotenId.slice(7) : knotenId.split('.')[0]
  const eIndex = pfad.findIndex((e) => e.id === einheitId)
  if (eIndex < 0) return null
  const einheit = pfad[eIndex]
  const knoten = sprung ? null : einheit.knoten.find((k) => k.id === knotenId) ?? null
  if (!sprung && !knoten) return null

  // Welche Einheiten zählen als bekannt?
  const bisIndex = sprung ? eIndex - 1 : eIndex
  const quellen = einheiten.slice(0, Math.min(bisIndex + 1, einheiten.length))
  const mk = (e: Einheit) => e.woerter.map((w) => ({ ...w, key: wortKey(e.id, w.id) }))
  let eigene: W[] = []
  if (!einheit.endlos && !sprung) {
    // In der aktuellen Einheit nur Wörter bis einschließlich dieses Knotens.
    const pos = einheit.knoten.findIndex((k) => k.id === knotenId)
    const ids = new Set(einheit.knoten.slice(0, pos + 1).flatMap((k) => k.woerter ?? []))
    eigene = mk(einheit).filter((w) => ids.has(w.id))
    if (knoten && ['test', 'praxis', 'hoeren', 'zeichen'].includes(knoten.art) || knoten?.art === 'saetze' && knoten.id.endsWith('2'))
      eigene = mk(einheit)
  }
  const frueher: W[] = (einheit.endlos || sprung ? quellen : quellen.slice(0, -1)).flatMap(mk)
  const pool = [...frueher, ...eigene]

  const saetzeVon = (es: Einheit[]) => es.flatMap((e) => e.saetze.map((s) => ({ ...s, einheit: e.id })))
  const eigeneSaetze = einheit.endlos || sprung ? saetzeVon(sprung ? quellen.slice(-2) : quellen) : saetzeVon([einheit])
  const fruehereSaetze = saetzeVon(einheit.endlos || sprung ? quellen : quellen.slice(0, -1))

  const stufe = sprung ? Math.max(1, (einheiten[bisIndex]?.stufe ?? 1)) : einheit.stufe
  const k: Kontext = {
    stufe,
    audio: opt.audio,
    pool: pool.length >= 4 ? pool : [...pool, ...einheiten.slice(0, 2).flatMap(mk)],
    saetzePool: [...eigeneSaetze, ...fruehereSaetze],
    zeichenPool: einheiten.flatMap((e) => e.zeichen ?? []),
  }
  const schwach = (ws: W[], n: number) => [...ws].sort((a, b) => schwaeche(b.key, stand) - schwaeche(a.key, stand) + (Math.random() - 0.5)).slice(0, n)
  const add = (liste: Aufgabe[], a: Aufgabe | null | undefined) => a && liste.push(a)
  const aufgaben: Aufgabe[] = []
  const art = sprung ? 'test' : knoten!.art

  if (art === 'lernen') {
    const neu = mk(einheit).filter((w) => knoten!.woerter?.includes(w.id))
    const wiederholung = !!stand.erledigt[knotenId]
    const rest: Aufgabe[] = []
    for (const w of neu) {
      add(aufgaben, wiederholung ? wortAufgabe(w, k) : f.neu(w))
      add(aufgaben, f.bedeutung(w, k))
      add(rest, f.zeichenWahl(w, k))
      add(rest, k.stufe >= 2 && Math.random() < 0.5 ? f.pinyinEingabe(w) : f.tonWahl(w, k) ?? f.pinyinWahl(w, k))
    }
    add(rest, f.paare(mische([...neu, ...zufall(frueher, 5 - neu.length)])))
    add(rest, eins(neu) && f.hoerWahl(eins(neu)!, k))
    const passend = eigeneSaetze.filter((s) => neu.some((w) => teile(s.zh).includes(w.zh) || s.zh.replace(/\s/g, '').includes(w.zh)))
    for (const s of zufall(passend, 2)) add(rest, Math.random() < 0.5 ? f.satzZh(s, k) : f.satzDe(s, k))
    for (const w of zufall(frueher, k.stufe >= 3 ? 2 : 1)) add(rest, wortAufgabe(w, k))
    // Neue Wörter zuerst kennenlernen, dann gemischt üben.
    aufgaben.push(...mische(rest))
  } else if (art === 'saetze') {
    const lang = einheit.endlos
    const auswahl = lang
      ? [...eigeneSaetze].sort((a, b) => teile(b.zh).length - teile(a.zh).length).slice(0, 16)
      : eigeneSaetze
    const saetze = zufall(auswahl, 8)
    const mitLuecke = saetze.find((s) => s.luecke !== undefined)
    if (mitLuecke) add(aufgaben, f.luecke(mitLuecke))
    const puzzle = saetze.find((s) => s !== mitLuecke && teile(s.zh).length >= 3)
    if (puzzle) add(aufgaben, f.satzZh(puzzle, k, true))
    for (const s of saetze.filter((s) => s !== mitLuecke && s !== puzzle)) add(aufgaben, satzAufgabe(s, k))
    add(aufgaben, f.paare(zufall(pool, 5)))
    for (const s of zufall(fruehereSaetze.filter((s) => !saetze.includes(s)), 2)) add(aufgaben, satzAufgabe(s, k))
    if (lang && k.stufe >= 7) for (const s of zufall(eigeneSaetze, 2)) add(aufgaben, f.satzUebersetzen(s))
  } else if (art === 'zeichen') {
    for (const z of einheit.zeichen ?? []) add(aufgaben, Math.random() < 0.5 ? f.radikal(z, k) ?? f.radikalTeil(z, k) : f.radikalTeil(z, k) ?? f.radikal(z, k))
    for (const v of einheit.verwechslungen ?? []) add(aufgaben, f.verwechslung(v))
    const zeichnen = [...(einheit.zeichen ?? []), ...mk(einheit).filter((w) => [...w.zh].length === 1)]
    for (const z of zufall(zeichnen, 2)) add(aufgaben, f.zeichnen(z))
    for (const w of zufall(eigene.filter((w) => [...w.zh].length === 1), 2)) add(aufgaben, f.tonWahl(w, k))
    for (const z of zufall(einheit.zeichen ?? [], 2)) add(aufgaben, f.radikalTeil(z, k))
  } else if (art === 'hoeren') {
    const quelle = einheit.endlos ? schwach(pool, 8) : eigene
    for (const w of zufall(quelle, 3)) add(aufgaben, f.hoerWahl(w, k) ?? f.pinyinWahl(w, k) ?? f.bedeutung(w, k))
    for (const w of zufall(quelle.filter((w) => [...w.zh].length === 1), 2)) add(aufgaben, f.tonWahl(w, k))
    const saetze = zufall(eigeneSaetze, 6)
    for (const s of saetze.slice(0, 2)) add(aufgaben, f.satzZh(s, k, false, true) ?? f.satzDe(s, k))
    if (k.stufe >= 3) add(aufgaben, saetze[2] && (f.diktat(saetze[2], k) ?? f.satzDe(saetze[2], k)))
    for (const s of saetze.slice(3, 5)) add(aufgaben, f.sprechen(s))
    add(aufgaben, f.pinyinEingabe(eins(quelle) ?? pool[0]))
  } else if (art === 'praxis') {
    const ws = schwach(pool, 9)
    add(aufgaben, f.paare(ws.slice(0, 5)))
    for (const w of ws) add(aufgaben, wortAufgabe(w, k))
    for (const s of zufall(k.saetzePool, 2)) add(aufgaben, satzAufgabe(s, k))
  } else if (art === 'test') {
    const testK = { ...k, stufe: k.stufe + 1 }
    const ws = sprung ? zufall(pool, 7) : [...schwach(pool, 3), ...zufall(eigene.length ? eigene : pool, 4)]
    add(aufgaben, f.paare(zufall(pool, 5)))
    for (const w of [...new Set(ws)].slice(0, 6)) add(aufgaben, wortAufgabe(w, testK))
    for (const s of zufall(eigeneSaetze, 6)) add(aufgaben, satzAufgabe(s, testK))
    const z = eins(sprung ? k.zeichenPool : einheit.zeichen ?? [])
    if (z) add(aufgaben, f.radikal(z, k))
    if (!sprung) {
      const s = eins(eigeneSaetze)
      if (s) add(aufgaben, f.sprechen(s))
    }
  }

  const ohneNeu = aufgaben.filter((a) => a.typ !== 'neu')
  const maxLaenge = art === 'test' ? 15 : 14
  const begrenzt = art === 'lernen' ? aufgaben.slice(0, maxLaenge + aufgaben.length - ohneNeu.length) : mische(aufgaben).slice(0, maxLaenge)
  if (art !== 'lernen' && art !== 'test') {
    // Sprechübungen nicht direkt hintereinander und nicht am Anfang
    begrenzt.sort((a, b) => (a.typ === 'sprechen' ? 1 : 0) - (b.typ === 'sprechen' ? 1 : 0))
  }
  return { aufgaben: begrenzt, stufe: art === 'test' ? stufe + 1 : stufe, knoten, einheit }
}
