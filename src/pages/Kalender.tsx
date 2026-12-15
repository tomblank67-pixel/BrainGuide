import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { tagVon, type LernArt } from '../lib/aktivitaet'
import { loadKatalog, loadLernfeld, type LernfeldInfo } from '../lib/content'
import { useMeineLernfelder } from '../lib/meineLernfelder'

type Eintrag = {
  tag: string
  lernfeld: string
  kurs: string
  bereich: string
  art: LernArt
  titel: string
  sekunden: number
  aufgaben: number
  richtig: number
  notiz: string | null
}

const WOCHENTAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const ART_ICON: Record<LernArt, string> = { lesen: '📖', karten: '🃏', quiz: '❓', wiederholen: '🔁', pfad: '🧭', manuell: '✍️' }
const ART_TEXT: Record<LernArt, string> = { lesen: 'Gelesen', karten: 'Karteikarten', quiz: 'Quiz', wiederholen: 'Wiederholt', pfad: 'Lernpfad', manuell: 'Nachgetragen' }

export function dauer(sekunden: number) {
  const min = Math.round(sekunden / 60)
  if (sekunden > 0 && min === 0) return '< 1 Min'
  if (min < 60) return `${min} Min`
  return `${Math.floor(min / 60)} Std ${min % 60 ? `${min % 60} Min` : ''}`.trim()
}

const dauerKurz = (sekunden: number) => {
  const min = Math.round(sekunden / 60)
  return min < 60 ? `${min} Min` : `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`
}

const stufe = (sekunden: number) => (sekunden <= 0 ? 0 : sekunden < 15 * 60 ? 1 : sekunden < 30 * 60 ? 2 : sekunden < 60 * 60 ? 3 : 4)

function addTage(tag: string, n: number) {
  const [j, m, t] = tag.split('-').map(Number)
  return tagVon(new Date(j, m - 1, t + n))
}

// Titel von Lernfeldern und Kursen aus den Inhaltsdateien (einmal pro Sitzung laden).
const kursTitelCache = new Map<string, Promise<Record<string, string>>>()
function useTitel(eintraege: Eintrag[]) {
  const [felder, setFelder] = useState<LernfeldInfo[]>([])
  const [kurse, setKurse] = useState<Record<string, string>>({})
  useEffect(() => {
    loadKatalog().then(setFelder).catch(() => {})
  }, [])
  const feldIds = [...new Set(eintraege.map((e) => e.lernfeld).filter(Boolean))].sort().join(',')
  useEffect(() => {
    for (const f of feldIds.split(',').filter(Boolean)) {
      if (!kursTitelCache.has(f))
        kursTitelCache.set(
          f,
          loadLernfeld(f)
            .then((l) => Object.fromEntries(l.kurse.map((k) => [`${f}/${k.id}`, `${k.emoji ?? ''} ${k.titel}`.trim()])))
            .catch(() => ({})),
        )
      kursTitelCache.get(f)!.then((t) => setKurse((alt) => ({ ...alt, ...t })))
    }
  }, [feldIds])
  return { felder, kurse }
}

