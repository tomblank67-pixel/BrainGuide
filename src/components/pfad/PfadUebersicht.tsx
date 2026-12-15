// Der Lernpfad als geschwungener Weg mit Einheiten-Bannern und Knoten (erledigt / aktuell / gesperrt).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Kurs } from '../../lib/content'
import type { Einheit, Knoten, PfadEinheit, Pinyinmodus } from '../../lib/pfad/typen'
import { aktuellerIndex, alleKnoten, bauePfad } from '../../lib/pfad/generator'
import { TAGESZIEL, heute, serie, usePfadStand } from '../../lib/pfad/fortschritt'
import { Markdown } from '../Markdown'

const ICON: Record<Knoten['art'], string> = {
  lernen: '★',
  saetze: '💬',
  zeichen: '字',
  hoeren: '🎧',
  truhe: '🎁',
  praxis: '🏋️',
  test: '🏆',
}
const BESCHREIBUNG: Record<Knoten['art'], string> = {
  lernen: 'Neue Wörter kennenlernen und üben',
  saetze: 'Sätze bauen, Lückentexte und Satzstellung',
  zeichen: 'Radikale, ähnliche Zeichen, Töne und Nachzeichnen',
  hoeren: 'Hören, Diktat, Töne erkennen und Nachsprechen',
  truhe: 'Eine Belohnung für deinen Fleiß',
  praxis: 'Die Wörter, die dir am schwersten fallen',
  test: 'Prüfe, ob die ganze Einheit sitzt',
}
// Rhythmus des geschwungenen Wegs (horizontaler Versatz in px)
const VERSATZ = [0, 44, 70, 44, 0, -44, -70, -44]

function TagesRing({ wert }: { wert: number }) {
  const anteil = Math.min(1, wert / TAGESZIEL)
  const r = 15
  const u = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 36 36" className="tagesring" aria-hidden>
      <circle cx="18" cy="18" r={r} className="ring-bg" />
      <circle cx="18" cy="18" r={r} className="ring-fg" strokeDasharray={u} strokeDashoffset={u * (1 - anteil)} />
    </svg>
  )
}

