-- =====================================================================
--  ALUMINIJADA — karte igralcev (urejevalnik → »🌍 Objavi«, izbirnik → »Karte igralcev«)
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private, private.is_device).
--  Obstoječih tabel ne spreminja.
--
--  aluminijada_custom_levels — objavljene karte; berejo vsi prijavljeni, avtor sme izbrisati svojo,
--                              objava in posodobitev SAMO prek RPC aluminijada_publish_level.
--  aluminijada_custom_plays  — kdo je karto igral (en zapis na igralca) → števec plays.
--  Zapis karte in njegove meje: games/aluminijada/engine/lastna.js. Strežnik preveri samo obliko in velikost; ali se na karti da
--  igrati, preveri vsaka naprava, ki jo naloži (preveriZapis).
--  Meja 32000 bajtov: igra dovoli 24000 znakov JSON brez presledkov, jsonb::text pa za vsako vejico doda presledek.
-- =====================================================================

create table if not exists public.aluminijada_custom_levels (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 40),
  hash        text not null check (hash ~ '^[0-9a-f]{8}$'),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 32000),
  dev_ms      int not null check (dev_ms > 0 and dev_ms < 600000),
  width       smallint not null check (width in (60, 80, 120)),
  depth       smallint not null check (depth = 36),
  plays       int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, hash)
);
create index if not exists aluminijada_custom_levels_new on public.aluminijada_custom_levels (created_at desc);
create index if not exists aluminijada_custom_levels_popular on public.aluminijada_custom_levels (plays desc, created_at desc);

alter table public.aluminijada_custom_levels enable row level security;
drop policy if exists aluminijada_custom_levels_select on public.aluminijada_custom_levels;
create policy aluminijada_custom_levels_select on public.aluminijada_custom_levels for select to authenticated using (true);
drop policy if exists aluminijada_custom_levels_delete on public.aluminijada_custom_levels;
create policy aluminijada_custom_levels_delete on public.aluminijada_custom_levels for delete to authenticated using (user_id = (select auth.uid()));
-- brez insert/update pravil: objava samo prek private.aluminijada_publish_level
revoke all on table public.aluminijada_custom_levels from anon, authenticated;
grant select, delete on table public.aluminijada_custom_levels to authenticated;

create table if not exists public.aluminijada_custom_plays (
  level_id    uuid not null references public.aluminijada_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists aluminijada_custom_plays_user on public.aluminijada_custom_plays (user_id);

alter table public.aluminijada_custom_plays enable row level security;
drop policy if exists aluminijada_custom_plays_select on public.aluminijada_custom_plays;
create policy aluminijada_custom_plays_select on public.aluminijada_custom_plays for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.aluminijada_custom_plays from anon, authenticated;
grant select on table public.aluminijada_custom_plays to authenticated;

-- Objavi karto (ali posodobi ime in podatke, če ima igralec že karto z istim odtisom).
-- p_replace: id moje starejše objave, ki jo nova različica nadomesti (se izbriše).
-- Napake: not_authenticated, no_profile, device_forbidden, invalid_level, level_too_big, too_many_levels (največ 20 na igralca)
create or replace function private.aluminijada_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  nm    text := btrim(coalesce(p_name, ''));
  w     int;
  cnt   int;
  lid   uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;

  -- is distinct from: manjkajoče polje je null in ne sme zdrsniti skozi primerjavo
  if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or char_length(nm) not between 2 and 40
     or coalesce(p_hash, '') !~ '^[0-9a-f]{8}$' or p_dev_ms is null or p_dev_ms <= 0 or p_dev_ms >= 600000 then raise exception 'invalid_level'; end if;
  if octet_length(p_data::text) > 32000 then raise exception 'level_too_big'; end if;
  if p_data->'v' is distinct from '1'::jsonb or jsonb_typeof(p_data->'map') is distinct from 'array' or jsonb_typeof(p_data->'mesta') is distinct from 'array'
     or p_data->'size' is null or p_data->'size' not in ('[60, 36]'::jsonb, '[80, 36]'::jsonb, '[120, 36]'::jsonb) then raise exception 'invalid_level'; end if;
  if jsonb_array_length(p_data->'map') not between 1 and 200 or jsonb_array_length(p_data->'mesta') not between 6 and 28 then raise exception 'invalid_level'; end if;
  w := (p_data->'size'->>0)::int;

  -- dve hkratni objavi istega igralca ne smeta preseči meje 20
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('aluminijada_custom_levels'), pg_catalog.hashtext(uid::text));

  -- ista karta (odtis) že objavljena: posodobi
  update public.aluminijada_custom_levels l set name = nm, data = p_data, dev_ms = p_dev_ms, width = w, depth = 36, updated_at = now()
    where l.user_id = uid and l.hash = p_hash returning l.id into lid;
  if lid is not null then return json_build_object('id', lid, 'updated', true); end if;

  if p_replace is not null then delete from public.aluminijada_custom_levels l where l.id = p_replace and l.user_id = uid; end if;
  select count(*) into cnt from public.aluminijada_custom_levels l where l.user_id = uid;
  if cnt >= 20 then raise exception 'too_many_levels'; end if;
  insert into public.aluminijada_custom_levels (user_id, name, hash, data, dev_ms, width, depth)
    values (uid, nm, p_hash, p_data, p_dev_ms, w, 36) returning id into lid;
  return json_build_object('id', lid, 'updated', false);
end $$;
revoke all on function private.aluminijada_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function private.aluminijada_publish_level(text, text, jsonb, int, uuid) to authenticated;

create or replace function public.aluminijada_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language sql security invoker set search_path = '' as $$
  select private.aluminijada_publish_level(p_name, p_hash, p_data, p_dev_ms, p_replace);
$$;
revoke all on function public.aluminijada_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function public.aluminijada_publish_level(text, text, jsonb, int, uuid) to authenticated;

-- Zabeleži igranje (vsak igralec šteje enkrat na karto). Vrne true, če je bilo prvo igranje.
create or replace function private.aluminijada_level_played(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n   int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if private.is_device(uid) then raise exception 'device_forbidden'; end if;
  insert into public.aluminijada_custom_plays (level_id, user_id)
    select l.id, uid from public.aluminijada_custom_levels l where l.id = p_id
  on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 then update public.aluminijada_custom_levels l set plays = l.plays + 1 where l.id = p_id; end if;
  return n > 0;
end $$;
revoke all on function private.aluminijada_level_played(uuid) from public, anon;
grant execute on function private.aluminijada_level_played(uuid) to authenticated;

create or replace function public.aluminijada_level_played(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select private.aluminijada_level_played(p_id);
$$;
revoke all on function public.aluminijada_level_played(uuid) from public, anon;
grant execute on function public.aluminijada_level_played(uuid) to authenticated;
