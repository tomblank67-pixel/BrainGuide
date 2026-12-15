import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { isConfigured, usernameToEmail } from './config'
import { loginTagMerken } from './aktivitaet'

export type Profile = { id: string; username: string; is_admin: boolean }

type AuthState = {
  loading: boolean
  session: Session | null
  profile: Profile | null
  signIn: (username: string, password: string) => Promise<string | null>
  register: (username: string, password: string, inviteCode: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isConfigured)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    if (!isConfigured) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const userId = session?.user.id
    if (!userId) {
      setProfile(null)
      return
    }
    void loginTagMerken(userId)
    supabase
      .from('profiles')
      .select('id, username, is_admin')
      .eq('id', userId)
      .single()
      .then(({ data }) => setProfile(data))
  }, [session?.user.id])

  const signIn = async (username: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password,
    })
    if (!error) return null
    return error.message.includes('Invalid login')
      ? 'Benutzername oder Passwort falsch.'
      : `Anmeldung fehlgeschlagen: ${error.message}`
  }

  const register = async (username: string, password: string, inviteCode: string) => {
    const { data, error } = await supabase.functions.invoke('register', {
      body: { username, password, inviteCode },
    })
    if (error) {
      // Die Edge Function liefert bei Fehlern eine deutsche Meldung im Feld "error".
      const body = await (error as { context?: Response }).context?.json?.().catch(() => null)
      return body?.error ?? 'Registrierung fehlgeschlagen. Bitte später erneut versuchen.'
    }
    if (data?.error) return data.error as string
    return signIn(username, password)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ loading, session, profile, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth außerhalb von AuthProvider')
  return ctx
}
