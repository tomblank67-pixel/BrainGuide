-- BrainGuide · Phase 1: Profile, Einladungscodes, Lernfelder pro Nutzer

-- Profile (ein Eintrag pro Account) -----------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "Eigenes Profil lesen" on public.profiles
  for select to authenticated using (id = auth.uid());

-- Hilfsfunktion: ist der aktuelle Nutzer Admin?
create function public.is_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- Einladungscodes ------------------------------------------------------------
create table public.invite_codes (
  code text primary key,
  note text,
  max_uses int not null default 1 check (max_uses > 0),
  uses int not null default 0,
  expires_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.invite_codes enable row level security;

create policy "Admins verwalten Einladungen" on public.invite_codes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Code einlösen (nur für die Registrierungs-Funktion mit service_role).
create function public.redeem_invite(p_code text) returns boolean
  language plpgsql security definer set search_path = '' as $$
begin
  update public.invite_codes
     set uses = uses + 1
   where code = upper(trim(p_code))
     and uses < max_uses
     and (expires_at is null or expires_at > now());
  return found;
end $$;

create function public.release_invite(p_code text) returns void
  language sql security definer set search_path = '' as $$
  update public.invite_codes set uses = greatest(uses - 1, 0) where code = upper(trim(p_code))
$$;

revoke execute on function public.redeem_invite(text) from public, anon, authenticated;
revoke execute on function public.release_invite(text) from public, anon, authenticated;
grant execute on function public.redeem_invite(text) to service_role;
grant execute on function public.release_invite(text) to service_role;

-- Lernfelder auf dem Startbildschirm ------------------------------------------
create table public.user_lernfelder (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  lernfeld_id text not null,
  added_at timestamptz not null default now(),
  primary key (user_id, lernfeld_id)
);
alter table public.user_lernfelder enable row level security;

create policy "Eigene Lernfelder verwalten" on public.user_lernfelder
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
