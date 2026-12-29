-- =====================================================================
--  HERODLE — lik dneva na strežniku (proti goljufanju)
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private).
--  Vrstni red: 1) ta datoteka  2) herodle-heroes.sql  3) herodle-hints.sql (obe generira tools/herodle-sql.mjs)
--
--  herodle_heroes          atributi likov za primerjavo (javni podatki; berejo prijavljeni) + fame, mcu_debut, medium
--  private.herodle_secret  naključna sol, ustvarjena V BAZI (nikoli v repoju, je ne vrne noben RPC)
--  herodle_daily           razpored (datum, način → lik); za anon/authenticated NI berljiv
--  herodle_giveups         predaje (vsak bere in piše le svoje)
--  herodle_hints           namigi za Emoji/Kostum/Dosje (2. faza); za anon/authenticated NI berljiva
--  herodle_progress        napačni poskusi v načinih z namigi (vsak bere svoje, piše SAMO RPC)
--  herodle_collection      Herodex (prompt 42): zbirka likov, piše SAMO RPC herodle_collect (glej konec datoteke)
--  herodle_groups, herodle_groups_mega   uganke Skupin in Mega (prompta 43 in 69, konec datoteke); za anon/authenticated NISTA berljivi
--  herodle_group_reports   prijave spornih skupin (prompt 69); igralci jih ne berejo, piše SAMO RPC herodle_group_report
--  herodle_oddone, herodle_timeline   uganki Vsiljivec in Trak (prompt 68, konec datoteke); za anon/authenticated NISTA berljivi
--
--  RPC (security definer v private, security invoker ovojnice v public):
--    herodle_check(p_mode, p_date, p_hero_id)        → { solved, result } (id lika le, ko je rešen);
--                                                      za emoji/kostum/dosje { solved, wrong, hints, lost? } in poveča wrong
--    herodle_hint(p_mode, p_date)                    → namigi, ki jih igralec glede na wrong sme videti
--    herodle_reveal(p_mode, p_date, p_give_up)       → { hero_id } za pretekle dni; za danes le s p_give_up
--    herodle_compare(p_a, p_b, p_mcu)                → primerjava dveh poljubnih likov (razvojni; ista funkcija
--                                                      kot herodle_check, lika dneva ne razkrije)
--  Primerjava (private.herodle_cmp) MORA ostati enaka compare() v games/herodle/logic.js
--  (preveri s fiksturo tests/fixtures/herodle-compare.json).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- liki
create table if not exists public.herodle_heroes (
  id           text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  universe     text not null check (universe in ('Marvel', 'DC')),
  teams        text[] not null default '{}',
  species      text not null,
  origins      text[] not null check (cardinality(origins) > 0),
  gender       text not null check (gender in ('M', 'Ž', 'Drugo')),
  first_comic  int not null check (first_comic between 1930 and 2030),
  alignment    text not null check (alignment in ('Junak', 'Zlobec', 'Antijunak')),
  in_mcu       boolean not null default false
);
-- prompt 41: prepoznavnost (težavnost tedna) in prvi nastop v MCU (stolpec »Debi v MCU« v Samo MCU)
alter table public.herodle_heroes add column if not exists fame int not null default 2;
alter table public.herodle_heroes add column if not exists mcu_debut int;
alter table public.herodle_heroes add column if not exists medium text;
-- Samo DC: leto prvega kino filma (stolpec »Prvi film«; null = lik še ni bil v filmu)
alter table public.herodle_heroes add column if not exists first_film int;
alter table public.herodle_heroes drop constraint if exists herodle_heroes_fame_check;
alter table public.herodle_heroes add constraint herodle_heroes_fame_check check (fame between 1 and 3);
alter table public.herodle_heroes drop constraint if exists herodle_heroes_medium_check;
alter table public.herodle_heroes add constraint herodle_heroes_medium_check check (medium is null or medium in ('film', 'disney+', 'netflix'));
alter table public.herodle_heroes enable row level security;
drop policy if exists herodle_heroes_select on public.herodle_heroes;
create policy herodle_heroes_select on public.herodle_heroes for select to authenticated using (true);
revoke all on table public.herodle_heroes from anon, authenticated;
grant select on table public.herodle_heroes to authenticated;

-- ---------------------------------------------------------------- skrivna sol
create table if not exists private.herodle_secret (
  id    int primary key default 1 check (id = 1),
  salt  text not null
);
alter table private.herodle_secret enable row level security;
revoke all on table private.herodle_secret from public, anon, authenticated;
insert into private.herodle_secret (id, salt)
  select 1, encode(extensions.gen_random_bytes(32), 'hex')
  where not exists (select 1 from private.herodle_secret);

-- ---------------------------------------------------------------- razpored
create table if not exists public.herodle_daily (
  date     date not null,
  mode     text not null check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  hero_id  text not null references public.herodle_heroes(id),
  primary key (date, mode)
);
-- 2. faza: novi načini (za obstoječo tabelo)
alter table public.herodle_daily drop constraint if exists herodle_daily_mode_check;
alter table public.herodle_daily add constraint herodle_daily_mode_check
  check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
create index if not exists herodle_daily_mode_date on public.herodle_daily (mode, date);
create index if not exists herodle_daily_hero on public.herodle_daily (hero_id);
alter table public.herodle_daily enable row level security;
-- brez pravil: razpored berejo SAMO security definer funkcije spodaj
revoke all on table public.herodle_daily from public, anon, authenticated;

-- ---------------------------------------------------------------- predaje
create table if not exists public.herodle_giveups (
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  date        date not null,
  mode        text not null check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  created_at  timestamptz not null default now(),
  primary key (user_id, date, mode)
);
alter table public.herodle_giveups drop constraint if exists herodle_giveups_mode_check;
alter table public.herodle_giveups add constraint herodle_giveups_mode_check
  check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
alter table public.herodle_giveups enable row level security;
drop policy if exists herodle_giveups_select on public.herodle_giveups;
create policy herodle_giveups_select on public.herodle_giveups for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists herodle_giveups_insert on public.herodle_giveups;
create policy herodle_giveups_insert on public.herodle_giveups for insert to authenticated with check (user_id = (select auth.uid()));
revoke all on table public.herodle_giveups from anon, authenticated;
grant select, insert (date, mode) on table public.herodle_giveups to authenticated;

-- ---------------------------------------------------------------- namigi (2. faza)
create table if not exists public.herodle_hints (
  hero_id   text primary key references public.herodle_heroes(id) on delete cascade,
  emoji     text[] not null check (cardinality(emoji) = 5),
  palette   text[] not null check (cardinality(palette) between 3 and 5),
  symbol    text,
  dominant  text not null,
  dossier   text[] not null check (cardinality(dossier) = 6)
);
alter table public.herodle_hints enable row level security;
-- brez pravil: namige berejo SAMO security definer funkcije (glede na število napačnih poskusov)
revoke all on table public.herodle_hints from public, anon, authenticated;
-- prompt 67: Opis (5 stavkov) in Silhueta (oblika; barve in simbol iz palette/symbol); *_pool = lik je lahko lik dneva
alter table public.herodle_hints add column if not exists opis text[];
alter table public.herodle_hints add column if not exists sil jsonb;
alter table public.herodle_hints add column if not exists opis_pool boolean not null default false;
alter table public.herodle_hints add column if not exists sil_pool boolean not null default false;
alter table public.herodle_hints drop constraint if exists herodle_hints_opis_check;
alter table public.herodle_hints add constraint herodle_hints_opis_check check (opis is null or cardinality(opis) = 5);
alter table public.herodle_hints drop constraint if exists herodle_hints_sil_check;
alter table public.herodle_hints add constraint herodle_hints_sil_check check (sil is null or jsonb_typeof(sil) = 'object');

