import { NavLink, Outlet } from 'react-router-dom'
import { Logo } from './Logo'

const nav = [
  { to: '/', label: 'Start', icon: '🏠', end: true },
  { to: '/entdecken', label: 'Entdecken', icon: '🧭', end: false },
  { to: '/kalender', label: 'Kalender', icon: '📅', end: false },
  { to: '/einstellungen', label: 'Einstellungen', icon: '⚙️', end: false },
]

export function Layout() {
  return (
    <div className="app">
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
      <main className="content">
        <Outlet />
      </main>
      <nav className="bottomnav">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <span className="icon">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