export function Kalender() {
  const heute = tagVon()
  const [monat, setMonat] = useState(() => heute.slice(0, 7)) // "YYYY-MM"
  const [eintraege, setEintraege] = useState<Eintrag[] | null>(null)
  const [logins, setLogins] = useState<Set<string>>(new Set())
  const [gewaehlt, setGewaehlt] = useState(heute)
  const { felder, kurse } = useTitel(eintraege ?? [])

  // Ein Jahr laden: reicht für Monatsansicht, Serie und Blättern ohne Nachladen.
  const laden = useCallback(async () => {
    const von = addTage(heute, -400)
    const [a, l] = await Promise.all([
      supabase
        .from('lern_aktivitaet')
        .select('tag, lernfeld, kurs, bereich, art, titel, sekunden, aufgaben, richtig, notiz')
        .gte('tag', von)
        .order('aktualisiert'),
      supabase.from('login_tage').select('tag').gte('tag', von),
    ])
    setEintraege((a.data ?? []) as Eintrag[])
    setLogins(new Set((l.data ?? []).map((r) => r.tag as string)))
  }, [heute])

  useEffect(() => {
    laden()
  }, [laden])

  const proTag = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of eintraege ?? []) m.set(e.tag, (m.get(e.tag) ?? 0) + e.sekunden)
    return m
  }, [eintraege])

  const [jahr, mon] = monat.split('-').map(Number)
  const ersterWochentag = (new Date(jahr, mon - 1, 1).getDay() + 6) % 7 // Montag = 0
  const tageImMonat = new Date(jahr, mon, 0).getDate()
  const zellen: (string | null)[] = [
    ...Array<null>(ersterWochentag).fill(null),
    ...Array.from({ length: tageImMonat }, (_, i) => `${monat}-${String(i + 1).padStart(2, '0')}`),
  ]

  const monatsSekunden = [...proTag].filter(([t]) => t.startsWith(monat)).reduce((s, [, v]) => s + v, 0)
  const monatsLerntage = [...proTag].filter(([t, v]) => t.startsWith(monat) && v > 0).length

  // Serie: zusammenhängende Lerntage bis heute (heute darf noch fehlen).
  let serie = 0
  for (let t = proTag.get(heute) ? heute : addTage(heute, -1); (proTag.get(t) ?? 0) > 0; t = addTage(t, -1)) serie++

  const blaettern = (n: number) => {
    const d = new Date(jahr, mon - 1 + n, 1)
    setMonat(tagVon(d).slice(0, 7))
  }
  const monatsName = new Date(jahr, mon - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })

  return (
    <>
      <h1 className="page-title">Kalender</h1>

      <div className="kal-stats">
        <div className="card kal-stat"><span>🔥</span><strong>{serie}</strong><span className="muted small">{serie === 1 ? 'Tag Serie' : 'Tage Serie'}</span></div>
        <div className="card kal-stat"><span>📅</span><strong>{monatsLerntage}</strong><span className="muted small">Lerntage im Monat</span></div>
        <div className="card kal-stat"><span>⏱️</span><strong>{dauerKurz(monatsSekunden)}</strong><span className="muted small">im Monat</span></div>
      </div>

      <div className="card kal">
        <div className="kal-kopf">
          <button className="btn small" onClick={() => blaettern(-1)} aria-label="Vorheriger Monat">‹</button>
          <strong>{monatsName}</strong>
          <button className="btn small" onClick={() => blaettern(1)} aria-label="Nächster Monat" disabled={monat >= heute.slice(0, 7)}>›</button>
        </div>
        <div className="kal-grid">
          {WOCHENTAGE.map((w) => (
            <div key={w} className="kal-wt muted small">{w}</div>
          ))}
          {zellen.map((tag, i) => {
            if (!tag) return <div key={`leer-${i}`} />
            const sek = proTag.get(tag) ?? 0
            const s = stufe(sek)
            const klassen = ['kal-tag', `stufe-${s}`]
            if (!s && logins.has(tag)) klassen.push('eingeloggt')
            if (tag === heute) klassen.push('heute')
            if (tag === gewaehlt) klassen.push('gewaehlt')
            if (tag > heute) klassen.push('zukunft')
            return (
              <button key={tag} className={klassen.join(' ')} onClick={() => tag <= heute && setGewaehlt(tag)}>
                <span className="kal-nr">{Number(tag.slice(8))}</span>
                {sek >= 60 && <span className="kal-min">{Math.round(sek / 60)}′</span>}
              </button>
            )
          })}
        </div>
        <div className="kal-legende muted small">
          <span><i className="kal-punkt eingeloggt" /> eingeloggt</span>
          <span><i className="kal-punkt stufe-1" /><i className="kal-punkt stufe-2" /><i className="kal-punkt stufe-3" /><i className="kal-punkt stufe-4" /> gelernt (mehr = dunkler)</span>
        </div>
      </div>

      {eintraege === null ? (
        <p className="muted">Lädt…</p>
      ) : (
        <TagDetail
          tag={gewaehlt}
          eintraege={eintraege.filter((e) => e.tag === gewaehlt)}
          eingeloggt={logins.has(gewaehlt)}
          felder={felder}
          kurse={kurse}
          neuLaden={laden}
        />
      )}
    </>
  )
}

