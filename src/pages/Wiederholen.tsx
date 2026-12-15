import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { kartenSchluessel, loadKurs, loadLektion, type Kurs } from '../lib/content'
import { Karteikarten, type SitzungsKarte } from '../components/Karteikarten'
import { ladePfad } from '../lib/pfad/daten'
import { usePfadStand } from '../lib/pfad/fortschritt'
import { satzText, teile } from '../lib/pfad/generator'
import { useLernzeit } from '../lib/aktivitaet'
import type { Einheit, SprachEinheit } from '../lib/pfad/typen'

// Wiederholt alle neuen und fälligen Karten eines ganzen Kurses.
// Bei Lernpfad-Kursen: die Wörter aller Einheiten, die man schon begonnen hat.
export function Wiederholen() {
  const { feld = '', kurs: kursId = '' } = useParams()
  const [kurs, setKurs] = useState<Kurs | null>(null)
  const [karten, setKarten] = useState<SitzungsKarte[] | null>(null)
  const { stand, geladen } = usePfadStand(`${feld}/${kursId}`)
  const { aufgabe } = useLernzeit(
    kurs ? { lernfeld: feld, kurs: kursId, bereich: '', titel: kurs.pfad ? 'Karteikarten' : 'Wiederholen', art: 'wiederholen' } : null,
  )

  useEffect(() => {
    if (!geladen) return
    loadKurs(feld, kursId).then(async (k) => {
      setKurs(k)
      if (k.pfad) {
        const { einheiten } = await ladePfad(feld, kursId)
        const begonnen = einheiten.filter((e, i) => i === 0 || Object.keys(stand.erledigt).some((id) => id.startsWith(`${e.id}.`)))
        const sprache = stand.stimme ?? k.sprache
        const echtBegonnen = (id: string) => Object.entries(stand.erledigt).some(([kid, v]) => kid.startsWith(`${id}.`) && !(v.uebersprungen && v.mal <= 1))
        setKarten(
          k.pfad.profil === 'sprache'
            ? (einheiten as SprachEinheit[]).flatMap((e) =>
                e.woerter
                  // Übersprungene Einheiten: nur Wörter, bei denen schon Fehler passiert sind.
                  .filter((w) => echtBegonnen(e.id) || (stand.woerter[`${e.id}/${w.id}`]?.f ?? 0) > 0)
                  .map((w) => {
                  const bsp = e.saetze.find((s) => s.fremd.toLowerCase().includes(w.fremd.toLowerCase()))
                  return {
                    schluessel: kartenSchluessel(feld, kursId, e.id, w.id),
                    karte: { id: w.id, vorne: w.fremd, hinten: w.de, beispiel: w.beispiel ?? (bsp ? `${bsp.fremd} – ${bsp.de}` : undefined), hinweis: w.hinweis },
                    sprache,
                  }
                }),
              )
            : (begonnen as Einheit[]).flatMap((e) =>
                e.woerter.map((w) => {
                  const bsp = e.saetze.find((s) => teile(s.zh).includes(w.zh))
                  return {
                    schluessel: kartenSchluessel(feld, kursId, e.id, w.id),
                    karte: { id: w.id, vorne: w.zh, hinten: w.de, aussprache: w.py, beispiel: bsp ? `${satzText(bsp)} – ${bsp.de}` : undefined, hinweis: w.hinweis },
                    sprache: k.sprache,
                  }
                }),
              ),
        )
        return
      }
      const lektionen = await Promise.all(k.lektionen.map((l) => loadLektion(feld, kursId, l.id)))
      setKarten(
        lektionen.flatMap((l) =>
          (l.karten ?? []).map((karte) => ({
            schluessel: kartenSchluessel(feld, kursId, l.id, karte.id),
            karte,
            sprache: k.sprache,
          })),
        ),
      )
    })
  }, [feld, kursId, geladen]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Link to={`/lernfeld/${feld}/${kursId}`} className="back">← {kurs?.titel ?? 'Zurück'}</Link>
      <h1 className="page-title">{kurs?.pfad ? '🃏 Karteikarten' : '🔁 Wiederholen'}</h1>
      {kurs?.pfad && <p className="muted">Alle Wörter deiner begonnenen Einheiten – mit Wiederholungsplan (Spaced Repetition).</p>}
      {karten ? <Karteikarten karten={karten} praefix={`${feld}/${kursId}/`} onAntwort={aufgabe} /> : <p className="muted">Lädt…</p>}
    </>
  )
}
