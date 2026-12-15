import type { ReactNode } from 'react'
import { Logo } from './Logo'
import { HubHintergrund } from './HubHintergrund'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <HubHintergrund variante="rot" />
      <div className="auth-card">
        <div className="auth-brand">
          <div className="maskottchen"><Logo size={80} /></div>
          <h1>BrainGuide</h1>
        </div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
