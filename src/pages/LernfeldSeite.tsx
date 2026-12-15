import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadLernfeld, type Lernfeld } from '../lib/content'

export function LernfeldSeite() {
  const { feld = '' } = useParams()
  const [lernfeld, setLernfeld] = useState<Lernfeld | null>(null)
  const [fehler, setFehler] = useState(false)

  useEffect(() => {
    loadLernfeld(feld).then(setLernfeld).catch(() => setFehler(true))
  }, [feld])

  if (fehler) return <p className="error">Dieses Lernfeld gibt es (noch) nicht.</p>
  if (!lernfeld) return <p className="muted">Lädt…</p>

  return (
    <>
      <Link to="/" className="back">← Start</Link>
      <h1 className="page-title">
        {lernfeld.emoji} {lernfeld.titel}
      </h1>
      <p className="muted">{lernfeld.beschreibung}</p>
      {lernfeld.kurse.length === 0 ? (
        <div className="card empty">
          <span className="emoji">🚧</span>
          <strong>Hier entsteht gerade etwas</strong>
          <span className="muted small">{lernfeld.hinweis ?? 'Die Inhalte für dieses Lernfeld folgen bald.'}</span>
        </div>
      ) : (
        <div className="grid">
          {lernfeld.kurse.map((k) => (
            <Link key={k.id} to={`/lernfeld/${feld}/${k.id}`} className="card-link">
              <div className="card" style={{ ['--accent' as string]: lernfeld.farbe ?? 'var(--brand)' }}>
                {k.emoji && <span className="emoji">{k.emoji}</span>}
                <strong>{k.titel}</strong>
                {k.beschreibung && <span className="muted small">{k.beschreibung}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