export function PfadUebersicht({ feld, kurs, einheiten }: { feld: string; kurs: Kurs; einheiten: Einheit[] }) {
  const kursKey = `${feld}/${kurs.id}`
  const { stand, speichern } = usePfadStand(kursKey)
  const navigate = useNavigate()
  const location = useLocation()
  const [offen, setOffen] = useState<string | null>(null)
  const [tipps, setTipps] = useState<string | null>(null)
  const [truheAuf, setTruheAuf] = useState<string | null>(null)
  const [meldung, setMeldung] = useState<string | null>(null)
  const aktuellRef = useRef<HTMLDivElement>(null)

  const pfad = useMemo(() => bauePfad(einheiten, stand.endlos + 1), [einheiten, stand.endlos])
  const knotenListe = useMemo(() => alleKnoten(pfad), [pfad])
  const aktIndex = aktuellerIndex(pfad, stand.erledigt)
  const aktKnoten = knotenListe[aktIndex]
  // „Üben“-Knopf: letzter freigeschalteter Übungsknoten
  const uebenKnoten = knotenListe.slice(0, aktIndex + 1).filter((k) => k.art === 'praxis').pop()

  useEffect(() => {
    const t = window.setTimeout(() => aktuellRef.current?.scrollIntoView({ block: 'center', behavior: location.state ? 'smooth' : 'auto' }), 80)
    return () => window.clearTimeout(t)
  }, [aktKnoten.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Klick außerhalb oder Escape schließt das Knoten-Popup
  useEffect(() => {
    if (!offen) return
    const klick = (e: MouseEvent) => !(e.target as HTMLElement).closest('.knoten-platz.offen') && setOffen(null)
    const taste = (e: KeyboardEvent) => e.key === 'Escape' && setOffen(null)
    document.addEventListener('click', klick)
    document.addEventListener('keydown', taste)
    return () => {
      document.removeEventListener('click', klick)
      document.removeEventListener('keydown', taste)
    }
  }, [offen])

  useEffect(() => {
    if (!meldung) return
    const t = window.setTimeout(() => setMeldung(null), 2200)
    return () => window.clearTimeout(t)
  }, [meldung])

  const gelernteWoerter = Object.values(stand.woerter).filter((w) => w.r > 0).length
  const xpHeute = stand.tage[heute()] ?? 0
  const tageSerie = serie(stand.tage)
  const fortschritt = Math.round((knotenListe.filter((k) => stand.erledigt[k.id] && !k.einheit.startsWith('endlos')).length / Math.max(1, einheiten.reduce((n, e) => n + pfad.find((p) => p.id === e.id)!.knoten.length, 0))) * 100)

  const setPinyin = (p: Pinyinmodus) => speichern((s) => ({ ...s, pinyin: p }))

  const oeffneTruhe = (k: Knoten) => {
    setTruheAuf(k.id)
    window.setTimeout(() => {
      speichern((s) => ({
        ...s,
        xp: s.xp + 15,
        tage: { ...s.tage, [heute()]: (s.tage[heute()] ?? 0) + 15 },
        erledigt: { ...s.erledigt, [k.id]: { mal: 1, best: 100, zuletzt: new Date().toISOString() } },
      }))
      setMeldung('🎉 +15 XP aus der Schatztruhe!')
      setTruheAuf(null)
      setOffen(null)
    }, 900)
  }

  return (
    <div className="pfad-seite">
      <Link to={`/lernfeld/${feld}`} className="back">← Zurück</Link>

      <section className="pfad-kopf card">
        <div className="pfad-kopf-titel">
          <span className="pfad-kopf-emoji">{kurs.emoji}</span>
          <div className="grow">
            <h1 className="page-title">{kurs.titel}</h1>
            <div className="muted small">{fortschritt}% des Grundkurses · danach geht es endlos weiter</div>
          </div>
        </div>
        <div className="statistik">
          <div className="stat" title="Tage in Folge gelernt">
            <span className={`stat-icon ${tageSerie ? 'an' : ''}`}>🔥</span>
            <strong>{tageSerie}</strong>
            <span>{tageSerie === 1 ? 'Tag' : 'Tage'}</span>
          </div>
          <div className="stat" title="Erfahrungspunkte gesamt">
            <span className="stat-icon">⚡</span>
            <strong>{stand.xp}</strong>
            <span>XP</span>
          </div>
          <div className="stat" title={`Tagesziel: ${TAGESZIEL} XP`}>
            <TagesRing wert={xpHeute} />
            <strong>
              {Math.min(xpHeute, TAGESZIEL)}/{TAGESZIEL}
            </strong>
            <span>heute</span>
          </div>
          <div className="stat" title="Wörter mindestens einmal richtig">
            <span className="stat-icon">📚</span>
            <strong>{gelernteWoerter}</strong>
            <span>Wörter</span>
          </div>
        </div>
        <div className="pfad-werkzeuge">
          <div className="segmented klein" role="group" aria-label="Pinyin anzeigen">
            {(
              [
                ['auto', 'Pinyin: Auto'],
                ['immer', 'Immer'],
                ['nie', 'Aus'],
              ] as [Pinyinmodus, string][]
            ).map(([m, l]) => (
              <button key={m} className={stand.pinyin === m ? 'active' : ''} onClick={() => setPinyin(m)} aria-pressed={stand.pinyin === m}>
                {l}
              </button>
            ))}
          </div>
          <Link to={`/lernfeld/${feld}/${kurs.id}/wiederholen`} className="btn small">🃏 Karteikarten</Link>
          {uebenKnoten && (
            <button className="btn small" onClick={() => navigate(`/lernfeld/${feld}/${kurs.id}/pfad/${uebenKnoten.id}`)}>
              🏋️ Schwache Wörter
            </button>
          )}
        </div>
      </section>

      <div className="pfad">
        {pfad.map((e, ei) => (
          <EinheitAbschnitt
            key={e.id}
            e={e}
            nr={ei + 1}
            gesperrt={e.knoten.every((k) => knotenListe.indexOf(k) > aktIndex)}
            erledigt={e.knoten.every((k) => stand.erledigt[k.id])}
            tippsOffen={tipps === e.id}
            toggleTipps={() => setTipps(tipps === e.id ? null : e.id)}
            springen={ei > 0 && !e.endlos && e.knoten.every((k) => knotenListe.indexOf(k) > aktIndex) ? () => navigate(`/lernfeld/${feld}/${kurs.id}/pfad/sprung.${e.id}`) : undefined}
          >
            {e.knoten.map((k, ki) => {
              const gi = knotenListe.indexOf(k)
              const zustand = stand.erledigt[k.id] ? 'erledigt' : gi === aktIndex ? 'aktuell' : gi < aktIndex ? 'erledigt' : 'gesperrt'
              const x = VERSATZ[(ki + ei * 3) % VERSATZ.length]
              const istOffen = offen === k.id
              return (
                <div key={k.id} className={`knoten-platz ${istOffen ? 'offen' : ''}`} style={{ transform: `translateX(${x}px)` }} ref={gi === aktIndex ? aktuellRef : undefined}>
                  {zustand === 'aktuell' && !istOffen && <div className="start-blase">{stand.erledigt[k.id] ? 'NOCHMAL' : k.art === 'truhe' ? 'ÖFFNEN' : 'START'}</div>}
                  <button
                    className={`knoten ${zustand} art-${k.art} ${truheAuf === k.id ? 'truhe-auf' : ''}`}
                    style={{ ['--farbe' as string]: e.farbe }}
                    aria-label={`${k.titel} – ${zustand}`}
                    aria-expanded={istOffen}
                    onClick={() => {
                      if (zustand === 'gesperrt') {
                        setMeldung('🔒 Schließe zuerst die vorherigen Lektionen ab.')
                        return
                      }
                      setOffen(istOffen ? null : k.id)
                    }}
                  >
                    <span className="knoten-icon">{k.art === 'truhe' && zustand === 'erledigt' ? '✨' : zustand === 'erledigt' && k.art === 'lernen' ? '✓' : ICON[k.art]}</span>
                    {zustand === 'aktuell' && <span className="puls" aria-hidden />}
                  </button>
                  {stand.erledigt[k.id]?.mal > 1 && <span className="knoten-krone" title={`${stand.erledigt[k.id].mal}× geschafft`}>👑{stand.erledigt[k.id].mal}</span>}
                  {istOffen && (
                    <div className="knoten-popup card" style={{ ['--farbe' as string]: e.farbe }}>
                      <strong>{k.art === 'lernen' ? `Neue Wörter: ${k.titel}` : k.titel}</strong>
                      <span className="small">{BESCHREIBUNG[k.art]}</span>
                      {k.art === 'truhe' ? (
                        zustand === 'erledigt' ? (
                          <span className="small">Bereits geöffnet ✨</span>
                        ) : (
                          <button className="btn popup-btn" onClick={() => oeffneTruhe(k)}>Truhe öffnen · +15 XP</button>
                        )
                      ) : (
                        <button className="btn popup-btn" autoFocus onClick={() => navigate(`/lernfeld/${feld}/${kurs.id}/pfad/${k.id}`)}>
                          {zustand === 'erledigt' ? 'Wiederholen · +10 XP' : k.art === 'test' ? 'Meilenstein starten · +20 XP' : 'Starten · +10 XP'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </EinheitAbschnitt>
        ))}
        <div className="pfad-ende">
          <span>🐉</span>
          <strong>Der Pfad geht immer weiter</strong>
          <span className="muted small">Mit jeder geschafften Meisterrunde erscheint eine neue, schwerere Runde. Neue Themen-Einheiten kommen regelmäßig dazu.</span>
        </div>
      </div>

      {meldung && <div className="toast" role="status">{meldung}</div>}
    </div>
  )
}

function EinheitAbschnitt({
  e,
  nr,
  gesperrt,
  erledigt,
  tippsOffen,
  toggleTipps,
  springen,
  children,
}: {
  e: PfadEinheit
  nr: number
  gesperrt: boolean
  erledigt: boolean
  tippsOffen: boolean
  toggleTipps: () => void
  springen?: () => void
  children: React.ReactNode
}) {
  return (
    <section className={`einheit ${gesperrt ? 'gesperrt' : ''}`} style={{ ['--farbe' as string]: e.farbe }}>
      <header className="einheit-banner">
        <div className="grow">
          <div className="einheit-nr">
            {e.endlos ? 'Endlos' : `Einheit ${nr}`} · Stufe {Math.min(e.stufe, 9)}
            {erledigt && ' · ✓ geschafft'}
          </div>
          <h2>
            {e.emoji} {e.titel}
          </h2>
          <p>{e.beschreibung}</p>
        </div>
        <div className="einheit-aktionen">
          {e.tipps && (
            <button className="banner-btn" onClick={toggleTipps} aria-expanded={tippsOffen}>
              📖 Tipps
            </button>
          )}
          {springen && (
            <button className="banner-btn" onClick={springen} title="Kurzer Test: Bestehst du ihn, werden alle Einheiten davor freigeschaltet">
              ⏩ Springen
            </button>
          )}
        </div>
      </header>
      {tippsOffen && e.tipps && (
        <div className="card prose einheit-tipps">
          <Markdown text={e.tipps} />
        </div>
      )}
      <div className="knoten-liste">{children}</div>
    </section>
  )
}