function TagDetail({
  tag,
  eintraege,
  eingeloggt,
  felder,
  kurse,
  neuLaden,
}: {
  tag: string
  eintraege: Eintrag[]
  eingeloggt: boolean
  felder: LernfeldInfo[]
  kurse: Record<string, string>
  neuLaden: () => void
}) {
  const [formular, setFormular] = useState(false)
  const gesamt = eintraege.reduce((s, e) => s + e.sekunden, 0)
  const datum = new Date(`${tag}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  // Nach Lernfeld → Kurs gruppieren
  const gruppen = new Map<string, Eintrag[]>()
  for (const e of eintraege) {
    const k = `${e.lernfeld}/${e.kurs}`
    gruppen.set(k, [...(gruppen.get(k) ?? []), e])
  }

  const feldTitel = (id: string) => {
    const f = felder.find((x) => x.id === id)
    return f ? `${f.emoji} ${f.titel}` : id || 'Sonstiges'
  }

  const loeschen = async (e: Eintrag) => {
    await supabase.from('lern_aktivitaet').delete().match({ tag: e.tag, lernfeld: e.lernfeld, kurs: e.kurs, bereich: e.bereich, art: e.art })
    neuLaden()
  }

  return (
    <section className="card kal-detail">
      <div className="kal-detail-kopf">
        <div>
          <h2>{datum}</h2>
          <span className="muted small">
            {gesamt > 0 ? `${dauer(gesamt)} gelernt` : eingeloggt ? 'Eingeloggt, aber nicht gelernt' : 'Kein Lerntag'}
          </span>
        </div>
        {!formular && <button className="btn small" onClick={() => setFormular(true)}>＋ Nachtragen</button>}
      </div>

      {formular && <Nachtragen tag={tag} fertig={() => { setFormular(false); neuLaden() }} />}

      {[...gruppen].map(([k, liste]) => {
        const [feld, kurs] = k.split('/')
        const summe = liste.reduce((s, e) => s + e.sekunden, 0)
        return (
          <div key={k} className="kal-gruppe">
            <div className="kal-gruppe-kopf">
              <strong>{kurs ? kurse[k] ?? kurs : feldTitel(feld)}</strong>
              <span className="muted small">{dauer(summe)}</span>
            </div>
            {kurs && <div className="muted small">{feldTitel(feld)}</div>}
            <ul className="kal-liste">
              {liste.map((e) => (
                <li key={`${e.bereich}-${e.art}`}>
                  <span className="kal-icon">{ART_ICON[e.art]}</span>
                  <div className="grow">
                    <div>{e.art === 'manuell' ? e.notiz || 'Selbst gelernt' : e.titel || ART_TEXT[e.art]}</div>
                    <div className="muted small">
                      {ART_TEXT[e.art]}
                      {e.aufgaben > 0 && ` · ${e.richtig}/${e.aufgaben} richtig`}
                    </div>
                  </div>
                  <span className="kal-dauer">{dauer(e.sekunden)}</span>
                  {e.art === 'manuell' && (
                    <button className="btn small" onClick={() => loeschen(e)} aria-label="Eintrag löschen">✕</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

function Nachtragen({ tag, fertig }: { tag: string; fertig: () => void }) {
  const { ids } = useMeineLernfelder()
  const [felder, setFelder] = useState<LernfeldInfo[]>([])
  const [minuten, setMinuten] = useState('30')
  const [feld, setFeld] = useState('')
  const [notiz, setNotiz] = useState('')
  const [fehler, setFehler] = useState<string | null>(null)

  useEffect(() => {
    loadKatalog().then(setFelder).catch(() => {})
  }, [])

  const speichern = async (e: FormEvent) => {
    e.preventDefault()
    const min = Number(minuten)
    if (!Number.isFinite(min) || min <= 0 || min > 24 * 60) return setFehler('Bitte eine Dauer zwischen 1 und 1440 Minuten eingeben.')
    const { error } = await supabase.from('lern_aktivitaet').insert({
      tag,
      lernfeld: feld,
      kurs: '',
      bereich: `m-${Date.now()}`,
      art: 'manuell',
      titel: '',
      sekunden: Math.round(min * 60),
      notiz: notiz.trim() || null,
    })
    if (error) return setFehler('Speichern fehlgeschlagen.')
    fertig()
  }

  const auswahl = felder.filter((f) => ids?.includes(f.id))

  return (
    <form className="form kal-form" onSubmit={speichern}>
      <div className="inline">
        <label className="grow">
          Minuten
          <input type="number" inputMode="numeric" min={1} max={1440} value={minuten} onChange={(e) => setMinuten(e.target.value)} />
        </label>
        <label className="grow">
          Lernfeld
          <select value={feld} onChange={(e) => setFeld(e.target.value)}>
            <option value="">Sonstiges</option>
            {auswahl.map((f) => (
              <option key={f.id} value={f.id}>{f.emoji} {f.titel}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Was hast du gelernt? (optional)
        <input value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="z. B. Vokabeln im Buch wiederholt" />
      </label>
      {fehler && <p className="error">{fehler}</p>}
      <div className="inline">
        <button type="button" className="btn grow" onClick={fertig}>Abbrechen</button>
        <button className="btn primary grow">Speichern</button>
      </div>
    </form>
  )
}
