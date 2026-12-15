import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadLernfeld, type Lernfeld } from '../lib/content'

export function LernfeldSeite() {
  const { id = '' } = useParams()
  const [feld, setFeld] = useState<Lernfeld | null>(null)
  const [fehler, setFehler] = useState(false)

  useEffect(() => {
    loadLernfeld(id).then(setFeld).catch(() => setFehler(true))
  }, [id])

  if (fehler) return <p className="error">Dieses Lernfeld gibt es (noch) nicht.</p>
  if (!feld) return <p className="muted">Lädt…</p>

  return (
    <>
      <Link to="/" className="back">← Start</Link>
      <h1 className="page-title">
        {feld.emoji} {feld.titel}
      </h1>
      <p className="muted">{feld.beschreibung}</p>
      {feld.themen.length === 0 ? (
        <div className="card empty">
          <span className="emoji">🚧</span>
          <strong>Hier entsteht gerade etwas</strong>
          <span className="muted small">{feld.hinweis ?? 'Die Inhalte für dieses Lernfeld folgen bald.'}</span>
        </div>
      ) : (
        <div className="list">
          {feld.themen.map((t) => (
            <div key={t.id} className="card row">
              <div>
                <strong>{t.titel}</strong>
                {t.beschreibung && <div className="muted small">{t.beschreibung}</div>}
              </div>
              <span className="muted">›</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
