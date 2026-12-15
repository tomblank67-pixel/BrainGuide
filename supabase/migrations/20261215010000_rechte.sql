-- Neue Supabase-Projekte vergeben für neue Tabellen nicht mehr automatisch Rechte an die API-Rollen.
-- Daher hier ausdrücklich. Wer welche Zeilen sieht, regelt weiterhin Row-Level-Security.
grant usage on schema public to anon, authenticated, service_role;

grant all on public.profiles, public.invite_codes, public.user_lernfelder to service_role;

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.invite_codes to authenticated;
grant select, insert, delete on public.user_lernfelder to authenticated;

grant execute on function public.is_admin() to authenticated, service_role;
