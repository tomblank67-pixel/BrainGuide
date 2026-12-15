import { useEffect, useMemo, useState } from 'react'
import type { Karte } from '../lib/content'
import { BEWERTUNGEN, istFaellig, ladeStaende, naechsterStand, speichereStand, type Bewertung, type KartenStand } from '../lib/srs'
import { kannVorlesen, vorlesen } from '../lib/speech'

export type SitzungsKarte = { schluessel: string; karte: Karte; sprache?: string }

type Props = {
  karten: SitzungsKarte[]
  /** Präfix für das Laden des Fortschritts, z. B. "sprachen/chinesisch/". */
  praefix: string
  /** true = nur fällige/neue Karten; false = alle Karten üben. */
  nurFaellige?: boolean
  leerText?: string
  /** Wird bei jeder Bewertung aufgerufen (für den Lernkalender). */
  onAntwort?: (richtig: boolean) => void
}

function VorlesenKnopf({ text, sprache }: { text: string; sprache?: string }) {
  if (!kannVorlesen) return null
  return (
    <button
      className="speak"
      aria-label="Vorlesen"
      onClick={(e) => {
        e.stopPropagation()
        vorlesen(text, sprache)
      }}
    >
      🔊
    </button>
  )
}

export function Karteikarten({ karten, praefix, nurFaellige = true, leerText, onAntwort }: Props) {
  const [staende, setStaende] = useState<Map<string, KartenStand> | null>(null)
  const [stapel, setStapel] = useState<SitzungsKarte[]>([])
  const [umgedreht, setUmgedreht] = useState(false)
  const [geschafft, setGeschafft] = useState(0)
  const [modusAlle, setModusAlle] = useState(!nurFaellige)

  useEffect(() => {
    ladeStaende(praefix).then(setStaende)
  }, [praefix])

  const faellige = useMemo(
    () => (staende ? karten.filter((k) => istFaellig(staende.get(k.schluessel))) : []),
    [karten, staende],
  )

  useEffect(() => {
    if (!staende) return
    setStapel(modusAlle ? [...karten] : faellige)
    setGeschafft(0)
    setUmgedreht(false)
  }, [staende, modusAlle]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!staende) return <p className="muted">Lädt…</p>

  const aktuell = stapel[0]
  const gesamt = geschafft + stapel.length

  if (!aktuell)
    return (
      <div className="card empty">
        <span className="emoji">{geschafft ? '🎉' : '✅'}</span>
        <strong>{geschafft ? `Geschafft! ${geschafft} Karten wiederholt.` : leerText ?? 'Gerade ist nichts fällig.'}</strong>
        <span className="muted small">Die nächsten Wiederholungen plant BrainGuide automatisch für dich.</span>
        <button className="btn" onClick={() => (modusAlle ? setStapel([...karten]) : setModusAlle(true))}>
          Trotzdem alle {karten.length} Karten üben
        </button>
      </div>
    )

  const { karte, sprache } = aktuell
  const vorleseSeite = karte.vorlesen === undefined ? 'vorne' : karte.vorlesen

  const bewerten = async (b: Bewertung) => {
    const neu = naechsterStand(staende.get(aktuell.schluessel), aktuell.schluessel, b)
    staende.set(aktuell.schluessel, neu)
    speichereStand(neu)
    onAntwort?.(b > 1)
    setUmgedreht(false)
    // "Nochmal" kommt in dieser Sitzung noch einmal dran.
    setStapel((s) => (b === 1 ? [...s.slice(1), s[0]] : s.slice(1)))
    if (b !== 1) setGeschafft((g) => g + 1)
  }

  return (
    <div className="flashcards">
      <div className="progress">
        <div className="progress-bar" style={{ width: `${(geschafft / Math.max(gesamt, 1)) * 100}%` }} />
      </div>
      <p className="muted small center">
        {geschafft} / {gesamt} {modusAlle ? '· alle Karten' : '· fällig'}
      </p>

      <div className={`flashcard ${umgedreht ? 'flipped' : ''}`} onClick={() => setUmgedreht(true)}>
        <div className="flash-front">
          <span className="big">{karte.vorne}</span>
          {vorleseSeite === 'vorne' && <VorlesenKnopf text={karte.vorne} sprache={sprache} />}
        </div>
        {umgedreht ? (
          <div className="flash-back">
            {karte.aussprache && <div className="aussprache">{karte.aussprache}</div>}
            <div className="answer">
              {karte.hinten}
              {vorleseSeite === 'hinten' && <VorlesenKnopf text={karte.hinten} sprache={sprache} />}
            </div>
            {karte.beispiel && <div className="beispiel">{karte.beispiel}</div>}
            {karte.hinweis && <div className="muted small">💡 {karte.hinweis}</div>}
          </div>
        ) : (
          <div className="muted small tap-hint">Tippen zum Umdrehen</div>
        )}
      </div>

      {umgedreht ? (
        <div className="rating">
          {BEWERTUNGEN.map((b) => (
            <button key={b.wert} className={`btn rate-${b.wert}`} onClick={() => bewerten(b.wert)}>
              {b.label}
            </button>
          ))}
        </div>
      ) : (
        <button className="btn primary wide" onClick={() => setUmgedreht(true)}>
          Antwort zeigen
        </button>
      )}
    </div>
  )
}
