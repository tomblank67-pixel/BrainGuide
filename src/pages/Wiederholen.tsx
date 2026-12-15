import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { kartenSchluessel, loadKurs, loadLektion, type Kurs } from '../lib/content'
import { Karteikarten, type SitzungsKarte } from '../components/Karteikarten'

// Wiederholt alle neuen und fälligen Karten eines ganzen Kurses.
export function Wiederholen() {
  const { feld = '', kurs: kursId = '' } = useParams()
  const [kurs, setKurs] = useState<Kurs | null>(null)
  const [karten, setKarten] = useState<SitzungsKarte[] | null>(null)

  useEffect(() => {
    loadKurs(feld, kursId).then(async (k) => {
      setKurs(k)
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
  }, [feld, kursId])

  return (
    <>
      <Link to={`/lernfeld/${feld}/${kursId}`} className="back">← {kurs?.titel ?? 'Zurück'}</Link>
      <h1 className="page-title">🔁 Wiederholen</h1>
      {karten ? <Karteikarten karten={karten} praefix={`${feld}/${kursId}/`} /> : <p className="muted">Lädt…</p>}
    </>
  )
}
