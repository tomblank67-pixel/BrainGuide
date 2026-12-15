-- Lernfortschritt pro Karteikarte (Spaced Repetition).
-- "karte" = "<lernfeld>/<kurs>/<lektion>/<karten-id>" aus den Inhaltsdateien.
create table public.karten_fortschritt (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  karte text not null,
  wiederholungen int not null default 0,
  intervall_tage int not null default 0,
  leichtigkeit real not null default 2.5,
  faellig timestamptz not null default now(),
  zuletzt timestamptz not null default now(),
  primary key (user_id, karte)
);
alter table public.karten_fortschritt enable row level security;

create policy "Eigenen Kartenfortschritt verwalten" on public.karten_fortschritt
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.karten_fortschritt to authenticated;
grant all on public.karten_fortschritt to service_role;
