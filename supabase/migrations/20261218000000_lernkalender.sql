-- Lernkalender: Login-Tage und Lernaktivität (Dauer, Aufgaben) pro Tag.

-- Tage, an denen ein Nutzer die App geöffnet hat --------------------------------
create table public.login_tage (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  tag date not null,
  primary key (user_id, tag)
);
alter table public.login_tage enable row level security;
create policy "Eigene Login-Tage verwalten" on public.login_tage
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.login_tage to authenticated;
grant all on public.login_tage to service_role;

-- Lernaktivität: eine Zeile pro Tag + Bereich + Art, Werte werden aufaddiert ----------
-- lernfeld/kurs = IDs aus public/content, bereich = Lektion/Einheit-ID (oder '' für ganzen Kurs),
-- titel = Anzeigename zum Zeitpunkt des Lernens. art 'manuell' = selbst nachgetragen.
create table public.lern_aktivitaet (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  tag date not null,
  lernfeld text not null default '',
  kurs text not null default '',
  bereich text not null default '',
  art text not null check (art in ('lesen', 'karten', 'quiz', 'wiederholen', 'pfad', 'manuell')),
  titel text not null default '',
  sekunden int not null default 0 check (sekunden >= 0),
  aufgaben int not null default 0 check (aufgaben >= 0),
  richtig int not null default 0 check (richtig >= 0),
  notiz text,
  aktualisiert timestamptz not null default now(),
  primary key (user_id, tag, lernfeld, kurs, bereich, art)
);
alter table public.lern_aktivitaet enable row level security;
create policy "Eigene Lernaktivität verwalten" on public.lern_aktivitaet
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.lern_aktivitaet to authenticated;
grant all on public.lern_aktivitaet to service_role;

-- Addiert Lernzeit/Aufgaben auf (wird von der App alle ~30 Sekunden aufgerufen).
create function public.aktivitaet_erfassen(
  p_tag date, p_lernfeld text, p_kurs text, p_bereich text, p_art text, p_titel text,
  p_sekunden int, p_aufgaben int default 0, p_richtig int default 0
) returns void
  language sql security invoker set search_path = '' as $$
  insert into public.lern_aktivitaet as a
    (user_id, tag, lernfeld, kurs, bereich, art, titel, sekunden, aufgaben, richtig)
  values
    (auth.uid(), p_tag, p_lernfeld, p_kurs, p_bereich, p_art, p_titel,
     least(greatest(p_sekunden, 0), 3600), greatest(p_aufgaben, 0), greatest(p_richtig, 0))
  on conflict (user_id, tag, lernfeld, kurs, bereich, art) do update set
    sekunden = a.sekunden + excluded.sekunden,
    aufgaben = a.aufgaben + excluded.aufgaben,
    richtig = a.richtig + excluded.richtig,
    titel = excluded.titel,
    aktualisiert = now()
$$;
revoke execute on function public.aktivitaet_erfassen(date, text, text, text, text, text, int, int, int) from public, anon;
grant execute on function public.aktivitaet_erfassen(date, text, text, text, text, text, int, int, int) to authenticated;
