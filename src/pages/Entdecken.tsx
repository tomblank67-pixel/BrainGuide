import { useEffect, useState } from 'react'
import { loadKatalog, type LernfeldInfo } from '../lib/content'
import { useMeineLernfelder } from '../lib/meineLernfelder'

export function LernfeldKarte({ feld, children }: { feld: LernfeldInfo; children?: React.ReactNode }) {
  return (
    <div className="card" style={{ ['--accent' as string]: feld.farbe ?? 'var(--brand)' }}>
      <span className="emoji">{feld.emoji}</span>
      <strong>{feld.titel}</strong>
      <span className="muted small">{feld.beschreibung}</span>
      {children}
    </div>
  )
}

export function Entdecken() {
  const [katalog, setKatalog] = useState<LernfeldInfo[] | null>(null)
  const { ids, add, remove } = useMeineLernfelder()

  useEffect(() => {
    loadKatalog().then(setKatalog).catch(() => setKatalog([]))
  }, [])

  return (
    <>
      <h1 className="page-title">Entdecken</h1>
      <p className="muted">Wähle aus, welche Lernfelder auf deinem Startbildschirm erscheinen.</p>
      {!katalog || ids === null ? (
        <p className="muted">Lädt…</p>
      ) : (
        <div className="grid">
          {katalog.map((f) => {
            const aktiv = ids.includes(f.id)
            return (
              <LernfeldKarte key={f.id} feld={f}>
                <button className={`btn ${aktiv ? '' : 'primary'}`} onClick={() => (aktiv ? remove(f.id) : add(f.id))}>
                  {aktiv ? '✓ Auf Startseite – entfernen' : 'Zur Startseite hinzufügen'}
                </button>
              </LernfeldKarte>
            )
          })}
        </div>
      )}
    </>
  )
}
