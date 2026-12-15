// Adaptiver Einstufungstest (Kurse mit GER-Niveaus): wird schwerer bei richtigen und leichter bei falschen Antworten.
// Danach schlägt die App ein Startniveau vor; alles darunter wird als übersprungen markiert (bleibt aber offen).
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Aufgabe, RohEinheit, SprachEinheit } from '../../lib/pfad/typen'
import type { PfadStand } from '../../lib/pfad/fortschritt'
import { heute, usePfadStand } from '../../lib/pfad/fortschritt'
import { EINSTUFUNG_AUFGABEN, einstufungsAufgabe, einstufungsErgebnis } from '../../lib/pfad/generator-sprache'
import { niveauSetzen, stimmeVon, type Engine } from '../../lib/pfad/engine'
import { useLernzeit } from '../../lib/aktivitaet'
import { AufgabeAnzeige, type Ergebnis, type Pruefer } from './Uebungen'

type Aktuell = { aufgabe: Aufgabe; key: string; niveau: number }

export function Einstufung({
  engine,
  einheiten,
  feld,
  kursId,
  stand,
  speichern,
  beenden,
}: {
  engine: Engine
  einheiten: RohEinheit[]
  feld: string
  kursId: string
  stand: PfadStand
  speichern: ReturnType<typeof usePfadStand>['speichern']
  beenden: () => void
}) {
  const niveaus = engine.niveaus!
  const sprache = stimmeVon(engine, stand)
  const benutzt = useRef(new Set<string>())
  // Startwert: Mitte von B1; Schrittweite wird mit jeder Antwort kleiner.
  const wert = useRef(Math.min(2.5, niveaus.length - 1))
  const schritt = useRef(1)
  const verlauf = useRef<number[]>([])
  const naechste = useCallback(
    () => einstufungsAufgabe(Math.floor(wert.current), benutzt.current, einheiten as SprachEinheit[], { audio: false, niveaus }),
    [einheiten, niveaus],
  )
  const [aktuell, setAktuell] = useState<Aktuell | null>(() => naechste())
  const [antworten, setAntworten] = useState<{ niveau: number; ok: boolean; key: string }[]>([])
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null)
  const [pruefer, setPrueferState] = useState<Pruefer | null>(null)
  const [fertig, setFertig] = useState<null | ReturnType<typeof einstufungsErgebnis>>(null)
  const [frage, setFrage] = useState(false)
  const [wahl, setWahl] = useState<number | null>(null)
  const { aufgabe: lernAufgabe } = useLernzeit(
    fertig ? null : { lernfeld: feld, kurs: kursId, bereich: 'einstufung', titel: 'Einstufungstest', art: 'pfad' },
  )
  // Ref zusätzlich zum State: Enter direkt nach einer Auswahl soll schon die neue Prüffunktion treffen.
  const prueferRef = useRef<Pruefer | null>(null)
  const setPruefer = useCallback((p: Pruefer | null) => {
    prueferRef.current = p
    setPrueferState(() => p)
  }, [])

  const auswerten = useCallback(
    (e: Ergebnis) => {
      if (ergebnis || !aktuell) return
      setErgebnis(e)
      prueferRef.current = null
      setPrueferState(null)
      const ok = e.status !== 'falsch'
      lernAufgabe(ok)
      setAntworten((a) => [...a, { niveau: aktuell.niveau, ok, key: aktuell.key }])
      wert.current = Math.max(0, Math.min(niveaus.length - 0.01, wert.current + (ok ? schritt.current : -schritt.current)))
      schritt.current = Math.max(0.35, schritt.current * 0.85)
      verlauf.current.push(wert.current)
    },
    [ergebnis, aktuell, lernAufgabe, niveaus.length],
  )

  const pruefen = useCallback(() => {
    const p = prueferRef.current
    if (p && !ergebnis) auswerten(p())
  }, [ergebnis, auswerten])

  const weiter = useCallback(() => {
    if (!ergebnis) return
    setErgebnis(null)
    const n = antworten.length
    const neu = n < EINSTUFUNG_AUFGABEN ? naechste() : null
    if (!neu) {
      const r = einstufungsErgebnis(antworten, verlauf.current, niveaus.length)
      setFertig(r)
      setWahl(r.vorschlag)
      setAktuell(null)
    } else setAktuell(neu)
  }, [ergebnis, antworten, naechste, niveaus.length])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || fertig) return
      e.preventDefault()
      if (ergebnis) weiter()
      else pruefen()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [ergebnis, weiter, pruefen, fertig])

  const uebernehmen = (n: number) => {
    const vorschlag = fertig ? niveaus[fertig.vorschlag].id : undefined
    speichern((s) => {
      const jetzt = new Date().toISOString()
      const woerter = { ...s.woerter }
      // Fehler aus dem Test fließen in „Schwache Stellen“ und die Meisterrunden ein.
      for (const a of antworten) {
        const alt = woerter[a.key] ?? { r: 0, f: 0, z: jetzt }
        woerter[a.key] = { r: alt.r + (a.ok ? 1 : 0), f: alt.f + (a.ok ? 0 : 1), z: jetzt }
      }
      const xp = 20
      const tag = heute()
      return niveauSetzen({ ...s, woerter, xp: s.xp + xp, tage: { ...s.tage, [tag]: (s.tage[tag] ?? 0) + xp } }, engine, niveaus[n].id, vorschlag)
    })
    beenden()
  }

  if (fertig) {
    const richtig = antworten.filter((a) => a.ok).length
    const v = niveaus[fertig.vorschlag]
    return (
      <div className="sitzung">
        <div className="zusammenfassung einstufung-ergebnis">
          <div className="zf-emoji">🎯</div>
          <h1>Dein Niveau: etwa {v.id}</h1>
          <p className="muted">
            {richtig} von {antworten.length} richtig. Wir empfehlen dir, bei <strong>{v.id} – {v.titel}</strong> einzusteigen. Alles darunter
            gilt als übersprungen, bleibt aber offen – und deine Fehler aus dem Test kommen bei „Schwache Stellen“ wieder.
          </p>
          <div className="niveau-balken card" aria-label="Ergebnis pro Niveau">
            {niveaus.map((n, i) => {
              const p = fertig.proNiveau[i]
              const anteil = p.gesamt ? p.richtig / p.gesamt : 0
              return (
                <div key={n.id} className={`niveau-balken-zeile ${i === fertig.vorschlag ? 'vorschlag' : ''}`}>
                  <strong>{n.id}</strong>
                  <div className="progress">
                    <div className="progress-bar" style={{ width: `${anteil * 100}%` }} />
                  </div>
                  <span className="muted small">{p.gesamt ? `${p.richtig}/${p.gesamt}` : '–'}</span>
                </div>
              )
            })}
          </div>
          <div className="niveau-wahl" role="radiogroup" aria-label="Startniveau wählen">
            {niveaus.map((n, i) => (
              <button key={n.id} role="radio" aria-checked={wahl === i} className={`niveau-knopf ${wahl === i ? 'aktiv' : ''}`} onClick={() => setWahl(i)}>
                <strong>{n.id}</strong>
                <span>{n.titel}</span>
                {i === fertig.vorschlag && <em>Vorschlag</em>}
              </button>
            ))}
          </div>
          <button className="btn primary wide gross" onClick={() => uebernehmen(wahl ?? fertig.vorschlag)} autoFocus>
            Bei {niveaus[wahl ?? fertig.vorschlag].id} starten
          </button>
          <button className="btn wide" onClick={beenden}>Später entscheiden</button>
        </div>
      </div>
    )
  }

  if (!aktuell)
    return (
      <div className="sitzung">
        <p className="muted center">Für den Einstufungstest gibt es noch zu wenige Aufgaben.</p>
        <button className="btn" onClick={beenden}>Zurück</button>
      </div>
    )

  const nr = antworten.length + (ergebnis ? 0 : 1)
  const anteil = (antworten.length) / EINSTUFUNG_AUFGABEN

  return (
    <div className="sitzung">
      <header className="sitzung-kopf">
        <button className="schliessen" aria-label="Test beenden" onClick={() => (antworten.length === 0 ? beenden() : setFrage(true))}>
          ✕
        </button>
        <div className="progress dick" role="progressbar" aria-valuenow={Math.round(anteil * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-bar" style={{ width: `${anteil * 100}%` }} />
        </div>
        <span className="einstufung-zaehler">{Math.min(nr, EINSTUFUNG_AUFGABEN)}/{EINSTUFUNG_AUFGABEN}</span>
      </header>
      <div className="wiederholung-hinweis einstufung-hinweis">🎯 Einstufungstest · Aufgabe auf Niveau {niveaus[aktuell.niveau].id}</div>

      <main className="sitzung-inhalt" key={aktuell.key}>
        <AufgabeAnzeige a={aktuell.aufgabe} hilfe="aus" sprache={sprache} fertig={!!ergebnis} setPruefer={setPruefer} abschliessen={auswerten} />
      </main>

      <footer className={`sitzung-fuss ${ergebnis ? `fb ${ergebnis.status}` : ''}`}>
        <div className="fuss-innen">
          {ergebnis ? (
            <div className="feedback-text" role="status" aria-live="polite">
              <strong>{ergebnis.status === 'richtig' ? '✓ Richtig' : ergebnis.status === 'fast' ? '≈ Fast richtig' : '✗ Nicht ganz'}</strong>
              {ergebnis.hinweis && <span>{ergebnis.hinweis}</span>}
              {ergebnis.status !== 'richtig' && ergebnis.loesung && (
                <span>
                  Richtig: <b lang={sprache}>{ergebnis.loesung}</b>
                </span>
              )}
              {ergebnis.status !== 'richtig' && aktuell.aufgabe.erklaerung && <span className="erklaerung">💡 {aktuell.aufgabe.erklaerung}</span>}
            </div>
          ) : (
            <span className="muted small fuss-tipp">Enter = prüfen · 1–9 = auswählen · Weißt du es nicht? Einfach raten.</span>
          )}
          {ergebnis ? (
            <button className="btn primary gross" onClick={weiter} autoFocus>
              Weiter
            </button>
          ) : (
            <button className="btn primary gross" disabled={!pruefer} onClick={pruefen}>
              Prüfen
            </button>
          )}
        </div>
      </footer>

      {frage && (
        <div className="dialog-hintergrund" role="dialog" aria-modal="true" onClick={() => setFrage(false)}>
          <div className="card dialog" onClick={(e) => e.stopPropagation()}>
            <span className="emoji">{engine.maskottchen}</span>
            <strong>Test abbrechen?</strong>
            <span className="muted small">Noch {EINSTUFUNG_AUFGABEN - antworten.length} Aufgaben. Du kannst den Test später jederzeit neu starten.</span>
            <button className="btn primary" onClick={() => setFrage(false)} autoFocus>Weitermachen</button>
            <button className="btn" onClick={beenden}>Abbrechen</button>
          </div>
        </div>
      )}
    </div>
  )
}
