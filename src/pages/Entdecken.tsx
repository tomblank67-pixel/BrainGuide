import { useEffect, useState } from 'react'
import { loadKatalog, type LernfeldInfo } from '../lib/content'
import { useMeineLernfelder } from '../lib/meineLernfelder'

export function LernfeldKarte({ feld, children, index = 0 }: { feld: LernfeldInfo; children?: React.ReactNode; index?: number }) {
  return (
    <div
      className="feld-kachel einblenden"
      style={{ ['--accent' as string]: feld.farbe ?? 'var(--brand)', animationDelay: `${0.1 + index * 0.07}s` }}
    >
      <span className="feld-kachel-deko" />
      <span className="feld-emoji">{feld.emoji}</span>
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
        <div className="grid feld-grid">
          {katalog.map((f, i) => {
            const aktiv = ids.includes(f.id)
            return (
              <LernfeldKarte key={f.id} feld={f} index={i}>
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
