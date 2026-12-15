// Spaced Repetition (vereinfachtes SM-2). Speichert den Stand pro Karte in Supabase.
import { supabase } from './supabase'

export type KartenStand = {
  karte: string
  wiederholungen: number
  intervall_tage: number
  leichtigkeit: number
  faellig: string
}

export type Bewertung = 1 | 2 | 3 | 4 // Nochmal, Schwer, Gut, Leicht

export const BEWERTUNGEN: { wert: Bewertung; label: string }[] = [
  { wert: 1, label: 'Nochmal' },
  { wert: 2, label: 'Schwer' },
  { wert: 3, label: 'Gut' },
  { wert: 4, label: 'Leicht' },
]

const TAG = 24 * 60 * 60 * 1000

export function naechsterStand(alt: KartenStand | undefined, karte: string, b: Bewertung): KartenStand {
  let wdh = alt?.wiederholungen ?? 0
  let intervall = alt?.intervall_tage ?? 0
  let ease = alt?.leichtigkeit ?? 2.5

  if (b === 1) {
    wdh = 0
    intervall = 0
    ease = Math.max(1.3, ease - 0.2)
  } else if (b === 2) {
    intervall = Math.max(1, Math.round(intervall * 1.2))
    ease = Math.max(1.3, ease - 0.15)
    wdh += 1
  } else if (b === 3) {
    intervall = wdh === 0 ? 1 : wdh === 1 ? 3 : Math.round(intervall * ease)
    wdh += 1
  } else {
    intervall = wdh === 0 ? 4 : Math.round(Math.max(intervall, 1) * ease * 1.3)
    ease += 0.15
    wdh += 1
  }

  // Fällig am Morgen des Zieltages (04:00), damit "heute fällig" sich natürlich anfühlt.
  const ziel = new Date(Date.now() + intervall * TAG)
  if (intervall > 0) ziel.setHours(4, 0, 0, 0)
  return { karte, wiederholungen: wdh, intervall_tage: intervall, leichtigkeit: ease, faellig: ziel.toISOString() }
}

export const istFaellig = (s: KartenStand | undefined) => !s || new Date(s.faellig).getTime() <= Date.now()

export async function ladeStaende(praefix: string): Promise<Map<string, KartenStand>> {
  const { data } = await supabase
    .from('karten_fortschritt')
    .select('karte, wiederholungen, intervall_tage, leichtigkeit, faellig')
    .like('karte', `${praefix}%`)
  return new Map((data ?? []).map((s) => [s.karte, s as KartenStand]))
}

export async function speichereStand(s: KartenStand) {
  await supabase.from('karten_fortschritt').upsert({ ...s, zuletzt: new Date().toISOString() })
}
