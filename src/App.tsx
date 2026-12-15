import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { isConfigured } from './lib/config'
import { Layout } from './components/Layout'
import { Logo } from './components/Logo'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { Home } from './pages/Home'
import { Entdecken } from './pages/Entdecken'
import { LernfeldSeite } from './pages/LernfeldSeite'
import { Einstellungen } from './pages/Einstellungen'
import { KursSeite } from './pages/KursSeite'
import { LektionSeite } from './pages/LektionSeite'
import { Wiederholen } from './pages/Wiederholen'
import { PfadSitzung } from './pages/PfadSitzung'
import { Kalender } from './pages/Kalender'

function Splash({ text }: { text?: string }) {
  return (
    <div className="auth-page">
      <div className="splash">
        <Logo size={96} />
        {text && <p>{text}</p>}
      </div>
    </div>
  )
}

function AppRoutes() {
  const { loading, session } = useAuth()
  if (loading) return <Splash />

  if (!session)
    return (
      <Routes>
        <Route path="/registrieren" element={<Register />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )

  return (
    <Routes>
      {/* Übungsrunden im Lernpfad laufen im Vollbild ohne Navigation */}
      <Route path="lernfeld/:feld/:kurs/pfad/:knoten" element={<PfadSitzung />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="entdecken" element={<Entdecken />} />
        <Route path="lernfeld/:feld" element={<LernfeldSeite />} />
        <Route path="lernfeld/:feld/:kurs" element={<KursSeite />} />
        <Route path="lernfeld/:feld/:kurs/wiederholen" element={<Wiederholen />} />
        <Route path="lernfeld/:feld/:kurs/:lektion" element={<LektionSeite />} />
        <Route path="kalender" element={<Kalender />} />
        <Route path="einstellungen" element={<Einstellungen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  if (!isConfigured) return <Splash text="BrainGuide ist noch nicht mit Supabase verbunden." />
  return (
    <AuthProvider>
      {/* HashRouter, weil GitHub Pages keine Server-Weiterleitungen für Unterseiten kennt. */}
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AuthProvider>
  )
}
