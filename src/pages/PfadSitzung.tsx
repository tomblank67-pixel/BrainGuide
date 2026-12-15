// Eine Übungsrunde im Lernpfad (Vollbild): Aufgaben nacheinander, sofortiges Feedback, falsche Aufgaben
// kommen am Ende nochmal, danach eine Zusammenfassung mit XP.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePfadDaten } from '../lib/pfad/daten'
import { usePfadStand, heute, type PfadStand } from '../lib/pfad/fortschritt'
import { alleKnoten } from '../lib/pfad/generator'
import { erzeugeEngine, stimmeVon, type Engine, type Sitzung } from '../lib/pfad/engine'
import type { Aufgabe } from '../lib/pfad/typen'
import { kannVorlesen } from '../lib/speech'
import { AufgabeAnzeige, type Ergebnis, type Pruefer } from '../components/pfad/Uebungen'
import type { Hilfe } from '../components/pfad/Hanzi'
import { useLernzeit } from '../lib/aktivitaet'
import { Einstufung } from '../components/pfad/Einstufung'

export function hilfeFuer(stand: PfadStand, stufe: number): Hilfe {
  if (stand.pinyin === 'immer') return 'zeigen'
  if (stand.pinyin === 'nie') return 'aus'
  return stufe <= 2 ? 'zeigen' : stufe <= 4 ? 'tippen' : 'aus'
}

type Eintrag = { a: Aufgabe; nr: number; wiederholung?: boolean }

