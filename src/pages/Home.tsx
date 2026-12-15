import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { loadKatalog, loadLernfeld, type LernfeldInfo } from '../lib/content'
import { useMeineLernfelder } from '../lib/meineLernfelder'
import { supabase } from '../lib/supabase'
import { tagVon } from '../lib/aktivitaet'
import { Logo } from '../components/Logo'

const SPRUECHE = [
  'Jeder Tag ein kleines Stück – das summiert sich gewaltig.',
  'Dein Gehirn ist ein Muskel. Heute wird trainiert! 💪',
  'Fehler sind Beweise, dass du es versuchst.',
  'Fünf Minuten sind besser als keine.',
  'Wer wiederholt, gewinnt.',
  'Neugier ist der beste Lehrer.',
  'Heute lernen, morgen glänzen. ✨',
  'Kleine Schritte, große Wirkung.',
  'Dein zukünftiges Ich sagt schon mal Danke.',
  'Lernen ist wie Rudern gegen den Strom – aber mit Rückenwind von BrainGuide.',
  'Ein Wort mehr als gestern ist ein Sieg.',
  'Konzentration an, Handy-Ablenkung aus – du schaffst das!',
]

const WOCHE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

function begruessung() {
  const h = new Date().getHours()
  if (h < 5) return 'Nachtschicht'
  if (h < 11) return 'Guten Morgen'
  if (h < 18) return 'Hallo'
  return 'Guten Abend'
}

function addTage(tag: string, n: number) {
  const [j, m, t] = tag.split('-').map(Number)
  return tagVon(new Date(j, m - 1, t + n))
}

type Zeile = { tag: string; sekunden: number; lernfeld: string; kurs: string }

// Lernstatistik für den Startbildschirm: heute, Serie, diese Woche, zuletzt gelernter Kurs.
function useStatistik() {
  const [zeilen, setZeilen] = useState<Zeile[] | null>(null)
  useEffect(() => {
    supabase
      .from('lern_aktivitaet')
      .select('tag, sekunden, lernfeld, kurs')
      .gte('tag', addTage(tagVon(), -60))
      .order('aktualisiert', { ascending: false })
      .then(({ data }) => setZeilen((data ?? []) as Zeile[]))
  }, [])

  return useMemo(() => {
    const heute = tagVon()
    const proTag = new Map<string, number>()
    for (const z of zeilen ?? []) proTag.set(z.tag, (proTag.get(z.tag) ?? 0) + z.sekunden)
    let serie = 0
    for (let t = proTag.get(heute) ? heute : addTage(heute, -1); (proTag.get(t) ?? 0) > 0; t = addTage(t, -1)) serie++
    const wochentag = (new Date().getDay() + 6) % 7
    const montag = addTage(heute, -wochentag)
    const woche = WOCHE.map((_, i) => {
      const t = addTage(montag, i)
      return { tag: t, sekunden: proTag.get(t) ?? 0, heute: t === heute, zukunft: t > heute }
    })
    const letzter = (zeilen ?? []).find((z) => z.kurs)
    return { geladen: zeilen !== null, heuteSek: proTag.get(heute) ?? 0, serie, woche, letzter }
  }, [zeilen])
}

function useKursTitel(lernfeld?: string, kurs?: string) {
  const [titel, setTitel] = useState<{ titel: string; emoji?: string } | null>(null)
  useEffect(() => {
    if (!lernfeld || !kurs) return
    loadLernfeld(lernfeld)
      .then((l) => {
        const k = l.kurse.find((x) => x.id === kurs)
        if (k) setTitel({ titel: k.titel, emoji: k.emoji })
      })
      .catch(() => {})
  }, [lernfeld, kurs])
  return titel
}

