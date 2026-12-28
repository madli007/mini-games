-- =====================================================================
--  ALU OBRAMBA — nivoji igralcev (urejevalnik → »Objavi«), všečki, prijave, tedenska izmena
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private, private.is_device).
--  Imena tabel in RPC so kot pri Krogli in Motoristu, ker jih bere skupni hub API (hub.publishLevel, listLevels …).
--
--  alu_obramba_custom_levels  — objavljeni nivoji; berejo prijavljeni (skrite samo avtor), avtor briše svoje (razen nivoja
--                               tekočega tedna), objava in posodobitev SAMO prek RPC alu_obramba_publish_level.
--                               width = število vrst, depth = število valov, dev_ms = čas avtorjeve zmage.
--                               plays = igralci, tries = vsi poskusi, wins = igralci z zmago, win_rate od 3 igralcev naprej.
--  alu_obramba_custom_plays   — poskusi in zmaga enega igralca na nivoju
--  alu_obramba_custom_likes, alu_obramba_custom_reports — en zapis na igralca in nivo; 3 prijave nivo skrijejo
--  alu_obramba_weekly         — nivo tedna (level null = ta teden je izmena sestavljena iz semena)
--  Dokaz zmage (data.proof) je posnetek ukazov: strežnik preveri obliko, naprava ga pred objavo in ob ogledu odigra (replay.js).
--  Lestvice: public.game_scores, seed 'custom:<id>' in 'teden:<leto>-<teden>'.
-- =====================================================================

create table if not exists public.alu_obramba_custom_levels (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 40),
  hash        text not null check (hash ~ '^[0-9a-f]{8}$'),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 60000),
  dev_ms      int not null check (dev_ms > 0 and dev_ms < 3600000),
  width       smallint not null check (width between 1 and 7),
  depth       smallint not null check (depth between 1 and 40),
  world       smallint not null check (world between 1 and 5),
  diff        smallint not null check (diff between 1 and 5),
  tags        text[] not null default '{}' check (cardinality(tags) <= 3),
  plays       int not null default 0,
  tries       int not null default 0,
  wins        int not null default 0,
  likes       int not null default 0,
  win_rate    real generated always as (case when plays >= 3 then wins::real / plays::real end) stored,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, hash)
);
create index if not exists alu_obramba_custom_levels_new on public.alu_obramba_custom_levels (created_at desc);
create index if not exists alu_obramba_custom_levels_likes on public.alu_obramba_custom_levels (likes desc, created_at desc);
create index if not exists alu_obramba_custom_levels_hard on public.alu_obramba_custom_levels (win_rate, created_at desc);
alter table public.alu_obramba_custom_levels enable row level security;

