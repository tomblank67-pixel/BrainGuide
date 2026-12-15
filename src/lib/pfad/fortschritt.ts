// Fortschritt im Lernpfad: sofort lokal (localStorage) und zusätzlich in Supabase (Tabelle pfad_fortschritt),
// damit er auf allen Geräten gleich ist. Fällt Supabase aus, läuft alles lokal weiter.
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import { useAuth } from '../auth'
import type { Pinyinmodus } from './typen'

export type KnotenErgebnis = { mal: number; best: number; zuletzt: string; uebersprungen?: boolean }

export type PfadStand = {
  v: 1
  xp: number
  /** XP pro Tag (JJJJ-MM-TT, lokale Zeit) – für Serie und Tagesziel */
  tage: Record<string, number>
  erledigt: Record<string, KnotenErgebnis>
  /** Stärke pro Wort: r = richtig, f = falsch, z = zuletzt geübt */
  woerter: Record<string, { r: number; f: number; z: string }>
  /** wie viele Meisterrunden (Endlos-Einheiten) schon freigelegt sind */
  endlos: number
  pinyin: Pinyinmodus
  /** Sprachkurse: gewählte Stimme (z. B. "en-GB"/"en-US") für Vorlesen und Spracherkennung */
  stimme?: string
  /** Kurse mit Niveaus: Ergebnis von Einstufungstest bzw. eigener Wahl */
  einstufung?: Einstufung
  geaendert: string
}

export type Einstufung = {
  /** gewähltes Startniveau, z. B. "B2" */
  niveau: string
  /** Vorschlag des Tests (fehlt bei eigener Wahl ohne Test) */
  vorschlag?: string
  datum: string
}

export const leererStand = (): PfadStand => ({
  v: 1,
  xp: 0,
  tage: {},
  erledigt: {},
  woerter: {},
  endlos: 1,
  pinyin: 'auto',
  geaendert: new Date(0).toISOString(),
})

export const heute = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const TAGESZIEL = 30

/** Aufeinanderfolgende Tage mit XP, endend heute oder gestern. */
export function serie(tage: Record<string, number>) {
  const d = new Date()
  if (!tage[heute(d)]) d.setDate(d.getDate() - 1)
  let n = 0
  while (tage[heute(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

/**
 * Markiert alle Knoten vor dem Knoten-Index `bis` als übersprungen (bereits erledigte bleiben, wie sie sind).
 * Wird von Springen, Einstufungstest und „Niveau selbst wählen“ benutzt.
 */
export function ueberspringen(erledigt: PfadStand['erledigt'], knotenIds: string[], quote = 100): PfadStand['erledigt'] {
  const jetzt = new Date().toISOString()
  const neu = { ...erledigt }
  for (const id of knotenIds) neu[id] ??= { mal: 1, best: quote, zuletzt: jetzt, uebersprungen: true }
  return neu
}

/** Zwei Stände zusammenführen (z. B. Handy offline + Laptop): jeweils das Beste behalten. */
export function zusammenfuehren(a: PfadStand, b: PfadStand): PfadStand {
  const neuer = a.geaendert >= b.geaendert ? a : b
  const erledigt = { ...b.erledigt }
  for (const [k, v] of Object.entries(a.erledigt)) {
    const w = erledigt[k]
    erledigt[k] = !w ? v : { mal: Math.max(v.mal, w.mal), best: Math.max(v.best, w.best), zuletzt: v.zuletzt > w.zuletzt ? v.zuletzt : w.zuletzt, uebersprungen: v.uebersprungen && w.uebersprungen }
  }
  const woerter = { ...b.woerter }
  for (const [k, v] of Object.entries(a.woerter)) {
    const w = woerter[k]
    woerter[k] = !w || v.z > w.z ? v : w
  }
  const tage = { ...b.tage }
  for (const [k, v] of Object.entries(a.tage)) tage[k] = Math.max(v, tage[k] ?? 0)
  return {
    v: 1,
    xp: Math.max(a.xp, b.xp),
    tage,
    erledigt,
    woerter,
    endlos: Math.max(a.endlos, b.endlos),
    pinyin: neuer.pinyin,
    stimme: neuer.stimme ?? a.stimme ?? b.stimme,
    einstufung: (a.einstufung?.datum ?? '') >= (b.einstufung?.datum ?? '') ? a.einstufung ?? b.einstufung : b.einstufung,
    geaendert: neuer.geaendert,
  }
}

const lokalKey = (user: string, kurs: string) => `bg-pfad-${user}-${kurs}`

function ladeLokal(user: string, kurs: string): PfadStand {
  try {
    const roh = localStorage.getItem(lokalKey(user, kurs))
    if (roh) return { ...leererStand(), ...JSON.parse(roh) }
  } catch {
    /* kaputter Speicher → neu anfangen */
  }
  return leererStand()
}

/** React-Hook: Fortschritt eines Pfad-Kurses ("sprachen/chinesisch"). */
export function usePfadStand(kurs: string) {
  const { session } = useAuth()
  const user = session?.user.id ?? 'gast'
  const [stand, setStand] = useState<PfadStand>(() => ladeLokal(user, kurs))
  const [geladen, setGeladen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const letzter = useRef(stand)

  useEffect(() => {
    let aktiv = true
    const lokal = ladeLokal(user, kurs)
    setStand(lokal)
    letzter.current = lokal
    supabase
      .from('pfad_fortschritt')
      .select('stand')
      .eq('kurs', kurs)
      .maybeSingle()
      .then(({ data }) => {
        if (!aktiv) return
        if (data?.stand) {
          const gemischt = zusammenfuehren(lokal, { ...leererStand(), ...(data.stand as PfadStand) })
          letzter.current = gemischt
          setStand(gemischt)
          localStorage.setItem(lokalKey(user, kurs), JSON.stringify(gemischt))
        }
        setGeladen(true)
      }, () => aktiv && setGeladen(true))
    return () => {
      aktiv = false
    }
  }, [user, kurs])

  const speichern = useCallback(
    (aendern: (s: PfadStand) => PfadStand) => {
      const neu = { ...aendern(letzter.current), geaendert: new Date().toISOString() }
      letzter.current = neu
      setStand(neu)
      try {
        localStorage.setItem(lokalKey(user, kurs), JSON.stringify(neu))
      } catch {
        /* Speicher voll – Supabase hat es trotzdem */
      }
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        if (user === 'gast') return
        supabase
          .from('pfad_fortschritt')
          .upsert({ kurs, stand: letzter.current, aktualisiert: new Date().toISOString() })
          .then(() => undefined, () => undefined)
      }, 400)
      return neu
    },
    [user, kurs],
  )

  return { stand, geladen, speichern }
}
