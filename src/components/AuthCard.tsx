import type { ReactNode } from 'react'
import { Logo } from './Logo'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <Logo size={72} />
          <h1>BrainGuide</h1>
        </div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
