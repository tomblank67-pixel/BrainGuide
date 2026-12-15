import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { HubHintergrund } from './HubHintergrund'
import { Logo } from './Logo'

const nav = [
  { to: '/', label: 'Start', icon: '🏠', end: true },
  { to: '/entdecken', label: 'Entdecken', icon: '🧭', end: false },
  { to: '/kalender', label: 'Kalender', icon: '📅', end: false },
  { to: '/einstellungen', label: 'Einstellungen', icon: '⚙️', end: false },
]

// Seiten, die das verspielte Hub-Design bekommen. Lernfelder/Kurse/Übungen bleiben ruhig.
const HUB = ['/', '/entdecken', '/kalender', '/einstellungen']

export function Layout() {
  const { pathname } = useLocation()
  const hub = HUB.includes(pathname)
  return (
    <div className={`app ${hub ? 'hub' : ''}`}>
      {hub && <HubHintergrund />}
      <header className="topbar">
        <NavLink to="/" className="brand">
          <Logo size={34} />
          <span>BrainGuide</span>
        </NavLink>
        <nav className="topnav">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="content" key={hub ? pathname : 'lernen'}>
        <Outlet />
      </main>
      <nav className="bottomnav">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <span className="icon">{n.icon}</span>
            <span className="nav-punkt" />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
