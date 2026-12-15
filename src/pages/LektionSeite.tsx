import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { kartenSchluessel, loadKurs, loadLektion, type Kurs, type Lektion } from '../lib/content'
import { Markdown } from '../components/Markdown'
import { Karteikarten } from '../components/Karteikarten'
import { Quiz } from '../components/Quiz'
import { useLernzeit, type LernArt } from '../lib/aktivitaet'

type Tab = 'lernen' | 'zusammenfassung' | 'karten' | 'quiz'

const ART: Record<Tab, LernArt> = { lernen: 'lesen', zusammenfassung: 'lesen', karten: 'karten', quiz: 'quiz' }

function tabsFuer(lektion: Lektion) {
  const tabs: [Tab, string, string][] = []
  if (lektion.lerntext) tabs.push(['lernen', '📖', 'Lernen'])
  if (lektion.zusammenfassung) tabs.push(['zusammenfassung', '📝', 'Kurzfassung'])
  if (lektion.karten?.length) tabs.push(['karten', '🃏', 'Karten'])
  if (lektion.quiz?.length) tabs.push(['quiz', '❓', 'Quiz'])
  return tabs
}

export function LektionSeite() {
  const { feld = '', kurs: kursId = '', lektion: lektionId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [kurs, setKurs] = useState<Kurs | null>(null)
  const [lektion, setLektion] = useState<Lektion | null>(null)
  const [fehler, setFehler] = useState(false)

  useEffect(() => {
    Promise.all([loadKurs(feld, kursId), loadLektion(feld, kursId, lektionId)])
      .then(([k, l]) => {
        setKurs(k)
        setLektion(l)
      })
      .catch(() => setFehler(true))
  }, [feld, kursId, lektionId])

  const tabs = lektion ? tabsFuer(lektion) : []
  const tab = (tabs.find(([t]) => t === params.get('tab'))?.[0] ?? tabs[0]?.[0]) as Tab | undefined
  const { aufgabe } = useLernzeit(
    lektion && tab ? { lernfeld: feld, kurs: kursId, bereich: lektionId, titel: lektion.titel, art: ART[tab] } : null,
  )

  if (fehler) return <p className="error">Diese Lektion gibt es (noch) nicht.</p>
  if (!kurs || !lektion) return <p className="muted">Lädt…</p>

  const index = kurs.lektionen.findIndex((l) => l.id === lektionId)
  const naechste = kurs.lektionen[index + 1]

  return (
    <>
      <Link to={`/lernfeld/${feld}/${kursId}`} className="back">← {kurs.titel}</Link>
      <h1 className="page-title">{lektion.titel}</h1>
      {lektion.beschreibung && <p className="muted">{lektion.beschreibung}</p>}

      {tabs.length > 1 && (
        <div className="segmented tabs">
          {tabs.map(([t, icon, label]) => (
            <button key={t} className={t === tab ? 'active' : ''} onClick={() => setParams({ tab: t }, { replace: true })}>
              <span>{icon}</span>
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="tab-content">
        {!tab && <p className="muted">Diese Lektion ist noch leer.</p>}
        {tab === 'lernen' && <div className="card prose"><Markdown text={lektion.lerntext!} /></div>}
        {tab === 'zusammenfassung' && <div className="card prose"><Markdown text={lektion.zusammenfassung!} /></div>}
        {tab === 'karten' && (
          <Karteikarten
            key={lektionId}
            praefix={`${feld}/${kursId}/${lektionId}/`}
            karten={lektion.karten!.map((karte) => ({
              schluessel: kartenSchluessel(feld, kursId, lektionId, karte.id),
              karte,
              sprache: kurs.sprache,
            }))}
            leerText="Alle Karten dieser Lektion sind gerade gelernt."
            onAntwort={aufgabe}
          />
        )}
        {tab === 'quiz' && <Quiz key={lektionId} fragen={lektion.quiz!} onAntwort={aufgabe} />}
      </div>

      {naechste && (
        <Link to={`/lernfeld/${feld}/${kursId}/${naechste.id}`} className="card row next-lesson">
          <div className="grow">
            <div className="muted small">Nächste Lektion</div>
            <strong>{naechste.titel}</strong>
          </div>
          <span className="chev">›</span>
        </Link>
      )}
    </>
  )
}
