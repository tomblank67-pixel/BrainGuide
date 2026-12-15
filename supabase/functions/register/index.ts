// BrainGuide · Registrierung mit Benutzername + Einladungscode.
// Läuft als Supabase Edge Function mit service_role-Rechten (Key bleibt auf dem Server).
// Der allererste Account braucht keinen Code und wird automatisch Admin.
import { createClient } from 'npm:@supabase/supabase-js@2'

const EMAIL_DOMAIN = 'users.brainguide.app' // muss zu src/lib/config.ts passen
const USERNAME = /^[a-z0-9_]{3,20}$/

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const antwort = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return antwort(405, { error: 'Nur POST erlaubt.' })

  let body: { username?: string; password?: string; inviteCode?: string }
  try {
    body = await req.json()
  } catch {
    return antwort(400, { error: 'Ungültige Anfrage.' })
  }

  const username = (body.username ?? '').trim().toLowerCase()
  const password = body.password ?? ''
  const inviteCode = (body.inviteCode ?? '').trim().toUpperCase()

  if (!USERNAME.test(username))
    return antwort(400, { error: 'Benutzername: 3–20 Zeichen, nur Kleinbuchstaben, Zahlen und _.' })
  if (password.length < 8) return antwort(400, { error: 'Das Passwort muss mindestens 8 Zeichen lang sein.' })

  // Neue Projekte stellen den Secret Key als JSON in SUPABASE_SECRET_KEYS bereit, ältere als SUPABASE_SERVICE_ROLE_KEY.
  let serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    serviceKey = (keys.default ?? Object.values(keys)[0] ?? serviceKey) as string
  } catch {
    // ignorieren, Fallback auf SUPABASE_SERVICE_ROLE_KEY
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { count, error: countError } = await admin.from('profiles').select('id', { count: 'exact', head: true })
  if (countError) {
    console.error('profiles count', countError)
    return antwort(500, { error: `Datenbank nicht erreichbar (${countError.code ?? ''} ${countError.message})` })
  }
  const ersterAccount = count === 0

  const { data: vorhanden } = await admin.from('profiles').select('id').eq('username', username).maybeSingle()
  if (vorhanden) return antwort(409, { error: 'Dieser Benutzername ist schon vergeben.' })

  if (!ersterAccount) {
    if (!inviteCode) return antwort(400, { error: 'Bitte gib einen Einladungscode ein.' })
    const { data: ok } = await admin.rpc('redeem_invite', { p_code: inviteCode })
    if (!ok) return antwort(400, { error: 'Der Einladungscode ist ungültig oder schon benutzt.' })
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email: `${username}@${EMAIL_DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: { username },
  })

  if (error || !created.user) {
    if (!ersterAccount) await admin.rpc('release_invite', { p_code: inviteCode })
    const msg = error?.message ?? ''
    if (msg.includes('already')) return antwort(409, { error: 'Dieser Benutzername ist schon vergeben.' })
    if (msg.toLowerCase().includes('password')) return antwort(400, { error: 'Das Passwort ist zu schwach.' })
    console.error('createUser', error)
    return antwort(500, { error: `Account konnte nicht erstellt werden (${msg})` })
  }

  const { error: profilError } = await admin
    .from('profiles')
    .insert({ id: created.user.id, username, is_admin: ersterAccount })
  if (profilError) {
    console.error('profile insert', profilError)
    await admin.auth.admin.deleteUser(created.user.id)
    if (!ersterAccount) await admin.rpc('release_invite', { p_code: inviteCode })
    return antwort(500, { error: 'Profil konnte nicht angelegt werden.' })
  }

  return antwort(200, { ok: true, admin: ersterAccount })
})
