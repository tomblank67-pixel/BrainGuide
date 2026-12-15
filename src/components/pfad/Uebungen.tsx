// Darstellung aller Übungstypen des Lernpfads. Jede Übung meldet über setPruefer eine Prüffunktion an;
// der „Prüfen“-Knopf (und Enter) in PfadSitzung ruft sie auf. Paare/Neu/Zeichnen/Sprechen schließen selbst ab.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Aufgabe, Option, Zeichen, Wort, Vorgabe as VorgabeTyp } from '../../lib/pfad/typen'
import { pinyinNormal, pinyinOhneToene } from '../../lib/pfad/pinyin'
import { normFremd, normVarianten, ohneRand, vergleicheFremd } from '../../lib/pfad/text'
import { kannVorlesen, kannZuhoeren, vorlesen, zuhoeren } from '../../lib/speech'
import { mische } from '../../lib/pfad/generator'
import { Hanzi, type Hilfe } from './Hanzi'

export type Ergebnis = { status: 'richtig' | 'fast' | 'falsch' | 'neutral'; loesung?: string; hinweis?: string }
export type Pruefer = () => Ergebnis

type Props<T extends Aufgabe['typ']> = {
  a: Extract<Aufgabe, { typ: T }>
  hilfe: Hilfe
  sprache: string
  fertig: boolean
  setPruefer: (p: Pruefer | null) => void
  abschliessen: (e: Ergebnis) => void
}

// ---------- Hilfen ----------

export function AudioKnopf({ text, sprache, gross, auto }: { text: string; sprache: string; gross?: boolean; auto?: boolean }) {
  useEffect(() => {
    if (auto && kannVorlesen) {
      const t = window.setTimeout(() => vorlesen(text, sprache), 250)
      return () => window.clearTimeout(t)
    }
  }, [text, sprache, auto])
  if (!kannVorlesen) return null
  return (
    <span className={`audio-knoepfe ${gross ? 'gross' : ''}`}>
      <button type="button" className="audio-btn" aria-label="Anhören" onClick={() => vorlesen(text, sprache)}>
        🔊
      </button>
      {gross && (
        <button type="button" className="audio-btn langsam" aria-label="Langsam anhören" onClick={() => vorlesen(text, sprache, 0.55)}>
          🐢
        </button>
      )}
    </span>
  )
}

function OptionInhalt({ o, hilfe }: { o: Option; hilfe: Hilfe }) {
  if (!o.zh) return <span>{o.text}</span>
  return <Hanzi zh={{ teile: [o.text], py: o.py ? [o.py] : undefined }} hilfe={hilfe === 'aus' ? 'aus' : hilfe} />
}

/** Fremdsprachentext; "___" wird als Lücke dargestellt (mit der gewählten Antwort gefüllt). */
function FremdText({ text, fuellung, sprache }: { text: string; fuellung?: string | null; sprache: string }) {
  const stuecke = text.split('___')
  return (
    <span className="fremd-text" lang={sprache}>
      {stuecke.map((t, i) => (
        <span key={i}>
          {t}
          {i < stuecke.length - 1 && <span className={`luecke ${fuellung ? 'gefuellt' : ''}`}>{fuellung || '\u2002\u2002\u2002'}</span>}
        </span>
      ))}
    </span>
  )
}

function Vorgabe({ a, hilfe, sprache, fuellung }: { a: { vorgabe?: VorgabeTyp; audio?: string; nurAudio?: boolean }; hilfe: Hilfe; sprache: string; fuellung?: string | null }) {
  if (a.nurAudio && a.audio)
    return (
      <div className="vorgabe hoeren">
        <AudioKnopf text={a.audio} sprache={sprache} gross auto />
      </div>
    )
  if (!a.vorgabe) return null
  return (
    <div className="vorgabe">
      {a.vorgabe.zh && (
        <div className="vorgabe-zh">
          {a.audio && <AudioKnopf text={a.audio} sprache={sprache} auto />}
          <Hanzi zh={a.vorgabe.zh} hilfe={hilfe} gross />
        </div>
      )}
      {a.vorgabe.fremd && (
        <div className="vorgabe-zh">
          {a.audio && <AudioKnopf text={a.audio} sprache={sprache} auto={!a.vorgabe.fremd.includes('___')} />}
          <FremdText text={a.vorgabe.fremd} fuellung={fuellung} sprache={sprache} />
        </div>
      )}
      {a.vorgabe.text && <div className="vorgabe-text">{a.vorgabe.text}</div>}
      {a.vorgabe.unter && <div className="vorgabe-text klein">{a.vorgabe.unter}</div>}
    </div>
  )
}

