// Lernzeit-Erfassung für den Kalender.
// useLernzeit(kontext) misst die aktive Zeit auf einer Lernseite (Tab sichtbar + Interaktion in den letzten
// 2 Minuten) und schreibt sie alle 30 Sekunden in die Tabelle lern_aktivitaet.
// Neue Lernmodi: einfach useLernzeit({...}) aufrufen und bei jeder Antwort aufgabe(richtig) melden.
import { useCallback, useEffect, useRef } from 'react'
import { supabase } from './supabase'

export type LernArt = 'lesen' | 'karten' | 'quiz' | 'wiederholen' | 'pfad' | 'manuell'

export type LernKontext = {
  lernfeld: string
  kurs: string
  /** Lektion/Einheit-ID, '' für den ganzen Kurs */
  bereich: string
  /** Anzeigename im Kalender, z. B. "Begrüßung" */
  titel: string
  art: LernArt
}

/** Lokales Datum als YYYY-MM-DD (nicht UTC!). */
export const tagVon = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const INAKTIV_NACH_MS = 2 * 60 * 1000
const SPEICHERN_ALLE_S = 30

let letzteAktivitaet = Date.now()
if (typeof window !== 'undefined') {
  const merken = () => (letzteAktivitaet = Date.now())
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'])
    window.addEventListener(ev, merken, { passive: true, capture: true })
}

export function useLernzeit(kontext: LernKontext | null) {
  const offen = useRef({ sekunden: 0, aufgaben: 0, richtig: 0 })
  const kontextRef = useRef(kontext)
  const schluessel = kontext ? JSON.stringify(kontext) : ''

  const speichern = useCallback(() => {
    const k = kontextRef.current
    const o = offen.current
    if (!k || (o.sekunden < 1 && o.aufgaben < 1)) return
    offen.current = { sekunden: 0, aufgaben: 0, richtig: 0 }
    // Wichtig: Supabase-Abfragen laufen erst beim .then() los.
    void supabase.rpc('aktivitaet_erfassen', {
      p_tag: tagVon(),
      p_lernfeld: k.lernfeld,
      p_kurs: k.kurs,
      p_bereich: k.bereich,
      p_art: k.art,
      p_titel: k.titel,
      p_sekunden: o.sekunden,
      p_aufgaben: o.aufgaben,
      p_richtig: o.richtig,
    }).then(({ error }) => {
      // Bei Fehler (z. B. offline) die Zeit nicht verlieren, sondern beim nächsten Mal mitschicken.
      if (error) {
        offen.current.sekunden += o.sekunden
        offen.current.aufgaben += o.aufgaben
        offen.current.richtig += o.richtig
      }
    })
  }, [])

  useEffect(() => {
    if (!schluessel) return
    kontextRef.current = JSON.parse(schluessel) as LernKontext
    letzteAktivitaet = Date.now()
    let seitSpeichern = 0
    const takt = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - letzteAktivitaet > INAKTIV_NACH_MS) return
      offen.current.sekunden++
      if (++seitSpeichern >= SPEICHERN_ALLE_S) {
        seitSpeichern = 0
        speichern()
      }
    }, 1000)
    const sichtbarkeit = () => document.visibilityState === 'hidden' && speichern()
    document.addEventListener('visibilitychange', sichtbarkeit)
    window.addEventListener('pagehide', speichern)
    return () => {
      clearInterval(takt)
      document.removeEventListener('visibilitychange', sichtbarkeit)
      window.removeEventListener('pagehide', speichern)
      speichern()
    }
  }, [schluessel, speichern])

  /** Eine beantwortete Aufgabe/Karte melden. */
  const aufgabe = useCallback((richtig: boolean) => {
    letzteAktivitaet = Date.now()
    offen.current.aufgaben++
    if (richtig) offen.current.richtig++
  }, [])

  return { aufgabe }
}

/** Login-Tag einmal pro Tag und Gerät eintragen. */
export async function loginTagMerken(userId: string) {
  const tag = tagVon()
  const key = `bg-login-${userId}`
  if (localStorage.getItem(key) === tag) return
  const { error } = await supabase.from('login_tage').upsert({ user_id: userId, tag }, { ignoreDuplicates: true })
  if (!error) localStorage.setItem(key, tag)
}
