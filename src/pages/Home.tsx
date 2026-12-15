import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { loadKatalog, type LernfeldInfo } from '../lib/content'
import { useMeineLernfelder } from '../lib/meineLernfelder'
import { LernfeldKarte } from './Entdecken'

function begruessung() {
  const h = new Date().getHours()
  if (h < 11) return 'Guten Morgen'
  if (h < 18) return 'Hallo'
  return 'Guten Abend'
}

export function Home() {
  const { profile } = useAuth()
  const { ids } = useMeineLernfelder()
  const [katalog, setKatalog] = useState<LernfeldInfo[]>([])

  useEffect(() => {
    loadKatalog().then(setKatalog).catch(() => setKatalog([]))
  }, [])

  const meine = (ids ?? []).map((id) => katalog.find((k) => k.id === id)).filter(Boolean) as LernfeldInfo[]

  return (
    <>
      <h1 className="page-title">
        {begruessung()}{profile ? `, ${profile.username}` : ''} 👋
      </h1>
      <p className="muted">Deine Lernfelder</p>
      {ids === null ? (
        <p className="muted">Lädt…</p>
      ) : (
        <div className="grid">
          {meine.map((f) => (
            <Link key={f.id} to={`/lernfeld/${f.id}`} className="card-link">
              <LernfeldKarte feld={f} />
            </Link>
          ))}
          <Link to="/entdecken" className="card add-card">
            <span className="emoji">＋</span>
            <strong>Lernfeld hinzufügen</strong>
            <span className="muted small">Alle verfügbaren Kurse ansehen</span>
          </Link>
        </div>
      )}
    </>
  )
}
