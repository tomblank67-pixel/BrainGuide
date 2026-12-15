// Öffentliche Supabase-Zugangsdaten. Die URL und der anon/publishable Key sind dafür gedacht,
// im Frontend zu stehen – geschützt werden die Daten über Row-Level-Security in der Datenbank.
// NIEMALS den service_role / secret Key hier eintragen!
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || 'https://fbtqsqvkblgofwwpdvva.supabase.co'
export const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Y_Ql3SK2RBOPjpPXCjlRWw_JTpG6D4u'

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

// Benutzer melden sich nur mit Benutzernamen an. Supabase braucht intern eine E-Mail-Adresse,
// daher wird jeder Name auf eine Platzhalter-Adresse abgebildet. Es werden nie Mails verschickt.
export const USERNAME_EMAIL_DOMAIN = 'users.brainguide.app'

export const usernameToEmail = (username: string) =>
  `${username.trim().toLowerCase()}@${USERNAME_EMAIL_DOMAIN}`

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/
