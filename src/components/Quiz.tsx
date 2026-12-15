import { useState, type FormEvent } from 'react'
import type { QuizFrage } from '../lib/content'

const ohneAkzente = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
const normal = (s: string) =>
  s.toLowerCase().trim().replace(/[.,!?;:。，！？、"'„“”«»()]/g, '').replace(/\s+/g, ' ')

/** Ergebnis einer Eingabe: richtig, fast (nur Akzente/Töne falsch) oder falsch. */
function pruefe(eingabe: string, antworten: string[]): 'richtig' | 'fast' | 'falsch' {
  const e = normal(eingabe)
  if (antworten.some((a) => normal(a) === e)) return 'richtig'
  if (antworten.some((a) => ohneAkzente(normal(a)) === ohneAkzente(e))) return 'fast'
  return 'falsch'
}

export function Quiz({ fragen, onAntwort }: { fragen: QuizFrage[]; onAntwort?: (richtig: boolean) => void }) {
  const [index, setIndex] = useState(0)
  const [punkte, setPunkte] = useState(0)
  const [gewaehlt, setGewaehlt] = useState<number | null>(null)
  const [eingabe, setEingabe] = useState('')
  const [ergebnis, setErgebnis] = useState<'richtig' | 'fast' | 'falsch' | null>(null)

  const neuStarten = () => {
    setIndex(0)
    setPunkte(0)
    setGewaehlt(null)
    setEingabe('')
    setErgebnis(null)
  }

  if (index >= fragen.length) {
    const quote = punkte / fragen.length
    return (
      <div className="card empty">
        <span className="emoji">{quote === 1 ? '🏆' : quote >= 0.7 ? '🎉' : '💪'}</span>
        <strong>
          {punkte} von {fragen.length} richtig
        </strong>
        <span className="muted small">{quote === 1 ? 'Perfekt!' : quote >= 0.7 ? 'Stark!' : 'Dranbleiben – Wiederholung macht den Meister.'}</span>
        <button className="btn primary" onClick={neuStarten}>Nochmal</button>
      </div>
    )
  }

  const f = fragen[index]
  const beantwortet = ergebnis !== null

  const weiter = () => {
    setIndex((i) => i + 1)
    setGewaehlt(null)
    setEingabe('')
    setErgebnis(null)
  }

  const waehle = (i: number) => {
    if (beantwortet || f.typ !== 'auswahl') return
    setGewaehlt(i)
    const ok = i === f.richtig
    setErgebnis(ok ? 'richtig' : 'falsch')
    onAntwort?.(ok)
    if (ok) setPunkte((p) => p + 1)
  }

  const abschicken = (e: FormEvent) => {
    e.preventDefault()
    if (beantwortet) return weiter()
    if (f.typ !== 'eingabe' || !eingabe.trim()) return
    const r = pruefe(eingabe, f.antworten)
    setErgebnis(r)
    onAntwort?.(r !== 'falsch')
    if (r !== 'falsch') setPunkte((p) => p + 1)
  }

  return (
    <div className="quiz">
      <div className="progress">
        <div className="progress-bar" style={{ width: `${(index / fragen.length) * 100}%` }} />
      </div>
      <p className="muted small center">
        Frage {index + 1} / {fragen.length}
      </p>
      <div className="card question">
        <strong className="frage">{f.frage}</strong>
      </div>

      {f.typ === 'auswahl' ? (
        <div className="options">
          {f.optionen.map((o, i) => {
            const klasse = !beantwortet ? '' : i === f.richtig ? 'correct' : i === gewaehlt ? 'wrong' : 'dim'
            return (
              <button key={i} className={`btn option ${klasse}`} onClick={() => waehle(i)}>
                {o}
              </button>
            )
          })}
        </div>
      ) : (
        <form onSubmit={abschicken} className="form">
          <input
            value={eingabe}
            onChange={(e) => setEingabe(e.target.value)}
            placeholder="Deine Antwort"
            autoCapitalize="none"
            autoComplete="off"
            readOnly={beantwortet}
            className={ergebnis ? `input-${ergebnis}` : ''}
          />
          {!beantwortet && <button className="btn primary">Prüfen</button>}
        </form>
      )}

      {beantwortet && (
        <div className={`feedback ${ergebnis}`}>
          <strong>
            {ergebnis === 'richtig' ? '✓ Richtig!' : ergebnis === 'fast' ? '≈ Fast – achte auf Akzente/Töne.' : '✗ Leider falsch.'}
          </strong>
          {f.typ === 'eingabe' && ergebnis !== 'richtig' && <div>Richtig: {f.antworten[0]}</div>}
          {f.erklaerung && <div className="muted">{f.erklaerung}</div>}
          <button className="btn primary wide" onClick={weiter}>
            {index + 1 < fragen.length ? 'Weiter' : 'Ergebnis'}
          </button>
        </div>
      )}
    </div>
  )
}
