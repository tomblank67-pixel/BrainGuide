import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'

// Welche Lernfelder ein Nutzer auf seinem Startbildschirm hat.
export function useMeineLernfelder() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [ids, setIds] = useState<string[] | null>(null)

  const reload = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase
      .from('user_lernfelder')
      .select('lernfeld_id')
      .order('added_at')
    setIds((data ?? []).map((r) => r.lernfeld_id as string))
  }, [userId])

  useEffect(() => {
    reload()
  }, [reload])

  const add = async (lernfeldId: string) => {
    await supabase.from('user_lernfelder').insert({ user_id: userId, lernfeld_id: lernfeldId })
    await reload()
  }
  const remove = async (lernfeldId: string) => {
    await supabase.from('user_lernfelder').delete().eq('lernfeld_id', lernfeldId)
    await reload()
  }

  return { ids, add, remove }
}