/** Zahlentasten 1–9 für Auswahl. */
function useZahlenTasten(anzahl: number, waehlen: (i: number) => void, aktiv: boolean) {
  useEffect(() => {
    if (!aktiv) return
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= anzahl) {
        e.preventDefault()
        waehlen(n - 1)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [anzahl, waehlen, aktiv])
}

// ---------- Neues Wort ----------

function Neu({ a, sprache, setPruefer }: Props<'neu'>) {
  const w = a.wort
  useEffect(() => setPruefer(() => ({ status: 'neutral' })), [setPruefer])
  return (
    <div className="neu-karte">
      <span className="neu-label">Neues Wort</span>
      <div className="neu-zh" lang="zh-CN">{w.zh}</div>
      <div className="neu-py">{w.py}</div>
      <AudioKnopf text={w.zh} sprache={sprache} gross auto />
      <div className="neu-de">{w.de}</div>
      {w.hinweis && <div className="neu-hinweis">💡 {w.hinweis}</div>}
    </div>
  )
}

function Vokabel({ a, sprache, setPruefer }: Props<'vokabel'>) {
  const w = a.wort
  useEffect(() => setPruefer(() => ({ status: 'neutral' })), [setPruefer])
  return (
    <div className="neu-karte">
      <span className="neu-label">Neu</span>
      <div className="neu-fremd" lang={sprache}>{w.fremd}</div>
      <AudioKnopf text={w.fremd} sprache={sprache} gross auto />
      <div className="neu-de">{w.de}</div>
      {w.beispiel && (
        <div className="neu-beispiel" lang={sprache}>
          „{w.beispiel}“ <AudioKnopf text={w.beispiel} sprache={sprache} />
        </div>
      )}
      {w.hinweis && <div className="neu-hinweis">💡 {w.hinweis}</div>}
    </div>
  )
}

// ---------- Auswahl (Bedeutung, Töne, Radikale, Lückentext, Hören …) ----------

function Auswahl({ a, hilfe, sprache, fertig, setPruefer }: Props<'auswahl'>) {
  const [gewaehlt, setGewaehlt] = useState<number | null>(null)
  useZahlenTasten(a.optionen.length, setGewaehlt, !fertig)
  useEffect(() => {
    setPruefer(
      gewaehlt === null
        ? null
        : () => ({
            status: gewaehlt === a.richtig ? 'richtig' : 'falsch',
            loesung: a.optionen[a.richtig].text + (a.optionen[a.richtig].py ? ` (${a.optionen[a.richtig].py})` : ''),
          }),
    )
  }, [gewaehlt, a, setPruefer])

  const zhOptionen = a.optionen.every((o) => o.zh)
  const lang = a.optionen.some((o) => o.text.length > 34)
  return (
    <>
      {a.luecke ? (
        <div className="vorgabe">
          <div className="vorgabe-zh">
            {a.audio && <AudioKnopf text={a.audio} sprache={sprache} />}
            <span className="hanzi gross luecken-satz" lang="zh-CN">
              {a.luecke.teile.map((t, i) =>
                t === null ? (
                  <span key={i} className={`luecke ${gewaehlt !== null ? 'gefuellt' : ''}`}>
                    {gewaehlt !== null ? a.optionen[gewaehlt].text : '   '}
                  </span>
                ) : hilfe !== 'aus' && a.luecke!.py?.[i] ? (
                  <ruby key={i} className={hilfe === 'tippen' ? 'py-blass' : ''}>
                    {t}
                    <rt>{a.luecke!.py![i]}</rt>
                  </ruby>
                ) : (
                  <span key={i}>{t}</span>
                ),
              )}
            </span>
          </div>
          <div className="vorgabe-text klein">{a.luecke.de}</div>
        </div>
      ) : (
        <>
          {a.kontext && (
            <div className="lesetext card" lang={sprache}>
              {a.kontext.titel && <strong>{a.kontext.titel}</strong>}
              {a.kontext.text.split(/\n+/).map((absatz, i) => (
                <p key={i}>{absatz}</p>
              ))}
            </div>
          )}
          <Vorgabe a={a} hilfe={hilfe} sprache={sprache} fuellung={gewaehlt !== null ? a.optionen[gewaehlt].text : null} />
        </>
      )}
      <div className={`optionen ${zhOptionen ? 'kacheln-gross' : ''} ${a.optionen.length === 2 && !lang ? 'zwei' : ''}`} role="radiogroup">
        {a.optionen.map((o, i) => {
          const zustand = !fertig ? (i === gewaehlt ? 'gewaehlt' : '') : i === a.richtig ? 'richtig' : i === gewaehlt ? 'falsch' : 'blass'
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={i === gewaehlt}
              className={`option-btn ${zustand}`}
              disabled={fertig}
              onClick={() => setGewaehlt(i)}
            >
              <span className="taste">{i + 1}</span>
              <OptionInhalt o={o} hilfe={hilfe} />
            </button>
          )
        })}
      </div>
    </>
  )
}

