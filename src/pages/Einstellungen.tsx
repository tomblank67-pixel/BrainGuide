import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { useTheme, type ThemeChoice } from '../lib/theme'

type Invite = { code: string; max_uses: number; uses: number; note: string | null; created_at: string }

function neuerCode() {
  const zeichen = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return 'BRAIN-' + Array.from(bytes, (b) => zeichen[b % zeichen.length]).join('')
}

function Einladungen() {
  const [invites, setInvites] = useState<Invite[]>([])
  const [notiz, setNotiz] = useState('')

  const laden = () =>
    supabase
      .from('invite_codes')
      .select('code, max_uses, uses, note, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => setInvites(data ?? []))

  useEffect(() => {
    laden()
  }, [])

  const erstellen = async () => {
    await supabase.from('invite_codes').insert({ code: neuerCode(), note: notiz || null })
    setNotiz('')
    laden()
  }
  const loeschen = async (code: string) => {
    await supabase.from('invite_codes').delete().eq('code', code)
    laden()
  }

  return (
    <section className="card settings-section">
      <h2>Einladungscodes</h2>
      <p className="muted small">Jeder Code kann einmal zum Registrieren benutzt werden.</p>
      <div className="inline">
        <input placeholder="Für wen? (optional)" value={notiz} onChange={(e) => setNotiz(e.target.value)} />
        <button className="btn primary" onClick={erstellen}>Code erstellen</button>
      </div>
      <ul className="invites">
        {invites.map((i) => (
          <li key={i.code}>
            <div>
              <code>{i.code}</code>
              <div className="muted small">
                {i.note ? `${i.note} · ` : ''}
                {i.uses >= i.max_uses ? 'benutzt' : 'offen'}
              </div>
            </div>
            <button className="btn small" onClick={() => navigator.clipboard?.writeText(i.code)}>Kopieren</button>
            <button className="btn small" onClick={() => loeschen(i.code)}>Löschen</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Einstellungen() {
  const { profile, signOut } = useAuth()
  const [theme, setTheme] = useTheme()
  const optionen: [ThemeChoice, string][] = [['system', 'Automatisch'], ['light', '☀️ Tag'], ['dark', '🌙 Nacht']]

  return (
    <>
      <h1 className="page-title">Einstellungen</h1>

      <section className="card settings-section">
        <h2>Darstellung</h2>
        <div className="segmented">
          {optionen.map(([wert, label]) => (
            <button key={wert} className={theme === wert ? 'active' : ''} onClick={() => setTheme(wert)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card settings-section">
        <h2>Lernzeit nachtragen</h2>
        <p className="muted small">
          Ohne App gelernt? Im <Link to="/kalender">Kalender</Link> auf den Tag tippen und „＋ Nachtragen“ wählen.
        </p>
      </section>

      {profile?.is_admin && <Einladungen />}

      <section className="card settings-section">
        <h2>Account</h2>
        <p>
          Angemeldet als <strong>{profile?.username ?? '…'}</strong>
          {profile?.is_admin && <span className="badge">Admin</span>}
        </p>
        <button className="btn" onClick={signOut}>Abmelden</button>
      </section>

      <p className="muted small center">BrainGuide v{__APP_VERSION__}</p>
    </>
  )
}
