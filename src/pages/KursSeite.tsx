import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { kartenSchluessel, loadKurs, loadLektion, type Kurs, type Lektion } from '../lib/content'
import { istFaellig, ladeStaende } from '../lib/srs'
import { ladePfad } from '../lib/pfad/daten'
import type { RohEinheit } from '../lib/pfad/typen'
import { PfadUebersicht } from '../components/pfad/PfadUebersicht'

export function KursSeite() {
  const { feld = '', kurs: kursId = '' } = useParams()
  const [kurs, setKurs] = useState<Kurs | null>(null)
  const [lektionen, setLektionen] = useState<Lektion[]>([])
  const [faellig, setFaellig] = useState<Record<string, number> | null>(null)
  const [fehler, setFehler] = useState(false)
  const [einheiten, setEinheiten] = useState<RohEinheit[] | null>(null)

  useEffect(() => {
    loadKurs(feld, kursId)
      .then(async (k) => {
        if (k.pfad) {
          // Lernpfad-Kurs (Chinesisch, Englisch …): eigene Ansicht
          const d = await ladePfad(feld, kursId)
          setEinheiten(d.einheiten)
          setKurs(d.kurs)
          return
        }
        setKurs(k)
        const [ls, staende] = await Promise.all([
          Promise.all(k.lektionen.map((l) => loadLektion(feld, kursId, l.id))),
          ladeStaende(`${feld}/${kursId}/`),
        ])
        setLektionen(ls)
        setFaellig(
          Object.fromEntries(
            ls.map((l) => [l.id, (l.karten ?? []).filter((c) => istFaellig(staende.get(kartenSchluessel(feld, kursId, l.id, c.id)))).length]),
          ),
        )
      })
      .catch(() => setFehler(true))
  }, [feld, kursId])

  if (fehler) return <p className="error">Diesen Kurs gibt es (noch) nicht.</p>
  if (!kurs) return <p className="muted">Lädt…</p>
  if (kurs.pfad) return einheiten ? <PfadUebersicht feld={feld} kurs={kurs} einheiten={einheiten} /> : <p className="muted">Lädt…</p>

  const summeFaellig = faellig ? Object.values(faellig).reduce((a, b) => a + b, 0) : 0

  return (
    <>
      <Link to={`/lernfeld/${feld}`} className="back">← Zurück</Link>
      <h1 className="page-title">
        {kurs.emoji} {kurs.titel}
      </h1>
      {kurs.beschreibung && <p className="muted">{kurs.beschreibung}</p>}

      {summeFaellig > 0 && (
        <Link to={`/lernfeld/${feld}/${kursId}/wiederholen`} className="card review-banner">
          <span className="emoji">🔁</span>
          <div>
            <strong>{summeFaellig} Karten zum Wiederholen</strong>
            <div className="muted small">Neue und fällige Karten aus allen Lektionen</div>
          </div>
          <span className="chev">›</span>
        </Link>
      )}

      <div className="list">
        {kurs.lektionen.map((l, i) => {
          const lektion = lektionen.find((x) => x.id === l.id)
          const anzahl = lektion?.karten?.length ?? 0
          const fragen = lektion?.quiz?.length ?? 0
          const info = [
            l.beschreibung,
            anzahl && `${anzahl} ${anzahl === 1 ? 'Karte' : 'Karten'}`,
            fragen && `${fragen} ${fragen === 1 ? 'Quizfrage' : 'Quizfragen'}`,
          ].filter(Boolean).join(' · ')
          return (
            <Link key={l.id} to={`/lernfeld/${feld}/${kursId}/${l.id}`} className="card row">
              <span className="lesson-nr">{i + 1}</span>
              <div className="grow">
                <strong>{l.titel}</strong>
                {info && <div className="muted small">{info}</div>}
              </div>
              {faellig && faellig[l.id] > 0 && <span className="pill">{faellig[l.id]}</span>}
              <span className="chev">›</span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
