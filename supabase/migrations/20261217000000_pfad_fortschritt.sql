-- Fortschritt in Lernpfad-Kursen (z. B. Chinesisch): erledigte Knoten, XP, Wortstärken – als JSON pro Nutzer und Kurs.
-- "kurs" = "<lernfeld>/<kurs>", z. B. "sprachen/chinesisch".
create table public.pfad_fortschritt (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  kurs text not null,
  stand jsonb not null default '{}'::jsonb,
  aktualisiert timestamptz not null default now(),
  primary key (user_id, kurs)
);
alter table public.pfad_fortschritt enable row level security;

create policy "Eigenen Pfadfortschritt verwalten" on public.pfad_fortschritt
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.pfad_fortschritt to authenticated;
grant all on public.pfad_fortschritt to service_role;
