import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../lib/auth'
import { USERNAME_PATTERN } from '../lib/config'

export function Register() {
  const { register } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const name = username.trim().toLowerCase()
    if (!USERNAME_PATTERN.test(name))
      return setError('Benutzername: 3–20 Zeichen, nur Kleinbuchstaben, Zahlen und _.')
    if (password.length < 8) return setError('Das Passwort muss mindestens 8 Zeichen lang sein.')
    if (password !== password2) return setError('Die Passwörter stimmen nicht überein.')
    setBusy(true)
    setError(await register(name, password, code.trim()))
    setBusy(false)
  }

  return (
    <AuthCard title="Account erstellen">
      <form onSubmit={submit} className="form">
        <label>
          Einladungscode
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" placeholder="z. B. BRAIN-AB12CD" />
        </label>
        <label>
          Benutzername
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>
          Passwort
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </label>
        <label>
          Passwort wiederholen
          <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" required />
        </label>
        <p className="muted small">
          Es wird keine E-Mail-Adresse gespeichert. Merk dir dein Passwort gut – zurücksetzen kann es nur der Admin.
        </p>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Einen Moment…' : 'Account erstellen'}</button>
      </form>
      <p className="muted center">
        Schon einen Account? <Link to="/">Anmelden</Link>
      </p>
    </AuthCard>
  )
}