-- ---------------------------------------------------------------- napredek v načinih z namigi
create table if not exists public.herodle_progress (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  date        date not null,
  mode        text not null check (mode in ('skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  wrong       int not null default 0 check (wrong between 0 and 1000),
  solved      boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (user_id, date, mode)
);
-- prompt 43: Skupine (found = indeksi najdenih skupin po vrsti, tries = vsi poskusi po 4 id-je)
alter table public.herodle_progress add column if not exists found jsonb not null default '[]'::jsonb;
alter table public.herodle_progress add column if not exists tries jsonb not null default '[]'::jsonb;
-- prompt 69: časi najdb (vzporedno s found) in namigi 💡 v Skupinah [{ g: indeks skupine, at: število poskusov pred namigom }]
alter table public.herodle_progress add column if not exists found_at jsonb not null default '[]'::jsonb;
alter table public.herodle_progress add column if not exists hints jsonb not null default '[]'::jsonb;
create index if not exists herodle_progress_day on public.herodle_progress (mode, date);
alter table public.herodle_progress drop constraint if exists herodle_progress_mode_check;
alter table public.herodle_progress add constraint herodle_progress_mode_check check (mode in ('skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
alter table public.herodle_progress enable row level security;
drop policy if exists herodle_progress_select on public.herodle_progress;
create policy herodle_progress_select on public.herodle_progress for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.herodle_progress from public, anon, authenticated;
grant select on table public.herodle_progress to authenticated;   -- pisanje samo prek herodle_check

-- ---------------------------------------------------------------- sinhronizacija stanja med napravami
-- Ključi kot v games/herodle/store.js (brez obsega): g:<način>:<datum>, a:<način>:<datum>, stats:<način>,
-- solved-days, archive-solved, perfect-days. »Na časten način« kot lestvice; vsak bere in piše le svoje.
create table if not exists public.herodle_state (
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  key         text not null check (key ~ '^[a-z0-9:_-]{1,60}$'),
  value       jsonb not null check (pg_column_size(value) < 32000),
  updated_at  timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.herodle_state enable row level security;
drop policy if exists herodle_state_select on public.herodle_state;
create policy herodle_state_select on public.herodle_state for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists herodle_state_insert on public.herodle_state;
create policy herodle_state_insert on public.herodle_state for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists herodle_state_update on public.herodle_state;
create policy herodle_state_update on public.herodle_state for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on table public.herodle_state from public, anon, authenticated;
grant select, insert, update on table public.herodle_state to authenticated;

-- ---------------------------------------------------------------- pomožne funkcije (private)
create or replace function private.herodle_today()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Ljubljana')::date;
$$;

revoke all on function private.herodle_today() from public, anon;

-- prompt 67: prvi dan Opisa in Silhuete (= MODES_V3_FROM v logic.js)
create or replace function private.herodle_v3_from()
returns date language sql immutable set search_path = '' as $$ select date '2026-12-08'; $$;
revoke all on function private.herodle_v3_from() from public, anon, authenticated;

-- prompt 68: prvi dan Vsiljivca in Traka (= MODES_V4_FROM v logic.js)
create or replace function private.herodle_v4_from()
returns date language sql immutable set search_path = '' as $$ select date '2026-12-17'; $$;
revoke all on function private.herodle_v4_from() from public, anon, authenticated;

-- Konec uganke brez rešitve (= hintLost v logic.js): Dosje po 6 napačnih, Opis po 5.
create or replace function private.herodle_hint_lost(p_mode text, p_wrong int)
returns boolean language sql immutable set search_path = '' as $$
  select case p_mode when 'dosje' then p_wrong >= 6 when 'opis' then p_wrong >= 5 else false end;
$$;
revoke all on function private.herodle_hint_lost(text, int) from public, anon, authenticated;

-- Stopnja silhuete (= silStage v logic.js): 0 obris · 1 barve (≥ 2 napačna) · 2 simbol (≥ 4) · 3 univerzum in ekipa (≥ 6)
create or replace function private.herodle_sil_stage(p_wrong int)
returns int language sql immutable set search_path = '' as $$
  select case when p_wrong >= 6 then 3 when p_wrong >= 4 then 2 when p_wrong >= 2 then 1 else 0 end;
$$;
revoke all on function private.herodle_sil_stage(int) from public, anon, authenticated;

-- Lik je lahko lik dneva v načinu (Opis/Silhueta: samo liki iz opisPool/silhouettePool; ugibati se da vse).
create or replace function private.herodle_target_ok(p_mode text, p_hero text)
returns boolean language sql stable set search_path = '' as $$
  select case p_mode
    when 'opis' then exists (select 1 from public.herodle_hints x where x.hero_id = p_hero and x.opis_pool)
    when 'silhueta' then exists (select 1 from public.herodle_hints x where x.hero_id = p_hero and x.sil_pool)
    else true end;
$$;
revoke all on function private.herodle_target_ok(text, text) from public, anon, authenticated;

create or replace function private.herodle_in_pool(p_mode text, p_universe text, p_in_mcu boolean)
returns boolean language sql immutable set search_path = '' as $$
  select case p_mode
    when 'klasika' then true
    when 'klasika-mcu' then coalesce(p_in_mcu, false)
    when 'klasika-dc' then p_universe = 'DC'
    when 'emoji' then true
    when 'kostum' then true
    when 'dosje' then true
    when 'opis' then true
    when 'silhueta' then true
    else false end;
$$;

revoke all on function private.herodle_in_pool(text, text, boolean) from public, anon;

-- Primerjava ugibanega lika (a) s skritim (b). ISTA pravila kot compare() v logic.js:
--   ekipa: zeleno = ista glavna (prva) ekipa ali obe brez; rumeno = katera koli skupna ekipa
--   izvor: zeleno = enaki množici; rumeno = vsaj eden skupen
--   leto: zeleno = isto, rumeno = |razlika| ≤ 10; dir: 'up' = skriti je kasnejši
--   p_mcu (bazen Samo MCU, prompt 41): še 'debut' (zeleno isto leto, rumeno ±2) in 'ddir' (kot 'dir')
create or replace function private.herodle_cmp(a public.herodle_heroes, b public.herodle_heroes, p_mcu boolean)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'universe', case when a.universe = b.universe then 'g' else 'r' end,
    'team', case when coalesce(a.teams[1], '') = coalesce(b.teams[1], '') then 'g'
                 when a.teams && b.teams then 'y' else 'r' end,
    'species', case when a.species = b.species then 'g' else 'r' end,
    'origin', case when a.origins @> b.origins and b.origins @> a.origins then 'g'
                   when a.origins && b.origins then 'y' else 'r' end,
    'gender', case when a.gender = b.gender then 'g' else 'r' end,
    'year', case when b.first_comic = a.first_comic then 'g'
                 when abs(b.first_comic - a.first_comic) <= 10 then 'y' else 'r' end,
    'dir', case when b.first_comic > a.first_comic then 'up'
                when b.first_comic < a.first_comic then 'down' end,
    'side', case when a.alignment = b.alignment then 'g' else 'r' end
  ) || case when coalesce(p_mcu, false) then jsonb_build_object(
    'debut', case when a.mcu_debut is null or b.mcu_debut is null then 'r'
                  when b.mcu_debut = a.mcu_debut then 'g'
                  when abs(b.mcu_debut - a.mcu_debut) <= 2 then 'y' else 'r' end,
    'ddir', case when a.mcu_debut is null or b.mcu_debut is null then null
                 when b.mcu_debut > a.mcu_debut then 'up'
                 when b.mcu_debut < a.mcu_debut then 'down' end
  ) else '{}'::jsonb end;
$$;

-- Primerjava za bazen: Samo MCU → »Debi v MCU«, Samo DC → »Prvi film« ('film' zeleno = isto leto ali oba
-- brez filma, rumeno ±2; 'fdir' kot 'dir'). ISTO kot compare(..., cmpOpts(mode)) v logic.js.
create or replace function private.herodle_cmp_mode(a public.herodle_heroes, b public.herodle_heroes, p_mode text)
returns jsonb language sql immutable set search_path = '' as $$
  select private.herodle_cmp(a, b, p_mode = 'klasika-mcu') || case when p_mode = 'klasika-dc' then jsonb_build_object(
    'film', case when a.first_film is null and b.first_film is null then 'g'
                 when a.first_film is null or b.first_film is null then 'r'
                 when b.first_film = a.first_film then 'g'
                 when abs(b.first_film - a.first_film) <= 2 then 'y' else 'r' end,
    'fdir', case when a.first_film is null or b.first_film is null then null
                 when b.first_film > a.first_film then 'up'
                 when b.first_film < a.first_film then 'down' end
  ) else '{}'::jsonb end;
$$;
revoke all on function private.herodle_cmp_mode(public.herodle_heroes, public.herodle_heroes, text) from public, anon;

-- 2-argumentna oblika (stari klici): brez »Debi v MCU«
create or replace function private.herodle_cmp(a public.herodle_heroes, b public.herodle_heroes)
returns jsonb language sql immutable set search_path = '' as $$
  select private.herodle_cmp(a, b, false);
$$;

-- Težavnost tedna (prompt 41): razdalja prepoznavnosti lika do želje dne (0 = po pravilu).
--   pon, tor: fame 1 · sre, čet: fame ≤ 2 · pet: fame 2 · sob, ned: fame 2–3. ISTO kot logic.dayFame/fameDist.
create or replace function private.herodle_fame_dist(p_fame int, p_date date)
returns int language sql immutable set search_path = '' as $$
  select case extract(dow from p_date)::int
    when 1 then abs(p_fame - 1)
    when 2 then abs(p_fame - 1)
    when 3 then greatest(p_fame - 2, 0)
    when 4 then greatest(p_fame - 2, 0)
    when 5 then abs(p_fame - 2)
    else greatest(2 - p_fame, 0) end;
$$;
revoke all on function private.herodle_fame_dist(int, date) from public, anon, authenticated;

-- Liki teme meseca (prompt 71): season = koledarski mesec 1–12. Napolni jo herodle-heroes.sql iz games/herodle/seasons.js.
create table if not exists public.herodle_season_heroes (
  season   int not null check (season between 1 and 12),
  hero_id  text not null references public.herodle_heroes(id) on delete cascade,
  primary key (season, hero_id)
);
create index if not exists herodle_season_heroes_hero on public.herodle_season_heroes (hero_id);
alter table public.herodle_season_heroes enable row level security;
-- brez pravil in pravic: bere jo samo private.herodle_pick (igra ima iste teme v seasons.js)
revoke all on table public.herodle_season_heroes from public, anon, authenticated;

-- Prvi dan s prednostjo likov teme (= ROSTER_V3_FROM v games/herodle/logic.js)
create or replace function private.herodle_season_from()
returns date language sql immutable set search_path = '' as $$ select date '2026-12-30' $$;
revoke all on function private.herodle_season_from() from public, anon, authenticated;

-- Izbira lika za dan in način (ISTA pravila kot logic.pickDaily; fikstura tests/fixtures/herodle-fill.json):
-- lik iz bazena, ki se v tem načinu ni pojavil v zadnjih min(n − 1, 120, ⌊0,7 · n⌋) dneh (n = velikost bazena; prompt 41,
-- kot logic.fillWindow), najprej po razdalji prepoznavnosti do težavnosti dne (private.herodle_fame_dist), nato v ~35 % dni
-- liki teme meseca (prompt 71, od private.herodle_season_from()), nato po md5(salt || mode || date || id). Mešani bazen se
-- (če gre) izogne liku, ki je isti dan v Samo MCU / Samo DC; načini z namigi (2. faza) pa liku, ki je isti dan v katerem koli
-- prej izbranem načinu. Klasika se izogne likom Časovnega traku istega dne (ta pokaže letnice; glej herodle_timeline_import).
create or replace function private.herodle_pick(p_mode text, p_date date, p_salt text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  n      int;
  win    int;
  boost  boolean;
  pick   text;
begin
  select count(*) into n from public.herodle_heroes h where private.herodle_in_pool(p_mode, h.universe, h.in_mcu) and private.herodle_target_ok(p_mode, h.id);
  if n = 0 then return null; end if;
  win := least(n - 1, 120, floor(n * 0.7)::int);
  boost := p_date >= private.herodle_season_from()
    and ('x' || substr(md5(p_salt || 'tema' || p_mode || p_date::text), 1, 8))::bit(32)::bigint / 4294967296.0 < 0.35;
  select h.id into pick from public.herodle_heroes h
    where private.herodle_in_pool(p_mode, h.universe, h.in_mcu) and private.herodle_target_ok(p_mode, h.id)
      and h.id not in (select x.hero_id from public.herodle_daily x where x.mode = p_mode and x.date >= p_date - win and x.date < p_date)
      and not (p_mode like 'klasika%' and exists (select 1 from public.herodle_timeline t where t.date = p_date and h.id = any (t.ids)))
    order by
      (p_mode not in ('klasika-mcu', 'klasika-dc') and h.id in (select x.hero_id from public.herodle_daily x where x.date = p_date and x.mode <> p_mode)),
      private.herodle_fame_dist(h.fame, p_date),
      (boost and not exists (select 1 from public.herodle_season_heroes sh where sh.season = extract(month from p_date)::int and sh.hero_id = h.id)),
      md5(p_salt || p_mode || p_date::text || h.id)
    limit 1;
  return pick;
end $$;
revoke all on function private.herodle_pick(text, date, text) from public, anon, authenticated;

-- Napolni razpored: SAMO manjkajoči dnevi (pretekli se nikoli ne spremenijo, tudi ko dodaš like).
-- Vrstni red načinov je del razporeda — ne spreminjaj ga.
create or replace function private.herodle_fill(p_from date, p_days int)
returns int language plpgsql security definer set search_path = '' as $$
declare
  s     text;
  d     date;
  m     text;
  pick  text;
  ins   int := 0;
begin
  if p_days is null or p_days < 1 or p_days > 1000 then raise exception 'invalid_days'; end if;
  select x.salt into s from private.herodle_secret x where x.id = 1;
  if s is null then raise exception 'no_secret'; end if;
  for d in select g::date from generate_series(p_from, p_from + (p_days - 1), interval '1 day') g loop
    -- prompt 67: 'opis' in 'silhueta' na KONCU (prejšnji načini se ne spremenijo) in šele od herodle_v3_from()
    foreach m in array array['klasika-mcu', 'klasika-dc', 'klasika', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta'] loop
      if m in ('opis', 'silhueta') and d < private.herodle_v3_from() then continue; end if;
      perform 1 from public.herodle_daily x where x.date = d and x.mode = m;
      if found then continue; end if;
      pick := private.herodle_pick(m, d, s);
      if pick is not null then
        insert into public.herodle_daily (date, mode, hero_id) values (d, m, pick) on conflict do nothing;
        ins := ins + 1;
      end if;
    end loop;
  end loop;
  return ins;
end $$;
revoke all on function private.herodle_fill(date, int) from public, anon, authenticated;

-- id lika dneva (dopolni razpored, če dan manjka). Samo za funkcije spodaj.
create or replace function private.herodle_target(p_mode text, p_date date)
returns text language plpgsql security definer set search_path = '' as $$
declare
  tid text;
begin
  select x.hero_id into tid from public.herodle_daily x where x.date = p_date and x.mode = p_mode;
  if tid is null then
    perform private.herodle_fill(p_date, 1);
    select x.hero_id into tid from public.herodle_daily x where x.date = p_date and x.mode = p_mode;
  end if;
  if tid is null then raise exception 'no_puzzle'; end if;
  return tid;
end $$;
revoke all on function private.herodle_target(text, date) from public, anon, authenticated;

create or replace function private.herodle_guard(p_mode text, p_date date)
returns void language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_mode is null or p_mode not in ('klasika', 'klasika-mcu', 'klasika-dc', 'skupine-mega', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine') then raise exception 'invalid_mode'; end if;
  if p_date is null or p_date < date '2026-11-22' then raise exception 'invalid_date'; end if;
  -- prompt 67: Opis in Silhueta imata dnevne uganke šele od MODES_V3_FROM (logic.js)
  if p_mode in ('opis', 'silhueta') and p_date < private.herodle_v3_from() then raise exception 'invalid_date'; end if;
  if p_mode in ('vsiljivec', 'trak') and p_date < private.herodle_v4_from() then raise exception 'invalid_date'; end if;
  -- prompt 69: Mega samo ob nedeljah
  if p_mode = 'skupine-mega' and extract(isodow from p_date) <> 7 then raise exception 'invalid_date'; end if;
  if p_date > private.herodle_today() then raise exception 'future_date'; end if;
end $$;
revoke all on function private.herodle_guard(text, date) from public, anon, authenticated;

-- Vidni namigi za lik glede na število napačnih poskusov. ISTA pravila kot logic.hintStage/visibleHints:
--   emoji: prvih min(5, 1 + wrong) · dosje: prvih min(6, 1 + wrong)
--   kostum: paleta vedno; glavna ekipa pri wrong ≥ 3 (prej prevladujoča barva); simbol (ali univerzum) pri wrong ≥ 5
--   opis (prompt 67): prvih min(5, 1 + wrong) stavkov
--   silhueta (prompt 67): ŽE SESTAVLJENA za stopnjo (= silVisible): oblika; paleta od 1; simbol od 2; univerzum in ekipa od 3
create or replace function private.herodle_hints_for(p_mode text, p_hero text, p_wrong int)
returns jsonb language sql stable set search_path = '' as $$
  select case p_mode
    when 'opis' then jsonb_build_object('opis', to_jsonb(x.opis[1:least(5, 1 + greatest(p_wrong, 0))]))
    when 'silhueta' then jsonb_build_object('sil',
      jsonb_build_object('stage', private.herodle_sil_stage(p_wrong), 'shape', x.sil)
      || case when private.herodle_sil_stage(p_wrong) >= 1 then jsonb_build_object('palette', to_jsonb(x.palette)) else '{}'::jsonb end
      || case when private.herodle_sil_stage(p_wrong) >= 2 then jsonb_build_object('symbol', x.symbol) else '{}'::jsonb end
      || case when private.herodle_sil_stage(p_wrong) >= 3 then jsonb_build_object('universe', h.universe, 'team', coalesce(h.teams[1], 'Brez ekipe')) else '{}'::jsonb end)
    when 'emoji' then jsonb_build_object('emoji', to_jsonb(x.emoji[1:least(5, 1 + greatest(p_wrong, 0))]))
    when 'dosje' then jsonb_build_object('dossier', to_jsonb(x.dossier[1:least(6, 1 + greatest(p_wrong, 0))]))
    when 'kostum' then jsonb_strip_nulls(jsonb_build_object(
      'palette', to_jsonb(x.palette),
      'team', case when p_wrong >= 3 then coalesce(h.teams[1], 'Brez ekipe') end,
      'symbol', case when p_wrong >= 5 then
        case when x.symbol is not null then jsonb_build_object('kind', 'symbol', 'text', x.symbol)
             else jsonb_build_object('kind', 'universe', 'text', h.universe) end end))
  end
  from public.herodle_hints x join public.herodle_heroes h on h.id = x.hero_id
  where x.hero_id = p_hero;
$$;
revoke all on function private.herodle_hints_for(text, text, int) from public, anon, authenticated;

-- ---------------------------------------------------------------- RPC: poskus
create or replace function private.herodle_check(p_mode text, p_date date, p_hero_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g    public.herodle_heroes;
  t    public.herodle_heroes;
  pr   public.herodle_progress;
  w    int;
  res  jsonb;
begin
  perform private.herodle_guard(p_mode, p_date);
  -- Skupine (prompt 43): p_hero_id = 4 id-ji, ločeni z vejico
  if p_mode = 'skupine' then return private.herodle_groups_check(p_mode, p_date, p_hero_id); end if;
  -- prompt 69: Mega 5 id-jev; pri obeh 'hint' = namig za 1 življenje
  if p_mode = 'skupine-mega' then return private.herodle_groups_check(p_mode, p_date, p_hero_id); end if;
  -- prompt 68: Vsiljivec 'runda:id:ms', Trak 5 id-jev po vrsti, ločenih z vejico
  if p_mode = 'vsiljivec' then return private.herodle_oddone_check(p_date, p_hero_id); end if;
  if p_mode = 'trak' then return private.herodle_timeline_check(p_date, p_hero_id); end if;
  select * into g from public.herodle_heroes h where h.id = p_hero_id;
  if not found then raise exception 'unknown_hero'; end if;
  if not private.herodle_in_pool(p_mode, g.universe, g.in_mcu) then raise exception 'not_in_pool'; end if;
  select * into t from public.herodle_heroes h where h.id = private.herodle_target(p_mode, p_date);
  -- načini z namigi: strežnik šteje napačne poskuse in vrne samo dovoljene namige
  if p_mode in ('emoji', 'kostum', 'dosje', 'opis', 'silhueta') then
    perform 1 from public.profiles p where p.id = auth.uid();
    if not found then raise exception 'no_profile'; end if;
    insert into public.herodle_progress (user_id, date, mode) values (auth.uid(), p_date, p_mode) on conflict do nothing;
    select * into pr from public.herodle_progress x
      where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode for update;
    if pr.solved then
      return jsonb_build_object('solved', true, 'hero_id', t.id, 'wrong', pr.wrong);
    end if;
    if private.herodle_hint_lost(p_mode, pr.wrong) then raise exception 'finished'; end if;
    if g.id = t.id then
      update public.herodle_progress x set solved = true, updated_at = now()
        where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode;
      return jsonb_build_object('solved', true, 'hero_id', t.id, 'wrong', pr.wrong);
    end if;
    w := pr.wrong + 1;
    update public.herodle_progress x set wrong = w, updated_at = now()
      where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode;
    res := jsonb_build_object('solved', false, 'wrong', w, 'hints', private.herodle_hints_for(p_mode, t.id, w));
    if private.herodle_hint_lost(p_mode, w) then res := res || jsonb_build_object('lost', true, 'hero_id', t.id); end if;
    return res;
  end if;
  if g.id = t.id then
    return jsonb_build_object('solved', true, 'hero_id', t.id, 'result', private.herodle_cmp_mode(g, t, p_mode));
  end if;
  return jsonb_build_object('solved', false, 'result', private.herodle_cmp_mode(g, t, p_mode));
end $$;
revoke all on function private.herodle_check(text, date, text) from public, anon;
grant execute on function private.herodle_check(text, date, text) to authenticated;

create or replace function public.herodle_check(p_mode text, p_date date, p_hero_id text)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.herodle_check(p_mode, p_date, p_hero_id);
$$;
revoke all on function public.herodle_check(text, date, text) from public, anon;
grant execute on function public.herodle_check(text, date, text) to authenticated;

-- ---------------------------------------------------------------- RPC: razkritje / predaja
create or replace function private.herodle_reveal(p_mode text, p_date date, p_give_up boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.herodle_guard(p_mode, p_date);
  if p_mode in ('skupine', 'skupine-mega') then
    -- Skupine nimajo predaje: rešitev le za pretekle dni (arhiv)
    if p_date >= private.herodle_today() then raise exception 'not_past'; end if;
    return (select jsonb_build_object('tiles', to_jsonb(x.tiles), 'groups', private.herodle_groups_public(x.groups))
      from private.herodle_groups_row(p_mode, p_date) x);
  end if;
  if p_mode in ('vsiljivec', 'trak') then
    if p_date >= private.herodle_today() then raise exception 'not_past'; end if;
    return private.herodle_puzzle_full(p_mode, p_date);
  end if;
  if p_date >= private.herodle_today() then
    if not coalesce(p_give_up, false) then raise exception 'not_past'; end if;
    perform 1 from public.profiles p where p.id = auth.uid();
    if found then
      insert into public.herodle_giveups (user_id, date, mode) values (auth.uid(), p_date, p_mode) on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('hero_id', private.herodle_target(p_mode, p_date));
end $$;
revoke all on function private.herodle_reveal(text, date, boolean) from public, anon;
grant execute on function private.herodle_reveal(text, date, boolean) to authenticated;

create or replace function public.herodle_reveal(p_mode text, p_date date, p_give_up boolean default false)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.herodle_reveal(p_mode, p_date, p_give_up);
$$;
revoke all on function public.herodle_reveal(text, date, boolean) from public, anon;
grant execute on function public.herodle_reveal(text, date, boolean) to authenticated;

-- ---------------------------------------------------------------- RPC: namigi (osvežitev strani)
create or replace function private.herodle_hint(p_mode text, p_date date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  tid   text;
  w     int := 0;
  sol   boolean := false;
  lost  boolean;
  res   jsonb;
begin
  perform private.herodle_guard(p_mode, p_date);
  if p_mode = 'skupine' then return private.herodle_groups_state(p_mode, p_date); end if;
  if p_mode = 'skupine-mega' then return private.herodle_groups_state(p_mode, p_date); end if;
  if p_mode = 'vsiljivec' then return private.herodle_oddone_state(p_date); end if;
  if p_mode = 'trak' then return private.herodle_timeline_state(p_date); end if;
  if p_mode not in ('emoji', 'kostum', 'dosje', 'opis', 'silhueta') then raise exception 'invalid_mode'; end if;
  tid := private.herodle_target(p_mode, p_date);
  select x.wrong, x.solved into w, sol from public.herodle_progress x
    where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode;
  w := coalesce(w, 0);
  sol := coalesce(sol, false);
  lost := private.herodle_hint_lost(p_mode, w) and not sol;
  res := jsonb_build_object('wrong', w, 'solved', sol, 'lost', lost, 'hints', private.herodle_hints_for(p_mode, tid, w));
  if sol or lost then res := res || jsonb_build_object('hero_id', tid); end if;
  return res;
end $$;
revoke all on function private.herodle_hint(text, date) from public, anon;
grant execute on function private.herodle_hint(text, date) to authenticated;

create or replace function public.herodle_hint(p_mode text, p_date date)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.herodle_hint(p_mode, p_date);
$$;
revoke all on function public.herodle_hint(text, date) from public, anon;
grant execute on function public.herodle_hint(text, date) to authenticated;

-- ---------------------------------------------------------------- razvojni RPC: primerjava dveh likov
revoke all on function private.herodle_cmp(public.herodle_heroes, public.herodle_heroes) from public, anon;
grant execute on function private.herodle_cmp(public.herodle_heroes, public.herodle_heroes) to authenticated;
revoke all on function private.herodle_cmp(public.herodle_heroes, public.herodle_heroes, boolean) from public, anon;
grant execute on function private.herodle_cmp(public.herodle_heroes, public.herodle_heroes, boolean) to authenticated;
-- prompt 41: tretji argument p_mcu (stara 2-argumentna ovojnica bi bila dvoumna, zato jo odstranimo)
drop function if exists public.herodle_compare(text, text);
create or replace function public.herodle_compare(p_a text, p_b text, p_mcu boolean default false)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_cmp(a, b, p_mcu) from public.herodle_heroes a, public.herodle_heroes b where a.id = p_a and b.id = p_b;
$$;
revoke all on function public.herodle_compare(text, text, boolean) from public, anon;
grant execute on function public.herodle_compare(text, text, boolean) to authenticated;

-- ---------------------------------------------------------------- razpored 400 dni naprej (če liki že obstajajo)
select private.herodle_fill(private.herodle_today(), 400) where exists (select 1 from public.herodle_heroes);

-- =====================================================================
--  PROMPT 42 — Herodex (zbirka likov) in statistika dneva
--
--  herodle_collection      zbirka: lik → stopnja (0 viden · 1 🥉 odkrit · 2 🥈 dnevni način · 3 🥇 v ≤ 3 poskusih);
--                          vsak bere SAMO svoje vrstice, piše SAMO RPC herodle_collect (stopnja se lahko le zviša).
--                          »Na časten način« kot lestvice: strežnik ne preverja, ali je bil lik res uganjen.
--  RPC:
--    herodle_collect(p_items jsonb)      [{h, t, at, src, d, m, n}, …] (≤ 400) → število spremenjenih vrstic
--    herodle_herodex_counts()            [{user_id, n, teams, emblem}] — samo ŠTEVILA odkritih in odklenjenih zgodb ekip
--                                        ter grb (prompt 70) do 50 igralcev, ne seznam likov
--    herodle_day_stats(p_mode, p_date)   agregati dneva iz herodle_state (igralci, rešenih, povprečje, porazdelitev);
--                                        za DANES le igralcu, ki je dan že končal (sicer samo število igralcev)
-- =====================================================================
create table if not exists public.herodle_collection (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  hero_id     text not null references public.herodle_heroes(id) on delete cascade,
  tier        smallint not null default 0 check (tier between 0 and 3),
  first_at    date not null default ((now() at time zone 'Europe/Ljubljana')::date),
  source      text not null default 'dan' check (source in ('dan', 'arhiv', 'vadba', 'dvoboj')),
  detail      jsonb not null default '{}'::jsonb check (pg_column_size(detail) < 400),
  updated_at  timestamptz not null default now(),
  primary key (user_id, hero_id)
);
create index if not exists herodle_collection_hero on public.herodle_collection (hero_id);
alter table public.herodle_collection enable row level security;
drop policy if exists herodle_collection_select on public.herodle_collection;
create policy herodle_collection_select on public.herodle_collection for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.herodle_collection from public, anon, authenticated;
grant select on table public.herodle_collection to authenticated;   -- pisanje samo prek herodle_collect

-- statistika dneva bere herodle_state po ključu (g:<način>:<datum>) za vse igralce
create index if not exists herodle_state_key on public.herodle_state (key);

-- ---------------------------------------------------------------- RPC: zapis v zbirko
create or replace function private.herodle_collect(p_items jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  today  date := private.herodle_today();
  n      int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 400 then raise exception 'invalid'; end if;
  with raw as (
    select x ->> 'h' as hero_id,
      case when jsonb_typeof(x -> 't') = 'number' then greatest(0, least(3, (x ->> 't')::numeric::int)) else 0 end as tier,
      case when (x ->> 'at') ~ '^\d{4}-\d{2}-\d{2}$' then least(today, (x ->> 'at')::date) else today end as first_at,
      case when (x ->> 'src') in ('dan', 'arhiv', 'vadba', 'dvoboj') then x ->> 'src' else 'dan' end as source,
      jsonb_strip_nulls(jsonb_build_object(
        'd', case when (x ->> 'd') ~ '^\d{4}-\d{2}-\d{2}$' then x -> 'd' end,
        'm', case when (x ->> 'm') ~ '^[a-z-]{1,20}$' then x -> 'm' end,
        'n', case when jsonb_typeof(x -> 'n') = 'number' and (x ->> 'n')::numeric between 0 and 999 then x -> 'n' end)) as detail
    from jsonb_array_elements(p_items) x
    where jsonb_typeof(x) = 'object'
  ), src as (
    select distinct on (r.hero_id) r.* from raw r
    where exists (select 1 from public.herodle_heroes h where h.id = r.hero_id)
    order by r.hero_id, r.tier desc, r.first_at
  )
  insert into public.herodle_collection as c (user_id, hero_id, tier, first_at, source, detail)
  select uid, s.hero_id, s.tier, s.first_at, s.source, s.detail from src s
  on conflict (user_id, hero_id) do update set
    tier = greatest(c.tier, excluded.tier),
    first_at = least(c.first_at, excluded.first_at),
    source = case when excluded.tier > c.tier then excluded.source else c.source end,
    detail = case when excluded.tier > c.tier then excluded.detail else c.detail end,
    updated_at = now()
  where excluded.tier > c.tier or excluded.first_at < c.first_at;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function private.herodle_collect(jsonb) from public, anon;
grant execute on function private.herodle_collect(jsonb) to authenticated;

create or replace function public.herodle_collect(p_items jsonb)
returns int language sql security invoker set search_path = '' as $$
  select private.herodle_collect(p_items);
$$;
revoke all on function public.herodle_collect(jsonb) from public, anon;
grant execute on function public.herodle_collect(jsonb) to authenticated;

-- ---------------------------------------------------------------- RPC: števila odkritih (primerjava s prijatelji)
-- prompt 70: + teams (število odklenjenih zgodb ekip = ekipe z ≥ 3 liki, katerih vsi liki so vsaj 🥉;
-- isto pravilo kot unlockedTeams v games/herodle/collection.js) in emblem (grb igralca iz herodle_state, ključ 'emblem';
-- »na časten način« — strežnik ne preverja, ali je ekipa res odklenjena). Seznama likov NE vrne.
create or replace function private.herodle_herodex_counts()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return (with
    top as (select c.user_id, count(*)::int as n from public.herodle_collection c
            where c.tier >= 1 group by c.user_id order by n desc limit 50),
    tm as (select x.team, h.id as hero_id from public.herodle_heroes h cross join lateral unnest(h.teams) as x(team)),
    big as (select tm.team, count(*)::int as n from tm group by tm.team having count(*) >= 3),
    got as (select c.user_id, tm.team, count(*)::int as n
            from public.herodle_collection c join tm on tm.hero_id = c.hero_id
            where c.tier >= 1 and c.user_id in (select top.user_id from top) group by c.user_id, tm.team),
    done as (select got.user_id, count(*)::int as teams from got join big on big.team = got.team and big.n = got.n group by got.user_id)
    select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', top.user_id, 'n', top.n, 'teams', coalesce(done.teams, 0),
        'emblem', (select case when s.value ->> 'team' ~ '^[A-Za-zČŠŽčšž -]{2,40}$' then s.value ->> 'team' end
                   from public.herodle_state s where s.user_id = top.user_id and s.key = 'emblem')
      ) order by top.n desc), '[]'::jsonb)
    from top left join done on done.user_id = top.user_id);
end $$;
revoke all on function private.herodle_herodex_counts() from public, anon;
grant execute on function private.herodle_herodex_counts() to authenticated;

create or replace function public.herodle_herodex_counts()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_herodex_counts();
$$;
revoke all on function public.herodle_herodex_counts() from public, anon;
grant execute on function public.herodle_herodex_counts() to authenticated;

-- ---------------------------------------------------------------- RPC: statistika dneva (samo agregati)
-- Isto pravilo kot dayStatsAgg v games/herodle/collection.js: igralec = začel ali končal; poskusi:
-- Klasika = število vrstic, načini z namigi = napačni + 1 (rešeno); porazdelitev 1 … 9, 10+ (le rešeni).
create or replace function private.herodle_day_stats(p_mode text, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid     uuid := auth.uid();
  today   date := private.herodle_today();
  v_key   text;
  mine    jsonb;
  res     jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  -- prompt 69: Skupine in Mega iz herodle_progress (napake, delež najdb po skupini)
  if p_mode in ('skupine', 'skupine-mega') then return private.herodle_groups_stats(p_mode, p_date); end if;
  if p_mode not in ('klasika', 'klasika-mcu', 'klasika-dc', 'vsiljivec', 'trak', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta') then raise exception 'invalid_mode'; end if;
  if p_date is null or p_date > today or p_date < date '2026-11-22' then raise exception 'invalid_date'; end if;
  if p_mode in ('opis', 'silhueta') and p_date < private.herodle_v3_from() then raise exception 'invalid_date'; end if;
  if p_mode in ('vsiljivec', 'trak') and p_date < private.herodle_v4_from() then raise exception 'invalid_date'; end if;
  v_key := 'g:' || p_mode || ':' || to_char(p_date, 'YYYY-MM-DD');
  if p_mode = 'vsiljivec' then
  -- prompt 68: več pravilnih je bolje; hist = igralci po številu pravilnih 0–5, ms = povprečni čas (= oddoneStatsAgg)
  with g as (
    select coalesce(s.value -> 'solved' = 'true'::jsonb, false) as solved,
      coalesce(s.value -> 'lost' = 'true'::jsonb, false) as lost,
      case when jsonb_typeof(s.value -> 'guesses') = 'array' then jsonb_array_length(s.value -> 'guesses') else 0 end as ng,
      case when jsonb_typeof(s.value -> 'correct') = 'number' then greatest(0, least(5, (s.value ->> 'correct')::numeric::int)) else 0 end as c,
      case when jsonb_typeof(s.value -> 'ms') = 'number' then greatest(0, least(3000000, (s.value ->> 'ms')::numeric)) else 0 end as ms
    from public.herodle_state s where s.key = v_key and jsonb_typeof(s.value) = 'object'
  ), f as (select g.* from g where g.solved or g.lost)
  select jsonb_build_object(
    'players', (select count(*) from g where g.solved or g.lost or g.ng > 0)::int,
    'finished', count(*)::int,
    'solved', count(*) filter (where f.solved)::int,
    'pct', case when count(*) > 0 then round(100.0 * count(*) filter (where f.solved) / count(*))::int end,
    'avg', round(avg(f.c)::numeric, 1), 'ms', round(avg(f.ms))::int,
    'hist', (select jsonb_agg((select count(*) from f q where q.c = b)::int order by b) from generate_series(0, 5) b)
  ) into res from f;
  else
  with g as (
    select coalesce(s.value -> 'solved' = 'true'::jsonb, false) as solved,
      coalesce(s.value -> 'gaveUp' = 'true'::jsonb, false) as gave,
      coalesce(s.value -> 'lost' = 'true'::jsonb, false) as lost,
      case when jsonb_typeof(s.value -> 'guesses') = 'array' then jsonb_array_length(s.value -> 'guesses') else 0 end as ng,
      case when jsonb_typeof(s.value -> 'wrong') = 'number' then greatest(0, least(1000, (s.value ->> 'wrong')::numeric::int)) else 0 end as w
    from public.herodle_state s where s.key = v_key and jsonb_typeof(s.value) = 'object'
  ), a as (
    select g.*, (g.solved or g.gave or g.lost) as fin,
      case when p_mode in ('emoji', 'kostum', 'dosje', 'opis', 'silhueta') then g.w + case when g.solved and not g.gave then 1 else 0 end else g.ng end as n
    from g
  ), p as (
    select a.*, (a.fin and a.solved and not a.gave and a.n >= 1) as ok from a where a.fin or a.n > 0 or a.ng > 0
  )
  select jsonb_build_object(
    'players', count(*)::int,
    'finished', count(*) filter (where p.fin)::int,
    'solved', count(*) filter (where p.ok)::int,
    'pct', case when count(*) filter (where p.fin) > 0
      then round(100.0 * count(*) filter (where p.ok) / count(*) filter (where p.fin))::int end,
    'avg', round(avg(p.n) filter (where p.ok)::numeric, 1),
    'hist', (select jsonb_agg(coalesce((select count(*) from p q where q.ok and least(10, greatest(1, q.n)) = b), 0)::int order by b)
             from generate_series(1, 10) b)
  ) into res from p;
  end if;
  if p_date = today then
    select s.value into mine from public.herodle_state s where s.user_id = uid and s.key = v_key;
    if mine is null or not (coalesce(mine -> 'solved' = 'true'::jsonb, false) or coalesce(mine -> 'gaveUp' = 'true'::jsonb, false)
        or coalesce(mine -> 'lost' = 'true'::jsonb, false)) then
      return jsonb_build_object('players', res -> 'players', 'locked', true);
    end if;
  end if;
  return res;
end $$;
revoke all on function private.herodle_day_stats(text, date) from public, anon;
grant execute on function private.herodle_day_stats(text, date) to authenticated;

create or replace function public.herodle_day_stats(p_mode text, p_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_day_stats(p_mode, p_date);
$$;
revoke all on function public.herodle_day_stats(text, date) from public, anon;
grant execute on function public.herodle_day_stats(text, date) to authenticated;

-- =====================================================================
--  PROMPT 43 in 69 — način Skupine 👥 (4 skrite skupine po 4) in nedeljski Mega 🧩 (5 skupin po 5, 'skupine-mega')
--
--  herodle_groups          uganka dneva: tiles (16 premešanih id-jev) + groups [{ id, label, level, ids[4] }] po stopnjah;
--  herodle_groups_mega     isto za nedelje: 25 id-jev, 5 skupin po 5.
--                          Za anon/authenticated NISTA berljivi. Ustvari ju tools/herodle-groups.mjs (--mega) s SKRIVNIM seedom
--                          (okolje HERODLE_GROUPS_SEED, nikoli v repo) prek private.herodle_groups_import (samo lastnik baze).
--                          Uvoz je idempotenten; pretekli in današnji dnevi se nikoli ne prepišejo.
--  herodle_progress        wrong = napake (tudi namigi), found = indeksi najdenih skupin (po vrsti), found_at = časi najdb (vzporedno),
--                          tries = poskusi, hints = [{ g: indeks skupine, at: število poskusov pred namigom }]
--  RPC (p_mode = 'skupine' ali 'skupine-mega'):
--    herodle_groups_today(p_date, p_mode)       → { tiles } (samo premešani id-ji, brez skupin)
--    herodle_check(p_mode, p_date, 'a,b,c,d')   → { kind: correct|wrong|repeat, one_away, group?, found, tries, hints, wrong, solved, lost, groups? }
--                                                 (groups = vse skupine šele, ko je uganka rešena ali izgubljena; potem → 'finished')
--    herodle_check(p_mode, p_date, 'hint')      → namig 💡: { kind: 'hint', hint: { level, label, at }, … }; stane 1 življenje; ni dovoljen → 'no_hint'
--    herodle_hint(p_mode, p_date)               → isto stanje (osvežitev strani)
--    herodle_reveal(p_mode, p_date)             → { tiles, groups } samo za pretekle dneve (arhiv)
--    herodle_groups_friends(p_mode, p_date)     → »Prijatelji danes« (za danes šele po koncu lastne uganke, sicer 'not_finished')
--    herodle_day_stats(p_mode, p_date)          → isti agregat brez vrstic igralcev
--    herodle_group_report(…)                    → prijava sporne skupine 🚩
--  Pravila (private.herodle_groups_step) so enaka groups.step in groups.hintStep v games/herodle/groups.js; preverja jih
--  supabase/games/herodle-groups-check.sql (mora vrniti 0 razlik; ustvari ga tools/herodle-groups.mjs --fixture).
--  Število skupin = velikost skupine = število življenj (4 ali 5); namigov 1 (Mega 2).
-- =====================================================================
create table if not exists public.herodle_groups (
  date        date primary key,
  tiles       text[] not null check (cardinality(tiles) = 16),
  groups      jsonb not null check (jsonb_typeof(groups) = 'array' and jsonb_array_length(groups) = 4),
  created_at  timestamptz not null default now()
);
create table if not exists public.herodle_groups_mega (
  date        date primary key check (extract(isodow from date) = 7),
  tiles       text[] not null check (cardinality(tiles) = 25),
  groups      jsonb not null check (jsonb_typeof(groups) = 'array' and jsonb_array_length(groups) = 5),
  created_at  timestamptz not null default now()
);
alter table public.herodle_groups enable row level security;
alter table public.herodle_groups_mega enable row level security;
-- brez pravil: uganke berejo SAMO security definer funkcije spodaj (in orodje --revalidate s service ključem)
revoke all on table public.herodle_groups from public, anon, authenticated;
revoke all on table public.herodle_groups_mega from public, anon, authenticated;
grant select on table public.herodle_groups, public.herodle_groups_mega to service_role;

-- različice pred promptom 69 (brez načina)
drop function if exists private.herodle_groups_out(jsonb, jsonb, jsonb, int);
drop function if exists private.herodle_groups_state(date);
drop function if exists private.herodle_groups_check(date, text);
drop function if exists public.herodle_groups_today(date);
drop function if exists private.herodle_groups_today(date);

-- Uganka dneva ne glede na obliko; no_puzzle, če je ni
create or replace function private.herodle_groups_row(p_mode text, p_date date, out tiles text[], out groups jsonb)
language plpgsql stable set search_path = '' as $$
begin
  if p_mode = 'skupine-mega' then
    select x.tiles, x.groups into tiles, groups from public.herodle_groups_mega x where x.date = p_date;
  else
    select x.tiles, x.groups into tiles, groups from public.herodle_groups x where x.date = p_date;
  end if;
  if tiles is null then raise exception 'no_puzzle'; end if;
end $$;
revoke all on function private.herodle_groups_row(text, date) from public, anon, authenticated;

-- Skupina za odjemalca (brez notranjih polj)
create or replace function private.herodle_group_pub(p jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('label', p -> 'label', 'level', p -> 'level', 'ids', p -> 'ids');
$$;
revoke all on function private.herodle_group_pub(jsonb) from public, anon, authenticated;

create or replace function private.herodle_groups_public(p_groups jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(private.herodle_group_pub(g) order by o), '[]'::jsonb) from jsonb_array_elements(p_groups) with ordinality t(g, o);
$$;
revoke all on function private.herodle_groups_public(jsonb) from public, anon, authenticated;

-- Namig za odjemalca: samo ime in stopnja skupine, NIKOLI člani
create or replace function private.herodle_group_hint(p_groups jsonb, p_hint jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('label', p_groups -> ((p_hint ->> 'g')::int) -> 'label', 'level', p_groups -> ((p_hint ->> 'g')::int) -> 'level', 'at', p_hint -> 'at');
$$;
revoke all on function private.herodle_group_hint(jsonb, jsonb) from public, anon, authenticated;

-- Stanje igralca: najdene skupine (po vrsti), poskusi, namigi, napake; vse skupine šele po koncu
create or replace function private.herodle_groups_out(p_groups jsonb, p_found jsonb, p_tries jsonb, p_hints jsonb, p_wrong int)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'found', coalesce((select jsonb_agg(private.herodle_group_pub(p_groups -> (i::int)) order by o)
                       from jsonb_array_elements_text(p_found) with ordinality t(i, o)), '[]'::jsonb),
    'hints', coalesce((select jsonb_agg(private.herodle_group_hint(p_groups, h) order by o)
                       from jsonb_array_elements(p_hints) with ordinality t(h, o)), '[]'::jsonb),
    'tries', p_tries, 'wrong', p_wrong,
    'solved', jsonb_array_length(p_found) >= jsonb_array_length(p_groups),
    'lost', jsonb_array_length(p_found) < jsonb_array_length(p_groups) and p_wrong >= jsonb_array_length(p_groups))
  || case when jsonb_array_length(p_found) >= jsonb_array_length(p_groups) or p_wrong >= jsonb_array_length(p_groups)
       then jsonb_build_object('groups', private.herodle_groups_public(p_groups)) else '{}'::jsonb end;
$$;
revoke all on function private.herodle_groups_out(jsonb, jsonb, jsonb, jsonb, int) from public, anon, authenticated;

create or replace function private.herodle_groups_state(p_mode text, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  pz  record;
  pr  public.herodle_progress;
begin
  perform private.herodle_guard(p_mode, p_date);
  select * into pz from private.herodle_groups_row(p_mode, p_date);
  select * into pr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode;
  return private.herodle_groups_out(pz.groups, coalesce(pr.found, '[]'::jsonb), coalesce(pr.tries, '[]'::jsonb), coalesce(pr.hints, '[]'::jsonb), coalesce(pr.wrong, 0));
end $$;
revoke all on function private.herodle_groups_state(text, date) from public, anon, authenticated;

-- En korak pravil (čisto; = groups.step / groups.hintStep). p_ids: id-ji, ločeni z vejico, ali 'hint'.
-- Vrne { error } ali { kind, one_away, hit (indeks skupine ali null), found, tries, hints, wrong }.
create or replace function private.herodle_groups_step(p_groups jsonb, p_found jsonb, p_tries jsonb, p_hints jsonb, p_wrong int, p_ids text)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  sz    int := jsonb_array_length(p_groups);
  raw   text[];
  ids   text[];
  hit   int;
  n     int;
  one   boolean := false;
begin
  if jsonb_array_length(p_found) >= sz or p_wrong >= sz then return jsonb_build_object('error', 'finished'); end if;
  if p_ids = 'hint' then
    -- najlažja skupina, ki ni ne najdena ne že razkrita; namig ne sme končati igre
    select min(i) into hit from generate_series(0, sz - 1) i
      where not p_found @> to_jsonb(i) and not exists (select 1 from jsonb_array_elements(p_hints) h where (h ->> 'g')::int = i);
    if hit is null or sz - p_wrong < 2 or jsonb_array_length(p_hints) >= (case when sz = 5 then 2 else 1 end) then
      return jsonb_build_object('error', 'no_hint');
    end if;
    return jsonb_build_object('kind', 'hint', 'one_away', false, 'hit', hit, 'found', p_found, 'tries', p_tries, 'wrong', p_wrong + 1,
      'hints', p_hints || jsonb_build_array(jsonb_build_object('g', hit, 'at', jsonb_array_length(p_tries))));
  end if;
  raw := array(select trim(u) from unnest(string_to_array(left(coalesce(p_ids, ''), 400), ',')) u where trim(u) <> '');
  ids := array(select distinct u from unnest(raw) u order by 1);
  -- veljavni so samo liki skupin, ki še niso najdene
  select count(*) into n from jsonb_array_elements(p_groups) with ordinality g(v, o), jsonb_array_elements_text(g.v -> 'ids') x
    where x = any(ids) and not p_found @> to_jsonb((g.o - 1)::int);
  if cardinality(raw) <> sz or cardinality(ids) <> sz or n <> sz then return jsonb_build_object('error', 'invalid_tiles'); end if;
  -- ponovljen izbor (v katerem koli vrstnem redu) ne stane življenja
  if exists (select 1 from jsonb_array_elements(p_tries) e
             where array(select v from jsonb_array_elements_text(e) v order by v) = ids) then
    return jsonb_build_object('kind', 'repeat', 'one_away', false, 'hit', null, 'found', p_found, 'tries', p_tries, 'hints', p_hints, 'wrong', p_wrong);
  end if;
  for k in 0 .. sz - 1 loop
    select count(*) into n from jsonb_array_elements_text(p_groups -> k -> 'ids') v where v = any(ids);
    if n = sz then hit := k; elsif n = sz - 1 then one := true; end if;
  end loop;
  return jsonb_build_object('kind', case when hit is null then 'wrong' else 'correct' end, 'one_away', hit is null and one, 'hit', hit,
    'found', case when hit is null then p_found else p_found || to_jsonb(hit) end,
    'tries', p_tries || jsonb_build_array(to_jsonb(raw)), 'hints', p_hints,
    'wrong', p_wrong + case when hit is null then 1 else 0 end);
end $$;
revoke all on function private.herodle_groups_step(jsonb, jsonb, jsonb, jsonb, int, text) from public, anon, authenticated;

-- Poskus ali namig (kliče ga herodle_check)
create or replace function private.herodle_groups_check(p_mode text, p_date date, p_ids text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  pz   record;
  pr   public.herodle_progress;
  r    jsonb;
  ats  jsonb;
begin
  perform private.herodle_guard(p_mode, p_date);
  perform 1 from public.profiles p where p.id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
  select * into pz from private.herodle_groups_row(p_mode, p_date);
  insert into public.herodle_progress (user_id, date, mode) values (auth.uid(), p_date, p_mode) on conflict do nothing;
  select * into pr from public.herodle_progress x
    where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode for update;
  r := private.herodle_groups_step(pz.groups, pr.found, pr.tries, pr.hints, pr.wrong, p_ids);
  if r ? 'error' then raise exception '%', r ->> 'error'; end if;
  if r ->> 'kind' <> 'repeat' then
    ats := pr.found_at;
    if r ->> 'kind' = 'correct' then
      -- najdbe pred promptom 69 nimajo časa: null na njihovem mestu
      while jsonb_array_length(ats) < jsonb_array_length(pr.found) loop ats := ats || 'null'::jsonb; end loop;
      ats := ats || to_jsonb(to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    end if;
    update public.herodle_progress x set found = r -> 'found', found_at = ats, tries = r -> 'tries', hints = r -> 'hints', wrong = (r ->> 'wrong')::int,
        solved = jsonb_array_length(r -> 'found') >= jsonb_array_length(pz.groups), updated_at = now()
      where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode;
  end if;
  return private.herodle_groups_out(pz.groups, r -> 'found', r -> 'tries', r -> 'hints', (r ->> 'wrong')::int)
    || jsonb_build_object('kind', r -> 'kind', 'one_away', r -> 'one_away')
    || case r ->> 'kind' when 'correct' then jsonb_build_object('group', private.herodle_group_pub(pz.groups -> ((r ->> 'hit')::int)))
         when 'hint' then jsonb_build_object('hint', private.herodle_group_hint(pz.groups, r -> 'hints' -> -1)) else '{}'::jsonb end;
end $$;
revoke all on function private.herodle_groups_check(text, date, text) from public, anon, authenticated;

-- Današnja mreža: samo premešani id-ji (BREZ skupin)
create or replace function private.herodle_groups_today(p_date date, p_mode text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_mode is null or p_mode not in ('skupine', 'skupine-mega') then raise exception 'invalid_mode'; end if;
  perform private.herodle_guard(p_mode, p_date);
  return (select jsonb_build_object('tiles', to_jsonb(x.tiles)) from private.herodle_groups_row(p_mode, p_date) x);
end $$;
revoke all on function private.herodle_groups_today(date, text) from public, anon;
grant execute on function private.herodle_groups_today(date, text) to authenticated;

create or replace function public.herodle_groups_today(p_date date, p_mode text default 'skupine')
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_groups_today(p_date, p_mode);
$$;
revoke all on function public.herodle_groups_today(date, text) from public, anon;
grant execute on function public.herodle_groups_today(date, text) to authenticated;

-- notranje funkcije (herodle_groups_check, _state, _out …) kliče le security definer koda (herodle_check, herodle_hint,
-- herodle_reveal) — zato zanje NI grant za authenticated.

-- Dan vseh igralcev (= collection.groupsDayAgg): agregat, prvi najditelji (null, če ta še igra) in vrstice brez tajnih polj.
create or replace function private.herodle_groups_day(p_mode text, p_date date)
returns jsonb language sql stable set search_path = '' as $$
  with cfg as (select case when p_mode = 'skupine-mega' then 5 else 4 end as n),
  p as (
    select x.user_id, x.found, x.found_at, x.wrong, x.solved, jsonb_array_length(x.hints) as nh, (x.solved or x.wrong >= cfg.n) as fin
    from public.herodle_progress x, cfg
    where x.mode = p_mode and x.date = p_date and (jsonb_array_length(x.tries) > 0 or jsonb_array_length(x.hints) > 0)
  ),
  c as (select count(*)::int as players, count(*) filter (where fin)::int as finished, count(*) filter (where solved)::int as solved,
          round(avg(wrong) filter (where solved), 1) as avg, count(*) filter (where fin and nh > 0)::int as hinted from p),
  f as (
    select distinct on (v.i) v.i::int + 1 as level, case when p.fin then p.user_id end as user_id
    from p cross join lateral jsonb_array_elements_text(p.found) with ordinality v(i, o)
    where p.found_at ->> (v.o - 1)::int is not null
    order by v.i, p.found_at ->> (v.o - 1)::int
  )
  select jsonb_build_object('players', c.players, 'finished', c.finished, 'solved', c.solved, 'avg', c.avg,
    'pct', round(100.0 * c.solved / nullif(c.finished, 0))::int, 'hinted', round(100.0 * c.hinted / nullif(c.finished, 0))::int,
    'hist', (select jsonb_agg((select count(*) from p where p.fin and case when p.solved then least(cfg.n - 1, p.wrong) else cfg.n end = b)::int order by b)
             from generate_series(0, cfg.n) b),
    'rates', (select jsonb_agg(round(100.0 * (select count(*) from p where p.fin and p.found @> to_jsonb(k)) / nullif(c.finished, 0))::int order by k)
              from generate_series(0, cfg.n - 1) k),
    'first', coalesce((select jsonb_agg(jsonb_build_object('level', f.level, 'user_id', f.user_id) order by f.level) from f), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(case when p.fin
        then jsonb_build_object('user_id', p.user_id, 'found', (select coalesce(jsonb_agg(i::int + 1 order by o), '[]'::jsonb) from jsonb_array_elements_text(p.found) with ordinality t(i, o)),
          'wrong', p.wrong, 'hints', p.nh, 'solved', p.solved)
        else jsonb_build_object('user_id', p.user_id, 'playing', true) end) from (select * from p order by fin desc, solved desc, wrong limit 100) p), '[]'::jsonb))
  from c, cfg;
$$;
revoke all on function private.herodle_groups_day(text, date) from public, anon, authenticated;

-- Ali je klicatelj uganko končal
create or replace function private.herodle_groups_done(p_mode text, p_date date)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = p_mode
    and (x.solved or x.wrong >= case when p_mode = 'skupine-mega' then 5 else 4 end));
$$;
revoke all on function private.herodle_groups_done(text, date) from public, anon, authenticated;

create or replace function private.herodle_groups_friends(p_mode text, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_mode is null or p_mode not in ('skupine', 'skupine-mega') then raise exception 'invalid_mode'; end if;
  perform private.herodle_guard(p_mode, p_date);
  if p_date >= private.herodle_today() and not private.herodle_groups_done(p_mode, p_date) then raise exception 'not_finished'; end if;
  return private.herodle_groups_day(p_mode, p_date);
end $$;
revoke all on function private.herodle_groups_friends(text, date) from public, anon;
grant execute on function private.herodle_groups_friends(text, date) to authenticated;

create or replace function public.herodle_groups_friends(p_mode text, p_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_groups_friends(p_mode, p_date);
$$;
revoke all on function public.herodle_groups_friends(text, date) from public, anon;
grant execute on function public.herodle_groups_friends(text, date) to authenticated;

-- Statistika dneva (kliče jo herodle_day_stats): brez vrstic igralcev; današnja pred koncem samo število igralcev
create or replace function private.herodle_groups_stats(p_mode text, p_date date)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  d jsonb;
begin
  perform private.herodle_guard(p_mode, p_date);
  d := private.herodle_groups_day(p_mode, p_date);
  if p_date >= private.herodle_today() and not private.herodle_groups_done(p_mode, p_date) then
    return jsonb_build_object('players', d -> 'players', 'locked', true);
  end if;
  return d - 'rows' - 'first';
end $$;
revoke all on function private.herodle_groups_stats(text, date) from public, anon, authenticated;

-- ---------------------------------------------------------------- prijave spornih skupin 🚩 (prompt 69)
-- Igralci jih NE berejo (RLS brez pravil); pregleda in zapre jih tools/herodle-reports.mjs s service ključem.
create table if not exists public.herodle_group_reports (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  date        date not null,
  mode        text not null check (mode in ('skupine', 'skupine-mega')),
  group_id    text not null,
  hero_id     text,
  reason      text not null check (reason in ('lik', 'se-en', 'ime', 'drugo')),
  note        text check (char_length(note) <= 200),
  created_at  timestamptz not null default now(),
  resolved    boolean not null default false,
  unique (user_id, date, mode, group_id)
);
alter table public.herodle_group_reports enable row level security;
revoke all on table public.herodle_group_reports from public, anon, authenticated;
grant select, update on table public.herodle_group_reports to service_role;

create or replace function private.herodle_group_report(p_mode text, p_date date, p_level int, p_hero text, p_reason text, p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  pz   record;
  gid  text;
begin
  if p_mode is null or p_mode not in ('skupine', 'skupine-mega') then raise exception 'invalid_mode'; end if;
  perform private.herodle_guard(p_mode, p_date);
  if not private.herodle_groups_done(p_mode, p_date) then raise exception 'not_finished'; end if;
  select * into pz from private.herodle_groups_row(p_mode, p_date);
  select g ->> 'id' into gid from jsonb_array_elements(pz.groups) g where (g ->> 'level')::int = p_level;
  if gid is null or (p_hero is not null and not p_hero = any(pz.tiles)) then raise exception 'invalid_group'; end if;
  if p_reason is null or p_reason not in ('lik', 'se-en', 'ime', 'drugo') then raise exception 'invalid_reason'; end if;
  if exists (select 1 from public.herodle_group_reports r where r.user_id = auth.uid() and r.date = p_date and r.mode = p_mode and r.group_id = gid) then
    raise exception 'already_reported';
  end if;
  if (select count(*) from public.herodle_group_reports r where r.user_id = auth.uid() and r.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'too_many_reports';
  end if;
  insert into public.herodle_group_reports (user_id, date, mode, group_id, hero_id, reason, note)
    values (auth.uid(), p_date, p_mode, gid, p_hero, p_reason, nullif(left(trim(coalesce(p_note, '')), 200), ''));
  return true;
end $$;
revoke all on function private.herodle_group_report(text, date, int, text, text, text) from public, anon;
grant execute on function private.herodle_group_report(text, date, int, text, text, text) to authenticated;

create or replace function public.herodle_group_report(p_mode text, p_date date, p_level int, p_hero text, p_reason text, p_note text)
returns boolean language sql security invoker set search_path = '' as $$
  select private.herodle_group_report(p_mode, p_date, p_level, p_hero, p_reason, p_note);
$$;
revoke all on function public.herodle_group_report(text, date, int, text, text, text) from public, anon;
grant execute on function public.herodle_group_report(text, date, int, text, text, text) to authenticated;

-- Uvoz ugank (SAMO lastnik baze; generira tools/herodle-groups.mjs). Kompakten JSON (n = 16 ali 25 ploščic):
--   { mode?, heroes: [id, …], cats: [[id, label], …], days: [[datum, [n indeksov likov = vrstni red mreže], '0123…' (skupina vsake ploščice), [indeksi kategorij po stopnjah]], …] }
-- mode 'skupine-mega' piše v herodle_groups_mega. Pretekli in današnji dnevi se ne prepišejo; prihodnji se posodobijo.
create or replace function private.herodle_groups_import(p jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  mega   boolean := coalesce(p ->> 'mode', 'skupine') = 'skupine-mega';
  sz     int := case when mega then 5 else 4 end;
  d      jsonb;
  hs     jsonb := p -> 'heroes';
  cs     jsonb := p -> 'cats';
  tl     text[];
  dg     text;
  grp    jsonb;
  k      int;
  c      jsonb;
  ins    int := 0;
  today  date := private.herodle_today();
begin
  for d in select * from jsonb_array_elements(p -> 'days') loop
    tl := array(select hs ->> (x::int) from jsonb_array_elements_text(d -> 1) with ordinality t(x, o) order by o);
    dg := d ->> 2;
    if cardinality(tl) <> sz * sz or length(dg) <> sz * sz or (select count(distinct u) from unnest(tl) u) <> sz * sz then raise exception 'invalid_day %', d ->> 0; end if;
    if exists (select 1 from unnest(tl) u where not exists (select 1 from public.herodle_heroes h where h.id = u)) then
      raise exception 'unknown_hero %', d ->> 0;
    end if;
    grp := '[]'::jsonb;
    for k in 0 .. sz - 1 loop
      c := cs -> ((d -> 3 ->> k)::int);
      grp := grp || jsonb_build_array(jsonb_build_object('id', c ->> 0, 'label', c ->> 1, 'level', k + 1,
        'ids', to_jsonb(array(select tl[i] from generate_series(1, sz * sz) i where substr(dg, i, 1) = k::text order by i))));
    end loop;
    if exists (select 1 from jsonb_array_elements(grp) g where jsonb_array_length(g -> 'ids') <> sz or g ->> 'id' is null) then raise exception 'invalid_day %', d ->> 0; end if;
    if mega then
      insert into public.herodle_groups_mega (date, tiles, groups) values ((d ->> 0)::date, tl, grp)
        on conflict (date) do update set tiles = excluded.tiles, groups = excluded.groups, created_at = now()
        where public.herodle_groups_mega.date > today;
    else
      insert into public.herodle_groups (date, tiles, groups) values ((d ->> 0)::date, tl, grp)
        on conflict (date) do update set tiles = excluded.tiles, groups = excluded.groups, created_at = now()
        where public.herodle_groups.date > today;
    end if;
    ins := ins + 1;
  end loop;
  return ins;
end $$;
revoke all on function private.herodle_groups_import(jsonb) from public, anon, authenticated;

-- =====================================================================
--  PROMPT 68 — Vsiljivec 🕵️ (5 rund po 5 likov) in Časovni trak ⏳ (5 likov po letu), od private.herodle_v4_from()
--
--  herodle_oddone          rounds = [{ ids[5] (premešani), odd, label, reason }] × 5; NI berljiva
--  herodle_timeline        ids = pravilni vrstni red, key = 'comic' (prvi strip) | 'mcu' (debi v MCU); NI berljiva
--    Uganke ustvari tools/herodle-oddone.mjs s SKRIVNIM seedom (okolje HERODLE_PUZZLES_SEED, nikoli v repo) in jih uvozita
--    private.herodle_oddone_import / herodle_timeline_import (samo lastnik baze; pretekli in današnji dnevi se ne prepišejo).
--  herodle_progress        'vsiljivec': tries = [{ r, id, ok, ms }], wrong = napačni · 'trak': tries = [[5 id-jev], …], wrong = napačni poskusi
--                          (čas meri odjemalec na časten način, strežnik ga le shrani)
--  RPC:
--    herodle_oddone_today(p_date)     → { rounds: [[5 id-jev] × 5] } (brez vsiljivca, kategorije in razloga)
--    herodle_timeline_today(p_date)   → { tiles, key } (premešano s skrivno soljo)
--    herodle_check('vsiljivec', d, 'runda:id:ms') → { answer, answers, … }; ista runda drugič → already_answered
--    herodle_check('trak', d, 'a,b,c,d,e')        → { kind: try|repeat, tries, colors, solved, lost, ids? }
--    herodle_hint(način, d)           → stanje po osvežitvi (rešitev le za odgovorjene runde / po koncu)
--    herodle_reveal(način, d)         → cela uganka samo za pretekle dneve (arhiv)
--  Pravila so enaka step() v games/herodle/oddone.js in timeline.js — pri spremembi popravi obe.
-- =====================================================================
create table if not exists public.herodle_oddone (
  date        date primary key,
  rounds      jsonb not null check (jsonb_typeof(rounds) = 'array' and jsonb_array_length(rounds) = 5),
  created_at  timestamptz not null default now()
);
create table if not exists public.herodle_timeline (
  date        date primary key,
  ids         text[] not null check (cardinality(ids) = 5),
  key         text not null check (key in ('comic', 'mcu')),
  created_at  timestamptz not null default now()
);
alter table public.herodle_oddone enable row level security;
alter table public.herodle_timeline enable row level security;
-- brez pravil: uganki berejo SAMO security definer funkcije spodaj
revoke all on table public.herodle_oddone from public, anon, authenticated;
revoke all on table public.herodle_timeline from public, anon, authenticated;

-- ---------------------------------------------------------------- Vsiljivec
-- Stanje igralca: odgovorjene runde z rešitvijo (neodgovorjene ostanejo skrite)
create or replace function private.herodle_oddone_out(p_rounds jsonb, p_tries jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  with a as (
    select t || jsonb_build_object('odd', p_rounds -> (t ->> 'r')::int -> 'odd', 'label', p_rounds -> (t ->> 'r')::int -> 'label',
      'reason', p_rounds -> (t ->> 'r')::int -> 'reason') as j, (t ->> 'r')::int as r, (t ->> 'ok')::boolean as ok
    from jsonb_array_elements(p_tries) t
  )
  select jsonb_build_object('answers', coalesce(jsonb_agg(a.j order by a.r), '[]'::jsonb), 'correct', count(*) filter (where a.ok)::int,
    'solved', count(*) >= 5 and count(*) filter (where a.ok) >= 4, 'lost', count(*) >= 5 and count(*) filter (where a.ok) < 4) from a;
$$;
revoke all on function private.herodle_oddone_out(jsonb, jsonb) from public, anon, authenticated;

create or replace function private.herodle_oddone_state(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  rs  jsonb;
  tr  jsonb;
begin
  perform private.herodle_guard('vsiljivec', p_date);
  select x.rounds into rs from public.herodle_oddone x where x.date = p_date;
  if rs is null then raise exception 'no_puzzle'; end if;
  select x.tries into tr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = 'vsiljivec';
  return private.herodle_oddone_out(rs, coalesce(tr, '[]'::jsonb));
end $$;
revoke all on function private.herodle_oddone_state(date) from public, anon, authenticated;

-- Odgovor (kliče ga herodle_check). p_arg: 'runda:id' ali 'runda:id:ms'
create or replace function private.herodle_oddone_check(p_date date, p_arg text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  rs   jsonb;
  pr   public.herodle_progress;
  m    text[];
  r    int;
  ans  jsonb;
  t    jsonb;
  res  jsonb;
begin
  perform private.herodle_guard('vsiljivec', p_date);
  perform 1 from public.profiles p where p.id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
  select x.rounds into rs from public.herodle_oddone x where x.date = p_date;
  if rs is null then raise exception 'no_puzzle'; end if;
  m := regexp_match(coalesce(p_arg, ''), '^([0-4]):([a-z0-9-]{2,40})(?::([0-9]{1,7}))?$');
  if m is null then raise exception 'invalid_round'; end if;
  r := m[1]::int;
  if not (rs -> r -> 'ids') ? m[2] then raise exception 'invalid_round'; end if;
  insert into public.herodle_progress (user_id, date, mode) values (auth.uid(), p_date, 'vsiljivec') on conflict do nothing;
  select * into pr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = 'vsiljivec' for update;
  if jsonb_array_length(pr.tries) >= 5 then raise exception 'finished'; end if;
  if exists (select 1 from jsonb_array_elements(pr.tries) e where (e ->> 'r')::int = r) then raise exception 'already_answered'; end if;
  ans := jsonb_build_object('r', r, 'id', m[2], 'ok', (rs -> r ->> 'odd') = m[2], 'ms', least(600000, coalesce(m[3], '0')::int));
  t := pr.tries || jsonb_build_array(ans);
  res := private.herodle_oddone_out(rs, t);
  update public.herodle_progress x set tries = t, wrong = jsonb_array_length(t) - (res ->> 'correct')::int, solved = (res ->> 'solved')::boolean, updated_at = now()
    where x.user_id = auth.uid() and x.date = p_date and x.mode = 'vsiljivec';
  return res || jsonb_build_object('answer', (select e from jsonb_array_elements(res -> 'answers') e where (e ->> 'r')::int = r));
end $$;
revoke all on function private.herodle_oddone_check(date, text) from public, anon, authenticated;

create or replace function private.herodle_oddone_today(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  rs  jsonb;
begin
  perform private.herodle_guard('vsiljivec', p_date);
  select x.rounds into rs from public.herodle_oddone x where x.date = p_date;
  if rs is null then raise exception 'no_puzzle'; end if;
  return jsonb_build_object('rounds', (select jsonb_agg(e -> 'ids' order by o) from jsonb_array_elements(rs) with ordinality t(e, o)));
end $$;
revoke all on function private.herodle_oddone_today(date) from public, anon;
grant execute on function private.herodle_oddone_today(date) to authenticated;

create or replace function public.herodle_oddone_today(p_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_oddone_today(p_date);
$$;
revoke all on function public.herodle_oddone_today(date) from public, anon;
grant execute on function public.herodle_oddone_today(date) to authenticated;

-- ---------------------------------------------------------------- Časovni trak
-- Barve poskusa: 'g' pravo mesto, 'y' sosednje (±1), 'r' dlje (= colorsFor)
create or replace function private.herodle_timeline_colors(p_ids text[], p_order jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_agg(case abs(array_position(p_ids, v) - o::int) when 0 then 'g' when 1 then 'y' else 'r' end order by o)
  from jsonb_array_elements_text(p_order) with ordinality t(v, o);
$$;
revoke all on function private.herodle_timeline_colors(text[], jsonb) from public, anon, authenticated;

create or replace function private.herodle_timeline_out(p_ids text[], p_tries jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  with s as (select coalesce(p_tries -> -1 = to_jsonb(p_ids), false) as solved, jsonb_array_length(p_tries) as n)
  select jsonb_build_object('tries', p_tries, 'solved', s.solved, 'lost', not s.solved and s.n >= 3,
    'colors', coalesce((select jsonb_agg(private.herodle_timeline_colors(p_ids, e) order by o) from jsonb_array_elements(p_tries) with ordinality t(e, o)), '[]'::jsonb))
    || case when s.solved or s.n >= 3 then jsonb_build_object('ids', to_jsonb(p_ids)) else '{}'::jsonb end
  from s;
$$;
revoke all on function private.herodle_timeline_out(text[], jsonb) from public, anon, authenticated;

create or replace function private.herodle_timeline_state(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  sol  text[];
  tr   jsonb;
begin
  perform private.herodle_guard('trak', p_date);
  select x.ids into sol from public.herodle_timeline x where x.date = p_date;
  if sol is null then raise exception 'no_puzzle'; end if;
  select x.tries into tr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = 'trak';
  return private.herodle_timeline_out(sol, coalesce(tr, '[]'::jsonb));
end $$;
revoke all on function private.herodle_timeline_state(date) from public, anon, authenticated;

-- Poskus (kliče ga herodle_check). p_arg: 5 id-jev od najstarejšega do najnovejšega, ločenih z vejico
create or replace function private.herodle_timeline_check(p_date date, p_arg text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  sol   text[];
  pr    public.herodle_progress;
  ord   text[] := string_to_array(left(coalesce(p_arg, ''), 400), ',');
  prev  jsonb;
  st    jsonb;
  t     jsonb;
begin
  perform private.herodle_guard('trak', p_date);
  perform 1 from public.profiles p where p.id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
  select x.ids into sol from public.herodle_timeline x where x.date = p_date;
  if sol is null then raise exception 'no_puzzle'; end if;
  if cardinality(ord) <> 5 or not (ord @> sol and ord <@ sol) then raise exception 'invalid_order'; end if;
  insert into public.herodle_progress (user_id, date, mode) values (auth.uid(), p_date, 'trak') on conflict do nothing;
  select * into pr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = 'trak' for update;
  st := private.herodle_timeline_out(sol, pr.tries);
  if (st ->> 'solved')::boolean or (st ->> 'lost')::boolean then raise exception 'finished'; end if;
  -- ponovljena razvrstitev ne stane poskusa
  if pr.tries @> jsonb_build_array(to_jsonb(ord)) and exists (select 1 from jsonb_array_elements(pr.tries) e where e = to_jsonb(ord)) then
    return st || jsonb_build_object('kind', 'repeat');
  end if;
  -- zelena mesta zadnjega poskusa so zaklenjena
  prev := pr.tries -> -1;
  if prev is not null and exists (select 1 from generate_series(1, 5) i where prev ->> (i - 1) = sol[i] and ord[i] <> sol[i]) then raise exception 'invalid_order'; end if;
  t := pr.tries || jsonb_build_array(to_jsonb(ord));
  st := private.herodle_timeline_out(sol, t);
  update public.herodle_progress x set tries = t, solved = (st ->> 'solved')::boolean,
      wrong = jsonb_array_length(t) - case when (st ->> 'solved')::boolean then 1 else 0 end, updated_at = now()
    where x.user_id = auth.uid() and x.date = p_date and x.mode = 'trak';
  return st || jsonb_build_object('kind', 'try');
end $$;
revoke all on function private.herodle_timeline_check(date, text) from public, anon, authenticated;

-- Premešan vrstni red (stalen za dan, iz skrivne soli; nikoli že pravilen)
create or replace function private.herodle_timeline_tiles(p_date date, p_ids text[])
returns text[] language sql stable security definer set search_path = '' as $$
  with s as (select array_agg(u order by md5(x.salt || 'trak' || p_date::text || u)) as a from private.herodle_secret x, unnest(p_ids) u where x.id = 1)
  select case when s.a = p_ids then array(select p_ids[i] from generate_series(5, 1, -1) i) else s.a end from s;
$$;
revoke all on function private.herodle_timeline_tiles(date, text[]) from public, anon, authenticated;

create or replace function private.herodle_timeline_today(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  pz  public.herodle_timeline;
begin
  perform private.herodle_guard('trak', p_date);
  select * into pz from public.herodle_timeline x where x.date = p_date;
  if not found then raise exception 'no_puzzle'; end if;
  return jsonb_build_object('tiles', to_jsonb(private.herodle_timeline_tiles(p_date, pz.ids)), 'key', pz.key);
end $$;
revoke all on function private.herodle_timeline_today(date) from public, anon;
grant execute on function private.herodle_timeline_today(date) to authenticated;

create or replace function public.herodle_timeline_today(p_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_timeline_today(p_date);
$$;
revoke all on function public.herodle_timeline_today(date) from public, anon;
grant execute on function public.herodle_timeline_today(date) to authenticated;

-- Cela uganka (arhiv): kliče jo herodle_reveal PO preverjanju, da je dan pretekel
create or replace function private.herodle_puzzle_full(p_mode text, p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  res  jsonb;
begin
  if p_mode = 'vsiljivec' then
    select jsonb_build_object('rounds', x.rounds) into res from public.herodle_oddone x where x.date = p_date;
  else
    select jsonb_build_object('ids', to_jsonb(x.ids), 'key', x.key, 'tiles', to_jsonb(private.herodle_timeline_tiles(p_date, x.ids))) into res
      from public.herodle_timeline x where x.date = p_date;
  end if;
  if res is null then raise exception 'no_puzzle'; end if;
  return res;
end $$;
revoke all on function private.herodle_puzzle_full(text, date) from public, anon, authenticated;

-- ---------------------------------------------------------------- uvoz (SAMO lastnik baze; tools/herodle-oddone.mjs)
-- Kompakten zapis: lik in oznaka sta dvomestni osnovi 36. Liki so indeksi v seznamu id-jev po abecedi (collate "C");
-- p_heroes = md5 tega seznama, p_md5 = md5(p_data) — napačno prilepljeni ali zastareli podatki se zavrnejo.
create or replace function private.herodle_b36(p text)
returns int language sql immutable set search_path = '' as $$
  select (strpos('0123456789abcdefghijklmnopqrstuvwxyz', substr(p, 1, 1)) - 1) * 36 + strpos('0123456789abcdefghijklmnopqrstuvwxyz', substr(p, 2, 1)) - 1;
$$;
revoke all on function private.herodle_b36(text) from public, anon, authenticated;

create or replace function private.herodle_import_heroes(p_heroes text, p_data text, p_md5 text)
returns text[] language plpgsql stable set search_path = '' as $$
declare
  hs  text[];
begin
  if md5(p_data) is distinct from p_md5 then raise exception 'bad_checksum'; end if;
  select array_agg(h.id order by h.id collate "C") into hs from public.herodle_heroes h;
  if md5(array_to_string(hs, ',')) is distinct from p_heroes then raise exception 'heroes_changed'; end if;
  return hs;
end $$;
revoke all on function private.herodle_import_heroes(text, text, text) from public, anon, authenticated;

-- Razlog za vsiljivca (= reasonText v oddone.js)
create or replace function private.herodle_oddone_reason(p_label text, p_decoy text, p_universe text)
returns text language sql immutable set search_path = '' as $$
  select case when p_decoy is not null then '»' || translate(p_decoy, '»«', '›‹') || '« velja za vseh pet, »' || translate(p_label, '»«', '›‹') || '« le za štiri.'
    when p_universe is not null then 'Isti univerzum (' || p_universe || '), a ni član: »' || translate(p_label, '»«', '›‹') || '«.'
    else 'Ni član: »' || translate(p_label, '»«', '›‹') || '«.' end;
$$;
revoke all on function private.herodle_oddone_reason(text, text, text) from public, anon, authenticated;

-- Vsiljivec: 75 znakov na dan = 5 rund × (5 likov po 2 znaka + mesto vsiljivca 0–4 + kategorija + zavajajoča kategorija | 'zu' isti univerzum | 'zz' nič)
create or replace function private.herodle_oddone_import(p_from date, p_labels jsonb, p_data text, p_heroes text, p_md5 text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  hs   text[] := private.herodle_import_heroes(p_heroes, p_data, p_md5);
  n    int := length(p_data) / 75;
  i    int;
  k    int;
  s    text;
  x    text;
  ids  text[];
  odd  text;
  lab  text;
  rs   jsonb;
begin
  if n < 1 or length(p_data) <> n * 75 then raise exception 'bad_length'; end if;
  for i in 0..n - 1 loop
    rs := '[]'::jsonb;
    for k in 0..4 loop
      s := substr(p_data, i * 75 + k * 15 + 1, 15);
      ids := array(select hs[private.herodle_b36(substr(s, j * 2 + 1, 2)) + 1] from generate_series(0, 4) j order by j);
      odd := ids[substr(s, 11, 1)::int + 1];
      lab := p_labels ->> private.herodle_b36(substr(s, 12, 2));
      x := substr(s, 14, 2);
      if cardinality(array_remove(ids, null)) <> 5 or odd is null or lab is null then raise exception 'invalid_day %', p_from + i; end if;
      rs := rs || jsonb_build_array(jsonb_build_object('ids', to_jsonb(ids), 'odd', odd, 'label', lab, 'reason', private.herodle_oddone_reason(lab,
        case when x not in ('zu', 'zz') then p_labels ->> private.herodle_b36(x) end,
        case when x = 'zu' then (select h.universe from public.herodle_heroes h where h.id = odd) end)));
    end loop;
    insert into public.herodle_oddone (date, rounds) values (p_from + i, rs)
      on conflict (date) do update set rounds = excluded.rounds, created_at = now() where public.herodle_oddone.date > private.herodle_today();
  end loop;
  return n;
end $$;
revoke all on function private.herodle_oddone_import(date, jsonb, text, text, text) from public, anon, authenticated;

-- Trak: 31 znakov na dan = merilo ('c' | 'm') + 3 različice po 5 likov v pravilnem vrstnem redu. Vzame prvo različico brez
-- likov, ki so ta dan lik dneva v kateri koli Klasiki (da letnica ne izda odgovora), in preveri, da leta strogo naraščajo.
create or replace function private.herodle_timeline_import(p_from date, p_data text, p_heroes text, p_md5 text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  hs    text[] := private.herodle_import_heroes(p_heroes, p_data, p_md5);
  n     int := length(p_data) / 31;
  i     int;
  v     int;
  s     text;
  k     text;
  ids   text[];
  pick  text[];
  ys    int[];
begin
  if n < 1 or length(p_data) <> n * 31 then raise exception 'bad_length'; end if;
  for i in 0..n - 1 loop
    s := substr(p_data, i * 31 + 1, 31);
    k := case substr(s, 1, 1) when 'm' then 'mcu' when 'c' then 'comic' end;
    pick := null;
    for v in 0..2 loop
      ids := array(select hs[private.herodle_b36(substr(s, 2 + v * 10 + j * 2, 2)) + 1] from generate_series(0, 4) j order by j);
      ys := array(select case k when 'mcu' then h.mcu_debut else h.first_comic end
        from unnest(ids) with ordinality t(u, o) join public.herodle_heroes h on h.id = t.u order by t.o);
      if cardinality(array_remove(ys, null)) <> 5 or exists (select 1 from generate_series(2, 5) j where ys[j] <= ys[j - 1]) then raise exception 'invalid_day %', p_from + i; end if;
      if not exists (select 1 from public.herodle_daily d where d.date = p_from + i and d.mode like 'klasika%' and d.hero_id = any(ids)) then
        pick := ids; exit;
      end if;
    end loop;
    if pick is null then raise exception 'all_variants_conflict %', p_from + i; end if;
    insert into public.herodle_timeline (date, ids, key) values (p_from + i, pick, k)
      on conflict (date) do update set ids = excluded.ids, key = excluded.key, created_at = now() where public.herodle_timeline.date > private.herodle_today();
  end loop;
  return n;
end $$;
revoke all on function private.herodle_timeline_import(date, text, text, text) from public, anon, authenticated;

-- =====================================================================
--  PROMPT 71 — liga tedna 🏆
--
--  herodle_league(p_week)  tedenska lestvica čez vse dnevne načine iz public.game_scores (seed 'datum:način'); teden = ponedeljek–nedelja.
--  Točke za mesto v lestvici načina: 10, 8, 6, 5, 4, 3, 2, 2, 2, 2, nižje 1; enak rezultat = isto mesto; nerešeno (Vsiljivec < 4/5,
--  Trak ✗) 0. Vrstni red: točke, več 1. mest, manj poskusov. ISTA pravila kot leagueTable v games/herodle/league.js.
--  Vrne samo, kar se da sešteti iz javnih lestvic (game_scores bere vsak prijavljen); lika dneva ali poskusov ne razkrije.
-- =====================================================================
create or replace function private.herodle_league(p_week date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  today  date := private.herodle_today();
  wk     date := date_trunc('week', coalesce(p_week, private.herodle_today())::timestamp)::date;
  res    jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if wk > today or wk < date '2026-11-16' then raise exception 'invalid_date'; end if;
  with b as (
    select g::date as day, m.mode, to_char(g, 'YYYY-MM-DD') || ':' || m.mode as seed
    from generate_series(wk::timestamp, least(wk + 6, today)::timestamp, interval '1 day') g
      cross join unnest(array['klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta',
        'skupine', 'skupine-mega', 'vsiljivec', 'trak']) as m(mode)
    where (m.mode <> 'skupine-mega' or extract(isodow from g) = 7)
      and (m.mode not in ('opis', 'silhueta') or g::date >= private.herodle_v3_from())
      and (m.mode not in ('vsiljivec', 'trak') or g::date >= private.herodle_v4_from())
  ), s as (
    select b.day, b.mode, g.user_id, min(g.score) as score
    from b join public.game_scores g on g.game = 'herodle' and g.seed = b.seed
      join public.profiles p on p.id = g.user_id and p.kind = 'igralec'
    where (b.mode <> 'vsiljivec' or g.score < 2000000) and (b.mode <> 'trak' or g.score <= 3)
    group by b.day, b.mode, g.user_id
  ), r as (
    select s.*, (rank() over (partition by s.day, s.mode order by s.score))::int as place from s
  ), x as (
    select r.day, r.mode, r.user_id, r.place,
      coalesce((array[10, 8, 6, 5, 4, 3, 2, 2, 2, 2])[r.place], 1) as pts,
      case when r.mode = 'vsiljivec' then floor(r.score / 1000000.0)::int + 1
        when r.mode in ('skupine', 'skupine-mega') then r.score + 1 else r.score end as tries
    from r
  ), u as (
    select x.user_id, sum(x.pts)::int as points, count(*) filter (where x.place = 1)::int as wins, sum(x.tries)::bigint as tries
    from x group by x.user_id
  ), o as (
    select u.*, (rank() over (order by u.points desc, u.wins desc, u.tries))::int as place,
      row_number() over (order by u.points desc, u.wins desc, u.tries, u.user_id) as rn
    from u
  )
  select jsonb_build_object('week', wk, 'final', wk + 7 <= today, 'players', (select count(*) from o)::int,
    'rows', coalesce(jsonb_agg(jsonb_build_object(
      'user_id', o.user_id, 'nickname', p.nickname, 'avatar', p.avatar, 'equipped', p.equipped,
      'points', o.points, 'wins', o.wins, 'tries', o.tries, 'place', o.place,
      'modes', (select jsonb_object_agg(q.mode, q.pts) from (select x.mode, sum(x.pts)::int as pts from x where x.user_id = o.user_id group by x.mode) q),
      'today', (select coalesce(jsonb_object_agg(x.mode, x.pts), '{}'::jsonb) from x where x.user_id = o.user_id and x.day = today)
    ) order by o.rn), '[]'::jsonb)) into res
  from o join public.profiles p on p.id = o.user_id
  where o.rn <= 50 or o.user_id = uid;
  return res;
end $$;
revoke all on function private.herodle_league(date) from public, anon;
grant execute on function private.herodle_league(date) to authenticated;

create or replace function public.herodle_league(p_week date default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_league(p_week);
$$;
revoke all on function public.herodle_league(date) from public, anon;
grant execute on function public.herodle_league(date) to authenticated;