// ---------- Paare verbinden ----------

function Paare({ a, hilfe, sprache, abschliessen, fertig }: Props<'paare'>) {
  const links = useMemo(() => mische(a.paare.map((p, i) => ({ ...p.links, i }))), [a])
  const rechts = useMemo(() => mische(a.paare.map((p, i) => ({ ...p.rechts, i }))), [a])
  const [wahlL, setWahlL] = useState<number | null>(null)
  const [wahlR, setWahlR] = useState<number | null>(null)
  const [erledigt, setErledigt] = useState<Set<number>>(new Set())
  const [falsch, setFalsch] = useState<[number, number] | null>(null)
  const fehler = useRef(0)

  useEffect(() => {
    if (wahlL === null || wahlR === null) return
    if (wahlL === wahlR) {
      const neu = new Set(erledigt).add(wahlL)
      setErledigt(neu)
      if (neu.size === a.paare.length)
        window.setTimeout(() => abschliessen({ status: fehler.current > 1 ? 'fast' : 'richtig', hinweis: fehler.current ? `${fehler.current} Fehlversuch${fehler.current > 1 ? 'e' : ''}` : undefined }), 250)
    } else {
      fehler.current++
      setFalsch([wahlL, wahlR])
      window.setTimeout(() => setFalsch(null), 500)
    }
    setWahlL(null)
    setWahlR(null)
  }, [wahlL, wahlR]) // eslint-disable-line react-hooks/exhaustive-deps

  const n = a.paare.length
  useZahlenTasten(
    n * 2,
    (k) => {
      if (k < n) {
        const x = links[k]
        if (!erledigt.has(x.i)) waehleL(x.i, x.text)
      } else {
        const x = rechts[k - n]
        if (x && !erledigt.has(x.i)) setWahlR(x.i)
      }
    },
    !fertig,
  )
  function waehleL(i: number, text: string) {
    setWahlL(i)
    vorlesen(text, sprache)
  }

  const klasse = (i: number, seite: 0 | 1) =>
    erledigt.has(i) ? 'erledigt' : falsch && falsch[seite] === i ? 'falsch wackeln' : (seite === 0 ? wahlL : wahlR) === i ? 'gewaehlt' : ''

  return (
    <div className="paare">
      <div className="paare-spalte">
        {links.map((o, k) => (
          <button key={o.i} type="button" className={`option-btn ${klasse(o.i, 0)}`} disabled={erledigt.has(o.i)} onClick={() => waehleL(o.i, o.text)}>
            <span className="taste">{k + 1}</span>
            <OptionInhalt o={o} hilfe={hilfe} />
          </button>
        ))}
      </div>
      <div className="paare-spalte">
        {rechts.map((o, k) => (
          <button key={o.i} type="button" className={`option-btn ${klasse(o.i, 1)}`} disabled={erledigt.has(o.i)} onClick={() => setWahlR(o.i)}>
            <span className="taste">{((n + k + 1) % 10).toString()}</span>
            <OptionInhalt o={o} hilfe={hilfe} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- Satz bauen / Satzpuzzle ----------

const vergleichDe = (s: string) => s.toLowerCase().replace(/[.,!?;:„“"]/g, '').replace(/\s+/g, ' ').trim()

function Bauen({ a, hilfe, sprache, fertig, setPruefer }: Props<'bauen'>) {
  const [gewaehlt, setGewaehlt] = useState<number[]>([])
  const bank = a.kacheln.map((k, i) => ({ ...k, i }))
  const frei = bank.filter((k) => !gewaehlt.includes(k.i))

  const nehmen = (i: number) => {
    if (fertig) return
    setGewaehlt((g) => [...g, i])
    if (a.richtung !== 'de' && !a.nurAudio) vorlesen(a.kacheln[i].text, sprache)
  }
  const zurueck = (i: number) => !fertig && setGewaehlt((g) => g.filter((x) => x !== i))

  useZahlenTasten(frei.length, (k) => frei[k] && nehmen(frei[k].i), !fertig)
  useEffect(() => {
    if (fertig) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Backspace' && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault()
        setGewaehlt((g) => g.slice(0, -1))
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [fertig])

  useEffect(() => {
    if (!gewaehlt.length) return setPruefer(null)
    const antwort = gewaehlt.map((i) => a.kacheln[i].text)
    setPruefer(() => {
      const ok =
        a.richtung === 'zh'
          ? a.loesungen.some((l) => l.join('') === antwort.join(''))
          : a.richtung === 'fremd'
            ? a.loesungen.some((l) => normFremd(l.join(' ')) === normFremd(antwort.join(' ')))
            : a.loesungen.some((l) => vergleichDe(l.join(' ')) === vergleichDe(antwort.join(' ')))
      return { status: ok ? 'richtig' : 'falsch', loesung: a.anzeige }
    })
  }, [gewaehlt, a, setPruefer])

  const kachel = (k: Option & { i: number }, onClick: () => void) => (
    <button key={k.i} type="button" className={`kachel ${k.zh ? 'zh' : ''}`} onClick={onClick} disabled={fertig} lang={a.richtung === 'fremd' ? sprache : undefined}>
      {k.zh ? <Hanzi zh={{ teile: [k.text], py: k.py ? [k.py] : undefined }} hilfe={hilfe === 'tippen' ? 'aus' : hilfe} /> : k.text}
    </button>
  )

  return (
    <>
      <Vorgabe a={a} hilfe={hilfe} sprache={sprache} />
      <div className="antwort-zeile" aria-label="Deine Antwort">
        {gewaehlt.map((i) => kachel(bank[i], () => zurueck(i)))}
        {!gewaehlt.length && <span className="muted small">Tippe die Wörter in der richtigen Reihenfolge an</span>}
      </div>
      <div className="wortbank">
        {bank.map((k) =>
          gewaehlt.includes(k.i) ? (
            <span key={k.i} className={`kachel platzhalter ${k.zh ? 'zh' : ''}`}>{k.text}</span>
          ) : (
            kachel(k, () => nehmen(k.i))
          ),
        )}
      </div>
    </>
  )
}

// ---------- Freie Eingabe ----------

const ohneKlammern = (s: string) => s.replace(/\([^)]*\)/g, ' ')
const textNormal = (s: string) =>
  ohneKlammern(s).toLowerCase().replace(/[.,!?;:„“"'()…]/g, '').replace(/^(der|die|das|ein|eine|einen|zu|sich) /, '').replace(/\s+/g, ' ').trim()
const zhNormal = (s: string) => s.replace(/[\s.,!?;:。，！？、“”"'…]/g, '')

function abstand(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

export function pruefeEingabe(eingabe: string, a: Extract<Aufgabe, { typ: 'eingabe' }>): Ergebnis {
  const loesung = a.modus === 'zh' ? `${a.antworten[0]}${a.pinyin ? ` (${a.pinyin})` : ''}` : a.antworten[0]
  if (a.modus === 'fremd') {
    // Wer den ganzen Satz tippt (inkl. vorgegebenem Anfang/Ende), wird auch verstanden.
    const vor = a.rahmen?.vor ? normFremd(a.rahmen.vor) : ''
    const nach = a.rahmen?.nach ? normFremd(a.rahmen.nach) : ''
    const ohneRahmen = (x: string) => {
      if (vor && x.startsWith(vor + ' ')) x = x.slice(vor.length + 1)
      if (nach && x.endsWith(' ' + nach)) x = x.slice(0, -nach.length - 1)
      return x
    }
    // alle Lesarten der Eingabe (I'd = I would / I had) prüfen, die beste zählt
    const ergebnisse = normVarianten(eingabe).map((x) => [ohneRahmen(x), vergleicheFremd(ohneRahmen(x), a.antworten)] as const)
    const [, status] = ergebnisse.find(([, r]) => r === 'richtig') ?? ergebnisse.find(([, r]) => r === 'fast') ?? ergebnisse[0]
    // Weitere richtige Lösungen zeigen – aber keine, die nur eine Kurzform derselben sind (I'd = I had).
    const andere = (ohne: string[]) => {
      const gesehen = new Set(ohne.flatMap(normVarianten))
      return a.antworten.filter((x) => {
        const v = normVarianten(x)
        if (v.some((y) => gesehen.has(y))) return false
        v.forEach((y) => gesehen.add(y))
        return true
      })
    }
    const anzeige = a.rahmen ? `${a.rahmen.vor} ${a.antworten[0]} ${a.rahmen.nach}`.trim() : loesung
    const weitere = a.schluessel ? andere(status === 'richtig' ? ergebnisse.map(([x]) => x) : [a.antworten[0]]).slice(0, 2) : []
    if (status === 'richtig') return { status, loesung: anzeige, hinweis: weitere.length ? `Auch richtig: ${weitere.join(' / ')}` : undefined }
    if (status === 'fast') return { status, loesung: anzeige, hinweis: 'Fast – kleiner Tippfehler.' }
    const mehr = weitere.length ? ` (auch richtig: ${weitere.join(' / ')})` : ''
    if (a.schluessel && !normFremd(eingabe).split(' ').some((w) => a.schluessel!.toLowerCase().split(/\s+/).includes(w)))
      return { status, loesung: anzeige + mehr, hinweis: a.rahmen ? `Das Schlüsselwort „${a.schluessel}“ muss unverändert vorkommen.` : `Bilde das Wort aus „${a.schluessel}“.` }
    return { status, loesung: anzeige + mehr }
  }
  if (a.modus === 'pinyin') {
    const e = pinyinNormal(eingabe)
    if (a.antworten.some((x) => pinyinNormal(x) === e)) return { status: 'richtig' }
    if (a.antworten.some((x) => pinyinOhneToene(x) === pinyinOhneToene(eingabe)))
      return { status: 'fast', loesung, hinweis: 'Fast! Die Silben stimmen, aber prüfe die Töne.' }
    return { status: 'falsch', loesung }
  }
  if (a.modus === 'zh') {
    if (/\p{Script=Han}/u.test(eingabe)) {
      if (a.antworten.some((x) => zhNormal(x) === zhNormal(eingabe))) return { status: 'richtig', loesung }
      return { status: 'falsch', loesung }
    }
    const py = a.pinyin ?? ''
    if (pinyinNormal(py) === pinyinNormal(eingabe)) return { status: 'richtig', loesung }
    if (pinyinOhneToene(py) === pinyinOhneToene(eingabe))
      return { status: 'fast', loesung, hinweis: 'Fast! Achte auf die Töne (Ziffern wie ni3 oder Tonzeichen).' }
    return { status: 'falsch', loesung }
  }
  const e = textNormal(eingabe)
  const kandidaten = a.antworten.flatMap((x) => [x, ...ohneKlammern(x).split(/[/,;]/)]).map(textNormal).filter(Boolean)
  if (kandidaten.includes(e)) return { status: 'richtig', loesung }
  if (kandidaten.some((k) => abstand(k, e) <= Math.max(1, Math.floor(k.length / 6))))
    return { status: 'fast', loesung, hinweis: 'Fast – kleiner Tippfehler.' }
  return { status: 'falsch', loesung }
}

function Eingabe({ a, hilfe, sprache, fertig, setPruefer }: Props<'eingabe'>) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  useEffect(() => setPruefer(text.trim() ? () => pruefeEingabe(text, a) : null), [text, a, setPruefer])
  return (
    <>
      <Vorgabe a={a} hilfe={hilfe} sprache={sprache} />
      {a.schluessel && (
        <div className="schluessel">
          <span className="muted small">{a.rahmen ? 'Schlüsselwort (nicht verändern):' : 'Stammwort:'}</span> <strong lang={sprache}>{a.schluessel}</strong>
        </div>
      )}
      {a.rahmen && (a.rahmen.vor || a.rahmen.nach) && (
        <div className="rahmen" lang={sprache}>
          {a.rahmen.vor} <span className="luecke">{text.trim() || '\u2002\u2002\u2002'}</span> {a.rahmen.nach}
        </div>
      )}
      <textarea
        ref={ref}
        className="eingabe-feld"
        lang={a.modus === 'de' ? 'de' : a.modus === 'fremd' ? sprache : 'zh-CN'}
        value={text}
        rows={2}
        readOnly={fertig}
        onChange={(e) => setText(e.target.value)}
        placeholder={a.platzhalter}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      {(a.modus === 'pinyin' || a.modus === 'zh') && <p className="muted small center">Tipp: Töne als Ziffern eingeben – „ni3 hao3“ wird zu „nǐ hǎo“.</p>}
    </>
  )
}

// ---------- Zeichnen ----------

function Zeichnen({ a, setPruefer }: Props<'zeichnen'>) {
  const z = a.zeichen as Zeichen | Wort
  const canvas = useRef<HTMLCanvasElement>(null)
  const [vorlage, setVorlage] = useState(true)
  const [striche, setStriche] = useState(0)
  const malt = useRef(false)
  const letzter = useRef<[number, number] | null>(null)

  useEffect(() => {
    const c = canvas.current!
    const dpr = window.devicePixelRatio || 1
    c.width = c.clientWidth * dpr
    c.height = c.clientHeight * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 9
    ctx.strokeStyle = getComputedStyle(c).color
  }, [])

  useEffect(() => setPruefer(striche > 0 ? () => ({ status: 'neutral', hinweis: 'Vergleiche deine Zeichnung mit der Vorlage.' }) : null), [striche, setPruefer])

  const punkt = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const start = (e: React.PointerEvent) => {
    malt.current = true
    letzter.current = punkt(e)
    canvas.current!.setPointerCapture(e.pointerId)
  }
  const ziehen = (e: React.PointerEvent) => {
    if (!malt.current || !letzter.current) return
    const ctx = canvas.current!.getContext('2d')!
    const p = punkt(e)
    ctx.beginPath()
    ctx.moveTo(...letzter.current)
    ctx.lineTo(...p)
    ctx.stroke()
    letzter.current = p
  }
  const ende = () => {
    if (malt.current) setStriche((s) => s + 1)
    malt.current = false
  }
  const loeschen = () => {
    const c = canvas.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    setStriche(0)
  }

  return (
    <>
      <div className="vorgabe">
        <div className="vorgabe-text">
          Zeichne <strong lang="zh-CN">{z.zh}</strong> · {z.py} · „{z.de}“
        </div>
        {'teile' in z && <div className="muted small">{z.teile.map((t) => `${t.zh} ${t.de}`).join(' + ')}</div>}
      </div>
      <div className="zeichenfeld">
        {vorlage && <span className="zeichen-vorlage" lang="zh-CN">{z.zh}</span>}
        <canvas
          ref={canvas}
          aria-label={`Zeichenfeld für ${z.zh}`}
          onPointerDown={start}
          onPointerMove={ziehen}
          onPointerUp={ende}
          onPointerCancel={ende}
        />
      </div>
      <div className="zeichen-werkzeuge">
        <button type="button" className="btn small" onClick={loeschen}>Löschen</button>
        <button type="button" className="btn small" onClick={() => setVorlage((v) => !v)}>{vorlage ? 'Vorlage ausblenden' : 'Vorlage zeigen'}</button>
      </div>
      <p className="muted small center">Grundregeln der Strichfolge: von oben nach unten, von links nach rechts, waagerecht vor senkrecht.</p>
    </>
  )
}

// ---------- Sprechen ----------

function aehnlichkeit(ziel: string, gehoert: string) {
  // Längste gemeinsame Teilfolge der Zeichen (Chinesisch) bzw. Wörter (lateinische Schrift) im Verhältnis zur Ziellänge.
  const latein = !/\p{Script=Han}/u.test(ziel)
  const a: string[] = latein ? normFremd(ziel).split(' ') : [...zhNormal(ziel)]
  const b: string[] = latein ? normFremd(gehoert).split(' ') : [...zhNormal(gehoert)]
  const d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  return a.length ? d[a.length][b.length] / a.length : 0
}

function Sprechen({ a, hilfe, sprache, abschliessen, fertig }: Props<'sprechen'>) {
  const [zustand, setZustand] = useState<'bereit' | 'hoert' | 'fehler'>('bereit')
  const [gehoert, setGehoert] = useState('')
  const stopp = useRef<() => void>(() => {})
  useEffect(() => () => stopp.current(), [])

  const los = () => {
    setZustand('hoert')
    setGehoert('')
    const { ergebnis, stopp: s } = zuhoeren(sprache)
    stopp.current = s
    ergebnis.then(
      (alternativen) => {
        setZustand('bereit')
        if (!alternativen.length) return setGehoert('(nichts verstanden – nochmal versuchen)')
        const besten = alternativen.map((t) => [t, aehnlichkeit(a.ziel, t)] as const).sort((x, y) => y[1] - x[1])[0]
        setGehoert(besten[0])
        if (besten[1] >= 0.75) abschliessen({ status: 'richtig', hinweis: `Verstanden: „${besten[0]}“` })
        else if (besten[1] >= 0.45) abschliessen({ status: 'fast', hinweis: `Verstanden: „${besten[0]}“ – fast!`, loesung: a.ziel })
      },
      () => setZustand('fehler'),
    )
  }

  return (
    <>
      <div className="vorgabe">
        <div className="vorgabe-zh">
          <AudioKnopf text={a.ziel} sprache={sprache} />
          {a.zh ? <Hanzi zh={a.zh} hilfe={hilfe === 'aus' ? 'tippen' : hilfe} gross /> : <span className="fremd-text" lang={sprache}>{a.text}</span>}
        </div>
        <div className="vorgabe-text klein">{a.de}</div>
      </div>
      {kannZuhoeren && zustand !== 'fehler' ? (
        <div className="sprechen">
          <button type="button" className={`mikro ${zustand === 'hoert' ? 'aktiv' : ''}`} onClick={zustand === 'hoert' ? () => stopp.current() : los} disabled={fertig}>
            🎤
          </button>
          <span className="muted small">{zustand === 'hoert' ? 'Ich höre zu …' : 'Antippen und den Satz laut sprechen'}</span>
          {gehoert && <span className="gehoert" lang={sprache}>{gehoert}</span>}
        </div>
      ) : (
        <div className="sprechen">
          <span className="muted small center">
            {zustand === 'fehler'
              ? 'Das Mikrofon ist nicht verfügbar (Berechtigung?).'
              : 'Dein Browser unterstützt keine Spracherkennung.'}{' '}
            Sprich den Satz trotzdem laut nach und vergleiche mit der Audioaufnahme.
          </span>
        </div>
      )}
      {!fertig && (
        <button type="button" className="btn ueberspringen" onClick={() => abschliessen({ status: 'neutral', hinweis: 'Selbst gesprochen – gut so!' })}>
          {kannZuhoeren && zustand !== 'fehler' ? 'Gerade nicht sprechen' : 'Laut nachgesprochen ✓'}
        </button>
      )}
    </>
  )
}

// ---------- Fehler finden & korrigieren ----------

function FehlerFinden({ a, sprache, fertig, setPruefer }: Props<'fehler'>) {
  const [wahl, setWahl] = useState<[number, number] | null>(null)
  const [text, setText] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const [von, bis] = a.fehler

  const waehlen = (i: number) => {
    if (fertig) return
    // Tippt man in den fehlerhaften Bereich, wird er ganz markiert (mehrteilige Fehler wie „since three years“).
    const bereich: [number, number] = i >= von && i <= bis ? [von, bis] : [i, i]
    setWahl(bereich)
    setText(a.teile.slice(bereich[0], bereich[1] + 1).map(ohneRand).join(' '))
    window.setTimeout(() => ref.current?.focus({ preventScroll: true }), 30)
  }
  useZahlenTasten(Math.min(9, a.teile.length), waehlen, !fertig && !wahl)

  useEffect(() => {
    if (!wahl || !text.trim()) return setPruefer(null)
    setPruefer(() => {
      if (wahl[0] !== von || wahl[1] !== bis) return { status: 'falsch', loesung: a.anzeige, hinweis: 'Der Fehler steckt an einer anderen Stelle.' }
      const status = vergleicheFremd(text, a.korrektur)
      if (status === 'falsch') return { status, loesung: a.anzeige, hinweis: 'Die Stelle stimmt, aber die Korrektur noch nicht.' }
      return { status, loesung: a.anzeige, hinweis: status === 'fast' ? 'Fast – kleiner Tippfehler.' : undefined }
    })
  }, [wahl, text, a, von, bis, setPruefer])

  return (
    <>
      <div className="fehler-satz" lang={sprache}>
        {a.teile.map((t, i) => {
          const markiert = wahl && i >= wahl[0] && i <= wahl[1]
          const zustand = fertig ? (i >= von && i <= bis ? 'falsch-wort' : markiert ? 'markiert' : '') : markiert ? 'markiert' : ''
          return (
            <button key={i} type="button" className={`fehler-wort ${zustand}`} onClick={() => waehlen(i)} disabled={fertig}>
              {t}
            </button>
          )
        })}
      </div>
      {wahl ? (
        <div className="fehler-korrektur">
          <label className="muted small" htmlFor="korrektur">Ersetze „{a.teile.slice(wahl[0], wahl[1] + 1).map(ohneRand).join(' ')}“ durch:</label>
          <input
            id="korrektur"
            ref={ref}
            className="eingabe-feld"
            lang={sprache}
            value={text}
            readOnly={fertig}
            onChange={(e) => setText(e.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
        </div>
      ) : (
        <p className="muted small center">Tippe auf das falsche Wort (oder die falsche Wortgruppe).</p>
      )}
    </>
  )
}

// ---------- Verteiler ----------

export function AufgabeAnzeige(p: Omit<Props<Aufgabe['typ']>, 'a'> & { a: Aufgabe }) {
  const titel =
    p.a.typ === 'neu' || p.a.typ === 'vokabel' ? '' : p.a.typ === 'zeichnen' ? 'Zeichne das Zeichen nach' : p.a.typ === 'sprechen' ? 'Sprich diesen Satz' : p.a.titel
  return (
    <div className="aufgabe">
      {titel && <h2 className="aufgabe-titel">{titel}</h2>}
      {p.a.typ === 'neu' && <Neu {...(p as Props<'neu'>)} />}
      {p.a.typ === 'vokabel' && <Vokabel {...(p as Props<'vokabel'>)} />}
      {p.a.typ === 'fehler' && <FehlerFinden {...(p as Props<'fehler'>)} />}
      {p.a.typ === 'auswahl' && <Auswahl {...(p as Props<'auswahl'>)} />}
      {p.a.typ === 'paare' && <Paare {...(p as Props<'paare'>)} />}
      {p.a.typ === 'bauen' && <Bauen {...(p as Props<'bauen'>)} />}
      {p.a.typ === 'eingabe' && <Eingabe {...(p as Props<'eingabe'>)} />}
      {p.a.typ === 'zeichnen' && <Zeichnen {...(p as Props<'zeichnen'>)} />}
      {p.a.typ === 'sprechen' && <Sprechen {...(p as Props<'sprechen'>)} />}
    </div>
  )
}