create table if not exists public.alu_obramba_custom_plays (
  level_id    uuid not null references public.alu_obramba_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  tries       int not null default 0,
  won         boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists alu_obramba_custom_plays_user on public.alu_obramba_custom_plays (user_id);
alter table public.alu_obramba_custom_plays enable row level security;
drop policy if exists alu_obramba_custom_plays_select on public.alu_obramba_custom_plays;
create policy alu_obramba_custom_plays_select on public.alu_obramba_custom_plays for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.alu_obramba_custom_plays from anon, authenticated;
grant select on table public.alu_obramba_custom_plays to authenticated;

create table if not exists public.alu_obramba_custom_likes (
  level_id    uuid not null references public.alu_obramba_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists alu_obramba_custom_likes_user on public.alu_obramba_custom_likes (user_id);
alter table public.alu_obramba_custom_likes enable row level security;
drop policy if exists alu_obramba_custom_likes_select on public.alu_obramba_custom_likes;
create policy alu_obramba_custom_likes_select on public.alu_obramba_custom_likes for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.alu_obramba_custom_likes from anon, authenticated;
grant select on table public.alu_obramba_custom_likes to authenticated;

create table if not exists public.alu_obramba_custom_reports (
  level_id    uuid not null references public.alu_obramba_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists alu_obramba_custom_reports_user on public.alu_obramba_custom_reports (user_id);
alter table public.alu_obramba_custom_reports enable row level security;
drop policy if exists alu_obramba_custom_reports_select on public.alu_obramba_custom_reports;
create policy alu_obramba_custom_reports_select on public.alu_obramba_custom_reports for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.alu_obramba_custom_reports from anon, authenticated;
grant select on table public.alu_obramba_custom_reports to authenticated;

create table if not exists public.alu_obramba_weekly (
  week   text primary key check (week ~ '^[0-9]{4}-W[0-9]{2}$'),
  level  uuid references public.alu_obramba_custom_levels(id) on delete set null
);
create index if not exists alu_obramba_weekly_level on public.alu_obramba_weekly (level);
alter table public.alu_obramba_weekly enable row level security;
drop policy if exists alu_obramba_weekly_select on public.alu_obramba_weekly;
create policy alu_obramba_weekly_select on public.alu_obramba_weekly for select to authenticated using (true);
revoke all on table public.alu_obramba_weekly from anon, authenticated;
grant select on table public.alu_obramba_weekly to authenticated;

create or replace function private.alu_obramba_week()
returns text language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'Europe/Ljubljana', 'IYYY-"W"IW');
$$;
revoke all on function private.alu_obramba_week() from public, anon;
grant execute on function private.alu_obramba_week() to authenticated;

drop policy if exists alu_obramba_custom_levels_select on public.alu_obramba_custom_levels;
create policy alu_obramba_custom_levels_select on public.alu_obramba_custom_levels for select to authenticated
  using (not hidden or user_id = (select auth.uid()));
drop policy if exists alu_obramba_custom_levels_delete on public.alu_obramba_custom_levels;
create policy alu_obramba_custom_levels_delete on public.alu_obramba_custom_levels for delete to authenticated
  using (user_id = (select auth.uid())
    and not exists (select 1 from public.alu_obramba_weekly w where w.level = alu_obramba_custom_levels.id and w.week = private.alu_obramba_week()));
revoke all on table public.alu_obramba_custom_levels from anon, authenticated;
grant select, delete on table public.alu_obramba_custom_levels to authenticated;

-- Objavi nivo ali posodobi svojega z istim odtisom (ime, opis, oznake). p_replace: moja starejša objava, ki jo nova nadomesti.
-- Napake: not_authenticated, no_profile, device_forbidden, invalid_level, level_too_big, too_many_levels (največ 20 na igralca)
create or replace function private.alu_obramba_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  nm   text := btrim(coalesce(p_name, ''));
  tg   text[];
  nr   int;
  nw   int;
  cnt  int;
  lid  uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;
  if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or char_length(nm) not between 2 and 40
     or coalesce(p_hash, '') !~ '^[0-9a-f]{8}$' or p_dev_ms is null or p_dev_ms < 1000 or p_dev_ms >= 3600000 then raise exception 'invalid_level'; end if;
  if octet_length(p_data::text) > 60000 then raise exception 'level_too_big'; end if;
  -- is distinct from: manjkajoče polje je null in ne sme zdrsniti skozi primerjavo
  if p_data->'v' is distinct from '1'::jsonb or jsonb_typeof(p_data->'rows') is distinct from 'array' or jsonb_typeof(p_data->'waves') is distinct from 'array'
     or jsonb_typeof(p_data->'tags') is distinct from 'array' or coalesce(p_data->>'world', '') !~ '^[1-5]$' or coalesce(p_data->>'diff', '') !~ '^[1-5]$'
     or coalesce(p_data->>'size', '') !~ '^[5-7]$' then raise exception 'invalid_level'; end if;
  -- brez dokaza zmage ni objave
  if jsonb_typeof(p_data->'proof') is distinct from 'object' or jsonb_typeof(p_data->'proof'->'log') is distinct from 'string'
     or char_length(p_data->'proof'->>'log') not between 1 and 40000 or coalesce(p_data->'proof'->>'n', '') !~ '^[1-9][0-9]{0,5}$'
     or coalesce(p_data->'proof'->>'h', '') !~ '^[0-9a-f]{8}$' then raise exception 'invalid_level'; end if;
  nr := jsonb_array_length(p_data->'rows');
  nw := jsonb_array_length(p_data->'waves');
  if nr not between 1 and 7 or nw not between 1 and 40 or jsonb_array_length(p_data->'tags') > 3 then raise exception 'invalid_level'; end if;
  select coalesce(array_agg(left(x, 20)), '{}') into tg from jsonb_array_elements_text(p_data->'tags') x;

  -- dve hkratni objavi istega igralca ne smeta preseči meje 20
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('alu_obramba_custom_levels'), pg_catalog.hashtext(uid::text));
  update public.alu_obramba_custom_levels l set name = nm, data = p_data, dev_ms = p_dev_ms, width = nr, depth = nw, world = (p_data->>'world')::int,
      diff = (p_data->>'diff')::int, tags = tg, updated_at = now()
    where l.user_id = uid and l.hash = p_hash returning l.id into lid;
  if lid is not null then return json_build_object('id', lid, 'updated', true); end if;

  if p_replace is not null then
    delete from public.alu_obramba_custom_levels l where l.id = p_replace and l.user_id = uid and not l.hidden
      and not exists (select 1 from public.alu_obramba_weekly w where w.level = l.id and w.week = private.alu_obramba_week());
  end if;
  select count(*) into cnt from public.alu_obramba_custom_levels l where l.user_id = uid;
  if cnt >= 20 then raise exception 'too_many_levels'; end if;
  insert into public.alu_obramba_custom_levels (user_id, name, hash, data, dev_ms, width, depth, world, diff, tags)
    values (uid, nm, p_hash, p_data, p_dev_ms, nr, nw, (p_data->>'world')::int, (p_data->>'diff')::int, tg) returning id into lid;
  return json_build_object('id', lid, 'updated', false);
end $$;
revoke all on function private.alu_obramba_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function private.alu_obramba_publish_level(text, text, jsonb, int, uuid) to authenticated;
create or replace function public.alu_obramba_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language sql security invoker set search_path = '' as $$
  select private.alu_obramba_publish_level(p_name, p_hash, p_data, p_dev_ms, p_replace);
$$;
revoke all on function public.alu_obramba_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function public.alu_obramba_publish_level(text, text, jsonb, int, uuid) to authenticated;

-- Konec igre: poskus in morebitna zmaga. Avtorjeve igre ne štejejo; največ 200 poskusov na igralca.
create or replace function private.alu_obramba_level_result(p_id uuid, p_won boolean)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  own  uuid;
  old  public.alu_obramba_custom_plays;
  res  json;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;
  select l.user_id into own from public.alu_obramba_custom_levels l where l.id = p_id for update;   -- igre istega nivoja se vpišejo po vrsti
  if own is null then return null; end if;
  if own <> uid then
    select * into old from public.alu_obramba_custom_plays y where y.level_id = p_id and y.user_id = uid;
    if coalesce(old.tries, 0) < 200 then
      insert into public.alu_obramba_custom_plays as y (level_id, user_id, tries, won) values (p_id, uid, 1, coalesce(p_won, false))
      on conflict (level_id, user_id) do update set tries = y.tries + 1, won = y.won or excluded.won;
      update public.alu_obramba_custom_levels l set tries = l.tries + 1,
        plays = l.plays + (case when old.level_id is null then 1 else 0 end),
        wins = l.wins + (case when coalesce(p_won, false) and not coalesce(old.won, false) then 1 else 0 end)
        where l.id = p_id;
    end if;
  end if;
  select json_build_object('plays', l.plays, 'tries', l.tries, 'wins', l.wins) into res from public.alu_obramba_custom_levels l where l.id = p_id;
  return res;
end $$;
revoke all on function private.alu_obramba_level_result(uuid, boolean) from public, anon;
grant execute on function private.alu_obramba_level_result(uuid, boolean) to authenticated;
create or replace function public.alu_obramba_level_result(p_id uuid, p_won boolean)
returns json language sql security invoker set search_path = '' as $$
  select private.alu_obramba_level_result(p_id, p_won);
$$;
revoke all on function public.alu_obramba_level_result(uuid, boolean) from public, anon;
grant execute on function public.alu_obramba_level_result(uuid, boolean) to authenticated;

-- Všeček da/ne (svojega nivoja ni mogoče všečkati). Vrne novo število všečkov.
create or replace function private.alu_obramba_level_like(p_id uuid, p_on boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n   int;
  r   int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;
  if p_on then
    insert into public.alu_obramba_custom_likes (level_id, user_id)
      select l.id, uid from public.alu_obramba_custom_levels l where l.id = p_id and l.user_id <> uid and not l.hidden
    on conflict do nothing;
    get diagnostics n = row_count;
  else
    delete from public.alu_obramba_custom_likes k where k.level_id = p_id and k.user_id = uid;
    get diagnostics n = row_count;
    n := -n;
  end if;
  update public.alu_obramba_custom_levels l set likes = l.likes + n where l.id = p_id returning l.likes into r;
  return r;
end $$;
revoke all on function private.alu_obramba_level_like(uuid, boolean) from public, anon;
grant execute on function private.alu_obramba_level_like(uuid, boolean) to authenticated;
create or replace function public.alu_obramba_level_like(p_id uuid, p_on boolean)
returns int language sql security invoker set search_path = '' as $$
  select private.alu_obramba_level_like(p_id, p_on);
$$;
revoke all on function public.alu_obramba_level_like(uuid, boolean) from public, anon;
grant execute on function public.alu_obramba_level_like(uuid, boolean) to authenticated;

-- Prijava neprimernega nivoja: enkrat na igralca, tretja nivo skrije (spet ga lahko pokaže le skrbnik: update … set hidden = false).
create or replace function private.alu_obramba_level_report(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n   int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;
  insert into public.alu_obramba_custom_reports (level_id, user_id)
    select l.id, uid from public.alu_obramba_custom_levels l where l.id = p_id and l.user_id <> uid
  on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 and (select count(*) from public.alu_obramba_custom_reports r where r.level_id = p_id) >= 3 then
    update public.alu_obramba_custom_levels l set hidden = true where l.id = p_id;
  end if;
  return n > 0;
end $$;
revoke all on function private.alu_obramba_level_report(uuid) from public, anon;
grant execute on function private.alu_obramba_level_report(uuid) to authenticated;
create or replace function public.alu_obramba_level_report(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select private.alu_obramba_level_report(p_id);
$$;
revoke all on function public.alu_obramba_level_report(uuid) from public, anon;
grant execute on function public.alu_obramba_level_report(uuid) to authenticated;

-- Nivo tega tedna (prvi klic v tednu ga izbere in shrani): najbolj všečkan med objavljenimi prejšnji teden (vsaj en všeček).
-- Enako pravilo ima pickWeekly v games/alu-obramba/teden.js (offline).
create or replace function private.alu_obramba_weekly_level()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  wk  text := private.alu_obramba_week();
  t0  timestamp := date_trunc('week', now() at time zone 'Europe/Ljubljana');
  lid uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select w.level into lid from public.alu_obramba_weekly w where w.week = wk;
  if found then return lid; end if;
  select l.id into lid from public.alu_obramba_custom_levels l
    where l.likes > 0 and not l.hidden and l.created_at >= (t0 - interval '7 days') at time zone 'Europe/Ljubljana' and l.created_at < t0 at time zone 'Europe/Ljubljana'
    order by l.likes desc, l.plays desc, l.created_at, l.id limit 1;
  insert into public.alu_obramba_weekly (week, level) values (wk, lid) on conflict (week) do nothing;
  select w.level into lid from public.alu_obramba_weekly w where w.week = wk;
  return lid;
end $$;
revoke all on function private.alu_obramba_weekly_level() from public, anon;
grant execute on function private.alu_obramba_weekly_level() to authenticated;
create or replace function public.alu_obramba_weekly_level()
returns uuid language sql security invoker set search_path = '' as $$
  select private.alu_obramba_weekly_level();
$$;
revoke all on function public.alu_obramba_weekly_level() from public, anon;
grant execute on function public.alu_obramba_weekly_level() to authenticated;