export function Home() {
  const { profile } = useAuth()
  const { ids } = useMeineLernfelder()
  const [katalog, setKatalog] = useState<LernfeldInfo[]>([])
  const stats = useStatistik()
  const weiter = useKursTitel(stats.letzter?.lernfeld, stats.letzter?.kurs)

  useEffect(() => {
    loadKatalog().then(setKatalog).catch(() => setKatalog([]))
  }, [])

  const meine = (ids ?? []).map((id) => katalog.find((k) => k.id === id)).filter(Boolean) as LernfeldInfo[]
  const tagIndex = Math.floor(Date.now() / 86_400_000)
  const spruch = SPRUECHE[tagIndex % SPRUECHE.length]
  const heuteMin = Math.round(stats.heuteSek / 60)
  const maxWoche = Math.max(15 * 60, ...stats.woche.map((w) => w.sekunden))

  return (
    <>
      <section className="hero einblenden">
        <div className="hero-glanz" />
        <div className="hero-kopf">
          <div className="maskottchen">
            <Logo size={68} />
          </div>
          <div>
            <p className="hero-gruss">{begruessung()}{profile ? ',' : ''}</p>
            <h1 className="hero-name">{profile?.username ?? 'Lernheld'} 👋</h1>
          </div>
        </div>
        <p className="hero-spruch">„{spruch}“</p>

        <div className="hero-stats">
          <div className="hero-stat">
            <span className={`hero-stat-icon ${stats.serie > 0 ? 'flamme' : ''}`}>🔥</span>
            <strong>{stats.serie}</strong>
            <span>{stats.serie === 1 ? 'Tag Serie' : 'Tage Serie'}</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-icon">⏱️</span>
            <strong>{heuteMin}</strong>
            <span>Min heute</span>
          </div>
          <Link to="/kalender" className="hero-woche" aria-label="Zum Kalender">
            {stats.woche.map((w, i) => (
              <div key={w.tag} className={`woche-tag ${w.heute ? 'heute' : ''} ${w.zukunft ? 'zukunft' : ''}`}>
                <div className="woche-balken">
                  <div className="woche-fuellung" style={{ height: `${Math.min(100, (w.sekunden / maxWoche) * 100)}%` }} />
                </div>
                <span>{WOCHE[i][0]}</span>
              </div>
            ))}
          </Link>
        </div>

        {stats.letzter && weiter && (
          <Link to={`/lernfeld/${stats.letzter.lernfeld}/${stats.letzter.kurs}`} className="hero-weiter">
            <span className="hero-weiter-emoji">{weiter.emoji ?? '📚'}</span>
            <span className="grow">
              <small>Weiterlernen</small>
              <strong>{weiter.titel}</strong>
            </span>
            <span className="hero-weiter-pfeil">→</span>
          </Link>
        )}
      </section>

      <div className="abschnitt-kopf einblenden" style={{ animationDelay: '0.1s' }}>
        <h2>Deine Lernfelder</h2>
        <Link to="/entdecken" className="link-klein">Alle ansehen</Link>
      </div>

      {ids === null ? (
        <p className="muted">Lädt…</p>
      ) : (
        <div className="grid feld-grid">
          {meine.map((f, i) => (
            <Link
              key={f.id}
              to={`/lernfeld/${f.id}`}
              className="feld-kachel einblenden"
              style={{ ['--accent' as string]: f.farbe ?? 'var(--brand)', animationDelay: `${0.15 + i * 0.07}s` }}
            >
              <span className="feld-kachel-deko" />
              <span className="feld-emoji">{f.emoji}</span>
              <strong>{f.titel}</strong>
              <span className="muted small">{f.beschreibung}</span>
              <span className="feld-los">Los geht’s →</span>
            </Link>
          ))}
          <Link
            to="/entdecken"
            className="feld-kachel feld-neu einblenden"
            style={{ animationDelay: `${0.15 + meine.length * 0.07}s` }}
          >
            <span className="feld-plus">＋</span>
            <strong>Lernfeld hinzufügen</strong>
            <span className="muted small">Neue Themen entdecken</span>
          </Link>
        </div>
      )}
    </>
  )
}