export function PfadSitzung() {
  const { feld = '', kurs: kursId = '', knoten: knotenId = '' } = useParams()
  const navigate = useNavigate()
  const { daten, fehler } = usePfadDaten(feld, kursId)
  const { stand, speichern, geladen } = usePfadStand(`${feld}/${kursId}`)
  const zurueck = `/lernfeld/${feld}/${kursId}`

  const engine = useMemo(() => (daten ? erzeugeEngine(daten.kurs, daten.einheiten) : null), [daten])
  const sitzung = useMemo(() => {
    if (!engine || !geladen || knotenId === 'einstufung') return null
    return engine.baueSitzung(knotenId, stand, { audio: kannVorlesen })
    // Nur einmal pro Runde erzeugen, nicht bei jeder Fortschrittsänderung.
  }, [engine, geladen, knotenId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (fehler) return <div className="sitzung"><p className="error">Kurs konnte nicht geladen werden.</p></div>
  if (knotenId === 'einstufung' && engine?.niveaus && geladen)
    return (
      <Einstufung
        engine={engine}
        einheiten={daten!.einheiten}
        feld={feld}
        kursId={kursId}
        stand={stand}
        speichern={speichern}
        beenden={() => navigate(zurueck, { replace: true, state: { von: knotenId } })}
      />
    )
  if (fehler) return <div className="sitzung"><p className="error">Kurs konnte nicht geladen werden.</p></div>
  if (!sitzung) return <div className="sitzung"><p className="muted center">Lädt…</p></div>
  if (!sitzung.aufgaben.length)
    return (
      <div className="sitzung">
        <p className="muted center">Für diese Lektion gibt es noch keine Aufgaben.</p>
        <Link className="btn" to={zurueck}>Zurück</Link>
      </div>
    )
  return (
    <Runde
      key={knotenId}
      knotenId={knotenId}
      sitzung={sitzung}
      engine={engine!}
      sprache={stimmeVon(engine!, stand)}
      feld={feld}
      kursId={kursId}
      stand={stand}
      speichern={speichern}
      beenden={() => navigate(zurueck, { replace: true, state: { von: knotenId } })}
      alleIds={alleKnoten(engine!.bauePfad(stand.endlos + 1)).map((k) => ({ id: k.id, einheit: k.einheit }))}
    />
  )
}

function Runde({
  knotenId,
  sitzung,
  engine,
  sprache,
  stand,
  speichern,
  beenden,
  alleIds,
  feld,
  kursId,
}: {
  feld: string
  kursId: string
  knotenId: string
  sitzung: Sitzung
  engine: Engine
  sprache: string
  stand: PfadStand
  speichern: ReturnType<typeof usePfadStand>['speichern']
  beenden: () => void
  alleIds: { id: string; einheit: string }[]
}) {
  const sprung = knotenId.startsWith('sprung.')
  const test = sprung || sitzung.knoten?.art === 'test'
  const [schlange, setSchlange] = useState<Eintrag[]>(() => sitzung.aufgaben.map((a, nr) => ({ a, nr })))
  const [pos, setPos] = useState(0)
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null)
  const [pruefer, setPrueferState] = useState<Pruefer | null>(null)
  const [fehler, setFehler] = useState(0)
  const [richtig, setRichtig] = useState(0)
  const [serieJetzt, setSerieJetzt] = useState(0)
  const [besteSerie, setBesteSerie] = useState(0)
  const [falscheWoerter, setFalscheWoerter] = useState<string[]>([])
  const [ende, setEnde] = useState<null | { xp: number; bestanden: boolean }>(null)
  const [frage, setFrage] = useState(false)
  const start = useRef(Date.now())
  const wortStats = useRef<Record<string, { r: number; f: number }>>({})
  const lob = useRef(engine.lob[0])
  const maxFehler = sitzung.maxFehler ?? 2
  const { aufgabe: lernAufgabe } = useLernzeit(
    ende
      ? null
      : {
          lernfeld: feld,
          kurs: kursId,
          bereich: sitzung.einheit.id,
          // Alle Runden einer Einheit werden pro Tag zusammengezählt → Titel der Einheit.
          titel: sitzung.einheit.titel,
          art: 'pfad',
        },
  )

  // Ref zusätzlich zum State: Enter direkt nach einer Auswahl soll schon die neue Prüffunktion treffen.
  const prueferRef = useRef<Pruefer | null>(null)
  const setPruefer = useCallback((p: Pruefer | null) => {
    prueferRef.current = p
    setPrueferState(() => p)
  }, [])
  const eintrag = schlange[pos]
  const gesamt = sitzung.aufgaben.length
  const erledigtAnteil = Math.min(1, (pos + (ergebnis ? 1 : 0)) / schlange.length)
  const hilfe = hilfeFuer(stand, sitzung.stufe)

  const auswerten = useCallback(
    (e: Ergebnis) => {
      if (ergebnis || !eintrag) return
      lob.current = engine.lob[Math.floor(Math.random() * engine.lob.length)]
      setErgebnis(e)
      prueferRef.current = null
      setPrueferState(null)
      const ok = e.status !== 'falsch'
      if (e.status !== 'neutral') lernAufgabe(ok)
      for (const w of eintrag.a.woerter) {
        const s = (wortStats.current[w] ??= { r: 0, f: 0 })
        if (ok) s.r++
        else s.f++
      }
      if (e.status === 'neutral') return
      if (ok) {
        setRichtig((r) => r + 1)
        setSerieJetzt((s) => {
          setBesteSerie((b) => Math.max(b, s + 1))
          return s + 1
        })
      } else {
        setFehler((f) => f + 1)
        setSerieJetzt(0)
        setFalscheWoerter((l) => [...new Set([...l, ...eintrag.a.woerter])])
        // Falsch beantwortete Aufgaben kommen am Ende noch einmal (einmalig).
        if (!eintrag.wiederholung) setSchlange((q) => [...q, { ...eintrag, wiederholung: true }])
      }
    },
    [ergebnis, eintrag, lernAufgabe],
  )

  const pruefen = useCallback(() => {
    const pruefer = prueferRef.current
    if (!pruefer || ergebnis) return
    if (eintrag?.a.typ === 'neu' || eintrag?.a.typ === 'vokabel') {
      // Neue Wörter: kein Feedback nötig, direkt weiter.
      if (pos + 1 >= schlange.length) abschliessenRef.current()
      else setPos((p) => p + 1)
      return
    }
    auswerten(pruefer())
  }, [ergebnis, auswerten, eintrag, pos, schlange.length])

  const abschliessen = useCallback(() => {
    const sekunden = Math.round((Date.now() - start.current) / 1000)
    const bestanden = !sprung || fehler <= maxFehler
    const xp = bestanden ? (test ? 20 : 10) + (fehler === 0 ? 5 : 0) + Math.min(5, Math.floor(besteSerie / 5)) : 2
    speichern((s) => {
      const jetzt = new Date().toISOString()
      const woerter = { ...s.woerter }
      for (const [k, v] of Object.entries(wortStats.current)) {
        const alt = woerter[k] ?? { r: 0, f: 0, z: jetzt }
        woerter[k] = { r: alt.r + v.r, f: alt.f + v.f, z: jetzt }
      }
      const erledigt = { ...s.erledigt }
      let einstufung = s.einstufung
      const quote = Math.round((richtig / Math.max(1, richtig + fehler)) * 100)
      if (sprung) {
        if (bestanden) {
          const ziel = knotenId.slice(7)
          const bis = alleIds.findIndex((k) => k.einheit === ziel)
          for (const k of alleIds.slice(0, bis)) erledigt[k.id] ??= { mal: 1, best: quote, zuletzt: jetzt, uebersprungen: true }
          // Kurse mit Niveaus: geschaffter Niveausprung hebt das Startniveau (steuert die Meisterrunden)
          const niveaus = engine.niveaus?.map((n) => n.id) ?? []
          const neu = sitzung.einheit.niveau
          if (neu && niveaus.indexOf(neu) > niveaus.indexOf(s.einstufung?.niveau ?? ''))
            einstufung = { ...s.einstufung, niveau: neu, datum: jetzt }
        }
      } else {
        const alt = erledigt[knotenId]
        erledigt[knotenId] = { mal: (alt?.mal ?? 0) + 1, best: Math.max(alt?.best ?? 0, quote), zuletzt: jetzt }
      }
      // Meisterrunde abgeschlossen → nächste Runde des endlosen Pfads freilegen.
      let endlos = s.endlos
      const m = /^endlos-(\d+)\.test/.exec(knotenId)
      if (m) endlos = Math.max(endlos, Number(m[1]) + 1)
      const tag = heute()
      return { ...s, xp: s.xp + xp, tage: { ...s.tage, [tag]: (s.tage[tag] ?? 0) + xp }, woerter, erledigt, endlos, einstufung }
    })
    void sekunden
    setEnde({ xp, bestanden })
  }, [speichern, knotenId, sprung, test, fehler, richtig, besteSerie, alleIds, maxFehler, engine, sitzung])

  const abschliessenRef = useRef(abschliessen)
  abschliessenRef.current = abschliessen

  const weiter = useCallback(() => {
    if (!ergebnis) return
    setErgebnis(null)
    if (pos + 1 >= schlange.length) abschliessen()
    else setPos((p) => p + 1)
  }, [ergebnis, pos, schlange.length, abschliessen])

  // Enter = prüfen / weiter
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || ende) return
      e.preventDefault()
      if (ergebnis) weiter()
      else pruefen()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [ergebnis, weiter, pruefen, ende])

  if (ende) {
    const quote = Math.round((richtig / Math.max(1, richtig + fehler)) * 100)
    const dauer = Math.max(1, Math.round((Date.now() - start.current) / 60000))
    return (
      <div className="sitzung">
        <div className="zusammenfassung">
          <div className="zf-emoji">{!ende.bestanden ? '💪' : fehler === 0 ? '🏆' : quote >= 80 ? '🎉' : '✅'}</div>
          <h1>
            {!ende.bestanden
              ? 'Knapp daneben!'
              : sprung
                ? 'Sprung geschafft!'
                : test
                  ? 'Meilenstein erreicht!'
                  : fehler === 0
                    ? 'Fehlerfrei!'
                    : 'Lektion geschafft!'}
          </h1>
          <p className="muted">
            {!ende.bestanden
              ? `Für den Sprung sind höchstens ${maxFehler} Fehler erlaubt (du hattest ${fehler}). Lerne die Einheiten Schritt für Schritt – das lohnt sich!`
              : sprung
                ? engine.niveaus
                  ? 'Die Einheiten davor sind als übersprungen markiert – du kannst sie trotzdem jederzeit öffnen.'
                  : 'Die vorherigen Einheiten sind freigeschaltet.'
                : 'Weiter so – jede Runde macht dich sicherer.'}
          </p>
          <div className="zf-werte">
            <div className="zf-wert xp"><span>Gesamt-XP</span><strong>+{ende.xp}</strong></div>
            <div className="zf-wert genau"><span>Genauigkeit</span><strong>{quote}%</strong></div>
            <div className="zf-wert zeit"><span>Zeit</span><strong>{dauer} min</strong></div>
            <div className="zf-wert serie"><span>Beste Serie</span><strong>{besteSerie}</strong></div>
          </div>
          {falscheWoerter.length > 0 && (
            <div className="card zf-fehler">
              <strong>Das üben wir bald nochmal</strong>
              <span className="muted small">
                {engine.profil === 'sprache'
                  ? `${falscheWoerter.length} ${falscheWoerter.length === 1 ? 'Eintrag kommt' : 'Einträge kommen'} bei „Schwache Stellen“ und in den Meisterrunden wieder.`
                  : `${falscheWoerter.length} ${falscheWoerter.length === 1 ? 'Wort kommt' : 'Wörter kommen'} im Knoten „Schwache Wörter üben“ wieder.`}
              </span>
            </div>
          )}
          <button className="btn primary wide gross" onClick={beenden} autoFocus>
            Weiter
          </button>
        </div>
      </div>
    )
  }

  const pruefbar = !!pruefer && !ergebnis
  const selbstAbschliessend = eintrag && ['paare'].includes(eintrag.a.typ)

  return (
    <div className="sitzung">
      <header className="sitzung-kopf">
        <button className="schliessen" aria-label="Lektion beenden" onClick={() => (pos === 0 && !ergebnis ? beenden() : setFrage(true))}>
          ✕
        </button>
        <div className="progress dick" role="progressbar" aria-valuenow={Math.round(erledigtAnteil * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-bar" style={{ width: `${erledigtAnteil * 100}%` }} />
        </div>
        <span className={`combo ${serieJetzt >= 3 ? 'an' : ''}`} title="Richtige Antworten in Folge">
          🔥 {serieJetzt}
        </span>
      </header>

      {eintrag?.wiederholung && <div className="wiederholung-hinweis">↻ Frühere Fehler</div>}

      <main className="sitzung-inhalt" key={`${pos}-${eintrag?.nr}`}>
        {eintrag && (
          <AufgabeAnzeige
            a={eintrag.a}
            hilfe={eintrag.a.typ === 'neu' ? 'zeigen' : engine.profil === 'sprache' ? 'aus' : hilfe}
            sprache={sprache}
            fertig={!!ergebnis}
            setPruefer={setPruefer}
            abschliessen={auswerten}
          />
        )}
      </main>

      <footer className={`sitzung-fuss ${ergebnis ? `fb ${ergebnis.status}` : ''}`}>
        <div className="fuss-innen">
          {ergebnis ? (
            <div className="feedback-text" role="status" aria-live="polite">
              <strong>
                {ergebnis.status === 'richtig'
                  ? `✓ ${lob.current}${serieJetzt >= 3 ? ` · ${serieJetzt} in Folge` : ''}`
                  : ergebnis.status === 'fast'
                    ? '≈ Fast richtig'
                    : ergebnis.status === 'neutral'
                      ? eintrag.a.typ === 'neu' || eintrag.a.typ === 'vokabel' ? '👍 Gemerkt?' : '👍 Gut gemacht'
                      : '✗ Nicht ganz'}
              </strong>
              {ergebnis.hinweis && <span>{ergebnis.hinweis}</span>}
              {ergebnis.status !== 'richtig' && ergebnis.loesung && (
                <span>
                  Richtig: <b lang={sprache}>{ergebnis.loesung}</b>
                </span>
              )}
              {ergebnis.status !== 'richtig' && eintrag.a.erklaerung && <span className="erklaerung">💡 {eintrag.a.erklaerung}</span>}
              {ergebnis.status === 'richtig' && eintrag.a.typ === 'bauen' && eintrag.a.erklaerung && (
                <span className="erklaerung">💡 {eintrag.a.erklaerung}</span>
              )}
            </div>
          ) : (
            <span className="muted small fuss-tipp">{selbstAbschliessend ? 'Tippe auf zusammengehörige Paare' : 'Enter = prüfen · 1–9 = auswählen'}</span>
          )}
          {ergebnis ? (
            <button className="btn primary gross" onClick={weiter} autoFocus>
              Weiter
            </button>
          ) : (
            !selbstAbschliessend && eintrag?.a.typ !== 'sprechen' && (
              <button className="btn primary gross" disabled={!pruefbar} onClick={pruefen}>
                {eintrag?.a.typ === 'neu' || eintrag?.a.typ === 'vokabel' ? 'Weiter' : 'Prüfen'}
              </button>
            )
          )}
        </div>
      </footer>

      {frage && (
        <div className="dialog-hintergrund" role="dialog" aria-modal="true" onClick={() => setFrage(false)}>
          <div className="card dialog" onClick={(e) => e.stopPropagation()}>
            <span className="emoji">{engine.maskottchen}</span>
            <strong>Wirklich aufhören?</strong>
            <span className="muted small">Der Fortschritt dieser Runde geht verloren. Noch {Math.max(0, schlange.length - pos)} von {gesamt} Aufgaben.</span>
            <button className="btn primary" onClick={() => setFrage(false)} autoFocus>Weiterlernen</button>
            <button className="btn" onClick={beenden}>Beenden</button>
          </div>
        </div>
      )}
    </div>
  )
}
