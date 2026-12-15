// Der Lernpfad als geschwungener Weg mit Einheiten-Bannern und Knoten (erledigt / aktuell / gesperrt).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Kurs } from '../../lib/content'
import type { EinheitBasis, Knoten, PfadEinheit, Pinyinmodus, RohEinheit } from '../../lib/pfad/typen'
import { aktuellerIndex, alleKnoten } from '../../lib/pfad/generator'
import { TAGESZIEL, heute, serie, usePfadStand } from '../../lib/pfad/fortschritt'
import { STIMMEN_NAME, erzeugeEngine, niveauSetzen, stimmeVon } from '../../lib/pfad/engine'
import { EINSTUFUNG_AUFGABEN } from '../../lib/pfad/generator-sprache'
import { Markdown } from '../Markdown'

const ICON: Record<Knoten['art'], string> = {
  lernen: '★',
  saetze: '💬',
  zeichen: '字',
  hoeren: '🎧',
  truhe: '🎁',
  praxis: '🏋️',
  test: '🏆',
  training: '✍️',
}
const BESCHREIBUNG: Record<Knoten['art'], string> = {
  lernen: 'Neue Wörter kennenlernen und üben',
  saetze: 'Sätze bauen, Lückentexte und Satzstellung',
  zeichen: 'Radikale, ähnliche Zeichen, Töne und Nachzeichnen',
  hoeren: 'Hören, Diktat, Töne erkennen und Nachsprechen',
  truhe: 'Eine Belohnung für deinen Fleiß',
  praxis: 'Die Wörter, die dir am schwersten fallen',
  test: 'Prüfe, ob die ganze Einheit sitzt',
  training: 'Kollokationen, Wortbildung, Umformungen, Fehler finden, Register',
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

export function PfadUebersicht({ feld, kurs, einheiten }: { feld: string; kurs: Kurs; einheiten: RohEinheit[] }) {
  const kursKey = `${feld}/${kurs.id}`
  const { stand, speichern, geladen } = usePfadStand(kursKey)
  const engine = useMemo(() => erzeugeEngine(kurs, einheiten), [kurs, einheiten])
  const niveaus = engine.niveaus
  const sprachkurs = engine.profil === 'sprache'
  const [niveauWahl, setNiveauWahl] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const [offen, setOffen] = useState<string | null>(null)
  const [tipps, setTipps] = useState<string | null>(null)
  const [truheAuf, setTruheAuf] = useState<string | null>(null)
  const [meldung, setMeldung] = useState<string | null>(null)
  const aktuellRef = useRef<HTMLDivElement>(null)

  const pfad = useMemo(() => engine.bauePfad(stand.endlos + 1), [engine, stand.endlos])
  const knotenListe = useMemo(() => alleKnoten(pfad), [pfad])
  // Kurse mit Niveaus: Fokus liegt hinter dem zuletzt erledigten Knoten. Lücken davor (z. B. später ergänzte
  // Einheiten) bleiben offen, ohne einen zurückzuwerfen.
  const aktIndex = niveaus
    ? Math.min(knotenListe.length - 1, knotenListe.reduce((m, k, i) => (stand.erledigt[k.id] ? i + 1 : m), 0))
    : aktuellerIndex(pfad, stand.erledigt)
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

  const wortKeys = useMemo(() => (sprachkurs ? new Set(einheiten.flatMap((e) => e.woerter.map((w) => `${e.id}/${w.id}`))) : null), [einheiten, sprachkurs])
  const gelernteWoerter = Object.entries(stand.woerter).filter(([k, w]) => w.r > 0 && (!wortKeys || wortKeys.has(k))).length
  const xpHeute = stand.tage[heute()] ?? 0
  const tageSerie = serie(stand.tage)
  const fortschritt = Math.round((knotenListe.filter((k) => stand.erledigt[k.id] && !k.einheit.startsWith('endlos')).length / Math.max(1, einheiten.reduce((n, e) => n + pfad.find((p) => p.id === e.id)!.knoten.length, 0))) * 100)

  const setPinyin = (p: Pinyinmodus) => speichern((s) => ({ ...s, pinyin: p }))
  const stimme = stimmeVon(engine, stand)
  const pfadUrl = (id: string) => `/lernfeld/${feld}/${kurs.id}/pfad/${id}`
  const waehleNiveau = (id: string) => {
    speichern((s) => niveauSetzen(s, engine, id))
    setNiveauWahl(false)
    setMeldung(`✓ Start bei ${id} – alles darunter ist übersprungen, aber offen.`)
  }

  // Erster Besuch in einem Kurs mit Niveaus: Einstufung anbieten statt bei null anzufangen.
  if (niveaus && !geladen) return <p className="muted">Lädt…</p>
  if (niveaus && (niveauWahl || (!stand.einstufung && !Object.keys(stand.erledigt).length)))
    return (
      <div className="pfad-seite">
        <Link to={`/lernfeld/${feld}`} className="back">← Zurück</Link>
        <section className="card willkommen">
          <span className="pfad-kopf-emoji">{kurs.emoji}</span>
          <h1 className="page-title">{niveauWahl ? 'Niveau wählen' : `Willkommen bei ${kurs.titel}`}</h1>
          <p className="muted">
            Der Kurs ist nach den Niveaus A1 bis C2 gegliedert. Steig direkt auf deinem Niveau ein: Der Einstufungstest
            ({EINSTUFUNG_AUFGABEN} Aufgaben, ca. 5–8 Minuten) passt sich an und schlägt dir ein Startniveau vor.
          </p>
          <button className="btn primary wide gross" onClick={() => navigate(pfadUrl('einstufung'))} autoFocus>
            🎯 Einstufungstest starten
          </button>
          <p className="muted small">
            Oder wähle selbst, wo du anfangen willst. Alles darunter gilt als übersprungen, bleibt aber offen – bereits Gelerntes geht nie verloren.
          </p>
          <div className="niveau-wahl">
            {niveaus.map((n) => (
              <button key={n.id} className="niveau-knopf" onClick={() => waehleNiveau(n.id)}>
                <strong>{n.id}</strong>
                <span>{n.titel}</span>
              </button>
            ))}
          </div>
          {niveauWahl && (
            <button className="btn wide" onClick={() => setNiveauWahl(false)}>Abbrechen</button>
          )}
        </section>
      </div>
    )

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
            <div className="muted small">
              {stand.einstufung ? `Start: ${stand.einstufung.niveau} · ` : ''}
              {fortschritt}% des Kurses · danach geht es endlos weiter
            </div>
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
          {engine.stimmen.length > 1 && (
            <div className="segmented klein" role="group" aria-label="Stimme">
              {engine.stimmen.map((st) => (
                <button key={st} className={stimme === st ? 'active' : ''} aria-pressed={stimme === st} onClick={() => speichern((s) => ({ ...s, stimme: st }))}>
                  {STIMMEN_NAME[st] ?? st}
                </button>
              ))}
            </div>
          )}
          {engine.profil === 'chinesisch' && (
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
          )}
          <Link to={`/lernfeld/${feld}/${kurs.id}/wiederholen`} className="btn small">🃏 Karteikarten</Link>
          {uebenKnoten && (
            <button className="btn small" onClick={() => navigate(pfadUrl(uebenKnoten.id))}>
              🏋️ {sprachkurs ? 'Schwache Stellen' : 'Schwache Wörter'}
            </button>
          )}
          {niveaus && (
            <>
              <button className="btn small" onClick={() => navigate(pfadUrl('einstufung'))}>🎯 Einstufung wiederholen</button>
              <button className="btn small" onClick={() => setNiveauWahl(true)}>Niveau wählen</button>
            </>
          )}
        </div>
      </section>

      <div className="pfad">
        {pfad.map((e, ei) => (
          <div key={e.id} className="einheit-rahmen">
          {niveaus && (ei === 0 || pfad[ei - 1].niveau !== e.niveau) && (
            <NiveauKopf
              e={e}
              pfad={pfad}
              niveaus={niveaus}
              erledigt={stand.erledigt}
              erreicht={knotenListe.indexOf(e.knoten[0]) <= aktIndex}
              springen={ei > 0 && !e.endlos ? () => navigate(pfadUrl(`sprung.${e.id}`)) : undefined}
            />
          )}
          <EinheitAbschnitt
            key={e.id}
            e={e}
            nr={ei + 1}
            gesperrt={e.knoten.every((k) => knotenListe.indexOf(k) > aktIndex)}
            erledigt={e.knoten.every((k) => stand.erledigt[k.id])}
            uebersprungen={e.knoten.every((k) => stand.erledigt[k.id]?.uebersprungen && stand.erledigt[k.id].mal <= 1)}
            tippsOffen={tipps === e.id}
            toggleTipps={() => setTipps(tipps === e.id ? null : e.id)}
            springen={!niveaus && ei > 0 && !e.endlos && e.knoten.every((k) => knotenListe.indexOf(k) > aktIndex) ? () => navigate(pfadUrl(`sprung.${e.id}`)) : undefined}
          >
            {e.knoten.map((k, ki) => {
              const gi = knotenListe.indexOf(k)
              const zustand = stand.erledigt[k.id] ? 'erledigt' : gi === aktIndex ? 'aktuell' : gi < aktIndex ? (niveaus ? 'frei' : 'erledigt') : 'gesperrt'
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
                    {stand.erledigt[k.id]?.uebersprungen && stand.erledigt[k.id].mal <= 1 && <span className="knoten-skip" title="Übersprungen">»</span>}
                    {zustand === 'aktuell' && <span className="puls" aria-hidden />}
                  </button>
                  {stand.erledigt[k.id]?.mal > 1 && <span className="knoten-krone" title={`${stand.erledigt[k.id].mal}× geschafft`}>👑{stand.erledigt[k.id].mal}</span>}
                  {istOffen && (
                    <div className="knoten-popup card" style={{ ['--farbe' as string]: e.farbe }}>
                      <strong>{k.art === 'lernen' ? `Neue Wörter: ${k.titel}` : k.titel}</strong>
                      <span className="small">{sprachkurs && k.art === 'hoeren' ? 'Leseverständnis, Hörverständnis, Diktat und Nachsprechen' : sprachkurs && k.art === 'praxis' ? 'Wörter, Sätze und Aufgaben, bei denen du Fehler gemacht hast' : BESCHREIBUNG[k.art]}</span>
                      {stand.erledigt[k.id]?.uebersprungen && stand.erledigt[k.id].mal <= 1 && <span className="small">» Übersprungen – du kannst es trotzdem üben.</span>}
                      {k.art === 'truhe' ? (
                        zustand === 'erledigt' ? (
                          <span className="small">Bereits geöffnet ✨</span>
                        ) : (
                          <button className="btn popup-btn" onClick={() => oeffneTruhe(k)}>Truhe öffnen · +15 XP</button>
                        )
                      ) : (
                        <button className="btn popup-btn" autoFocus onClick={() => navigate(`/lernfeld/${feld}/${kurs.id}/pfad/${k.id}`)}>
                          {zustand === 'erledigt' ? (stand.erledigt[k.id]?.uebersprungen && stand.erledigt[k.id].mal <= 1 ? 'Trotzdem üben · +10 XP' : 'Wiederholen · +10 XP') : k.art === 'test' ? 'Meilenstein starten · +20 XP' : 'Starten · +10 XP'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </EinheitAbschnitt>
          </div>
        ))}
        <div className="pfad-ende">
          <span>{sprachkurs ? '🌍' : '🐉'}</span>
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
  uebersprungen,
  tippsOffen,
  toggleTipps,
  springen,
  children,
}: {
  e: PfadEinheit<EinheitBasis>
  nr: number
  gesperrt: boolean
  erledigt: boolean
  uebersprungen?: boolean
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
            {e.endlos ? 'Endlos' : `Einheit ${nr}`} · {e.niveau && !e.endlos ? `Niveau ${e.niveau}` : `Stufe ${Math.min(e.stufe, 9)}`}
            {uebersprungen ? ' · » übersprungen' : erledigt && ' · ✓ geschafft'}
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

function NiveauKopf({
  e,
  pfad,
  niveaus,
  erledigt,
  erreicht,
  springen,
}: {
  e: PfadEinheit<EinheitBasis>
  pfad: PfadEinheit<EinheitBasis>[]
  niveaus: { id: string; titel: string; beschreibung?: string }[]
  erledigt: Record<string, { uebersprungen?: boolean }>
  erreicht: boolean
  springen?: () => void
}) {
  if (e.endlos)
    return (
      <header className="niveau-kopf endlos">
        <span className="niveau-badge">∞</span>
        <div className="grow">
          <strong>Meisterrunden</strong>
          <div className="muted small">Endlos weiter: gemischt, mit Schwerpunkt auf deinen Fehlern.</div>
        </div>
      </header>
    )
  const info = niveaus.find((n) => n.id === e.niveau)
  const knoten = pfad.filter((x) => x.niveau === e.niveau && !x.endlos).flatMap((x) => x.knoten)
  const fertig = knoten.filter((k) => erledigt[k.id]).length
  const alleUebersprungen = fertig === knoten.length && knoten.every((k) => erledigt[k.id]?.uebersprungen)
  return (
    <header className={`niveau-kopf ${erreicht ? '' : 'gesperrt'}`} id={`niveau-${e.niveau}`}>
      <span className="niveau-badge">{e.niveau}</span>
      <div className="grow">
        <strong>{info?.titel ?? e.niveau}</strong>
        <div className="muted small">
          {info?.beschreibung ? `${info.beschreibung} · ` : ''}
          {alleUebersprungen ? 'übersprungen – trotzdem jederzeit offen' : `${Math.round((fertig / Math.max(1, knoten.length)) * 100)}% geschafft`}
        </div>
        <div className="progress"><div className="progress-bar" style={{ width: `${(fertig / Math.max(1, knoten.length)) * 100}%` }} /></div>
      </div>
      {springen && !erreicht && (
        <button className="btn small primary" onClick={springen} title="Kurzer Test (12 Aufgaben) über das Niveau darunter">
          ⏩ Zu {e.niveau} springen
        </button>
      )}
    </header>
  )
}
