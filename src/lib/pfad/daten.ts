// Lädt einen Pfad-Kurs samt aller Einheiten (mit Zwischenspeicher, damit Seitenwechsel schnell sind).
import { useEffect, useState } from 'react'
import { loadKurs, type Kurs } from '../content'
import type { Einheit } from './typen'

const base = `${import.meta.env.BASE_URL}content/`
const cache = new Map<string, Promise<{ kurs: Kurs; einheiten: Einheit[] }>>()

export function ladePfad(feld: string, kursId: string) {
  const key = `${feld}/${kursId}`
  let p = cache.get(key)
  if (!p) {
    p = loadKurs(feld, kursId).then(async (kurs) => {
      const ids = kurs.pfad?.einheiten ?? []
      const einheiten = await Promise.all(
        ids.map((id) =>
          fetch(`${base}${feld}/${kursId}/einheiten/${id}.json`, { cache: 'no-cache' }).then((r) => {
            if (!r.ok) throw new Error(`Einheit fehlt: ${id}`)
            return r.json() as Promise<Einheit>
          }),
        ),
      )
      return { kurs, einheiten }
    })
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return p
}

export function usePfadDaten(feld: string, kursId: string) {
  const [daten, setDaten] = useState<{ kurs: Kurs; einheiten: Einheit[] } | null>(null)
  const [fehler, setFehler] = useState(false)
  useEffect(() => {
    ladePfad(feld, kursId).then(setDaten, () => setFehler(true))
  }, [feld, kursId])
  return { daten, fehler }
}
