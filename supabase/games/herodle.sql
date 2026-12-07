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
--  herodle_groups          uganke načina Skupine (prompt 43, konec datoteke); za anon/authenticated NI berljiva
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
  mode     text not null check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  hero_id  text not null references public.herodle_heroes(id),
  primary key (date, mode)
);
-- 2. faza: novi načini (za obstoječo tabelo)
alter table public.herodle_daily drop constraint if exists herodle_daily_mode_check;
alter table public.herodle_daily add constraint herodle_daily_mode_check
  check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
create index if not exists herodle_daily_mode_date on public.herodle_daily (mode, date);
create index if not exists herodle_daily_hero on public.herodle_daily (hero_id);
alter table public.herodle_daily enable row level security;
-- brez pravil: razpored berejo SAMO security definer funkcije spodaj
revoke all on table public.herodle_daily from public, anon, authenticated;

-- ---------------------------------------------------------------- predaje
create table if not exists public.herodle_giveups (
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  date        date not null,
  mode        text not null check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  created_at  timestamptz not null default now(),
  primary key (user_id, date, mode)
);
alter table public.herodle_giveups drop constraint if exists herodle_giveups_mode_check;
alter table public.herodle_giveups add constraint herodle_giveups_mode_check
  check (mode in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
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
  mode        text not null check (mode in ('emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine')),
  wrong       int not null default 0 check (wrong between 0 and 1000),
  solved      boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (user_id, date, mode)
);
-- prompt 43: Skupine (found = indeksi najdenih skupin po vrsti, tries = vsi poskusi po 4 id-je)
alter table public.herodle_progress add column if not exists found jsonb not null default '[]'::jsonb;
alter table public.herodle_progress add column if not exists tries jsonb not null default '[]'::jsonb;
alter table public.herodle_progress drop constraint if exists herodle_progress_mode_check;
alter table public.herodle_progress add constraint herodle_progress_mode_check check (mode in ('emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine'));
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

-- Napolni razpored: SAMO manjkajoči dnevi (pretekli se nikoli ne spremenijo, tudi ko dodaš like).
-- Za vsak dan in način izbere lik iz bazena izmed likov, ki se v tem načinu niso pojavili v zadnjih
-- min(n − 1, 120, ⌊0,7 · n⌋) dneh (n = velikost bazena; prompt 41, kot logic.fillWindow), najprej po
-- razdalji prepoznavnosti do težavnosti dne (private.herodle_fame_dist), nato po md5(salt || mode || date || id). Mešani bazen se
-- (če gre) izogne liku, ki je isti dan v Samo MCU / Samo DC; načini z namigi (2. faza) pa liku, ki je
-- isti dan v katerem koli prej izbranem načinu. Vrstni red načinov je del razporeda — ne spreminjaj ga.
create or replace function private.herodle_fill(p_from date, p_days int)
returns int language plpgsql security definer set search_path = '' as $$
declare
  s     text;
  d     date;
  m     text;
  n     int;
  win   int;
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
      select count(*) into n from public.herodle_heroes h where private.herodle_in_pool(m, h.universe, h.in_mcu) and private.herodle_target_ok(m, h.id);
      if n = 0 then continue; end if;
      win := least(n - 1, 120, floor(n * 0.7)::int);
      select h.id into pick from public.herodle_heroes h
        where private.herodle_in_pool(m, h.universe, h.in_mcu) and private.herodle_target_ok(m, h.id)
          and h.id not in (select x.hero_id from public.herodle_daily x where x.mode = m and x.date >= d - win and x.date < d)
          and (m in ('klasika-mcu', 'klasika-dc') or h.id not in (select x.hero_id from public.herodle_daily x where x.date = d and x.mode <> m))
        order by private.herodle_fame_dist(h.fame, d), md5(s || m || d::text || h.id)
        limit 1;
      if pick is null then
        select h.id into pick from public.herodle_heroes h
          where private.herodle_in_pool(m, h.universe, h.in_mcu) and private.herodle_target_ok(m, h.id)
            and h.id not in (select x.hero_id from public.herodle_daily x where x.mode = m and x.date >= d - win and x.date < d)
          order by private.herodle_fame_dist(h.fame, d), md5(s || m || d::text || h.id)
          limit 1;
      end if;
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
  if p_mode is null or p_mode not in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta', 'skupine') then raise exception 'invalid_mode'; end if;
  if p_date is null or p_date < date '2026-11-22' then raise exception 'invalid_date'; end if;
  -- prompt 67: Opis in Silhueta imata dnevne uganke šele od MODES_V3_FROM (logic.js)
  if p_mode in ('opis', 'silhueta') and p_date < private.herodle_v3_from() then raise exception 'invalid_date'; end if;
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
  if p_mode = 'skupine' then return private.herodle_groups_check(p_date, p_hero_id); end if;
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
  if p_mode = 'skupine' then
    -- Skupine nimajo predaje: rešitev le za pretekle dni (arhiv)
    if p_date >= private.herodle_today() then raise exception 'not_past'; end if;
    if not exists (select 1 from public.herodle_groups x where x.date = p_date) then raise exception 'no_puzzle'; end if;
    return (select jsonb_build_object('tiles', to_jsonb(x.tiles), 'groups', private.herodle_groups_public(x.groups))
      from public.herodle_groups x where x.date = p_date);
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
  if p_mode = 'skupine' then return private.herodle_groups_state(p_date); end if;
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
--    herodle_herodex_counts()            [{user_id, n}] — samo ŠTEVILA odkritih (do 50 igralcev), ne seznam likov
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
create or replace function private.herodle_herodex_counts()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('user_id', t.user_id, 'n', t.n) order by t.n desc), '[]'::jsonb)
    from (select c.user_id, count(*)::int as n from public.herodle_collection c
          where c.tier >= 1 group by c.user_id order by n desc limit 50) t);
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
  if p_mode not in ('klasika', 'klasika-mcu', 'klasika-dc', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta') then raise exception 'invalid_mode'; end if;
  if p_date is null or p_date > today or p_date < date '2026-11-22' then raise exception 'invalid_date'; end if;
  if p_mode in ('opis', 'silhueta') and p_date < private.herodle_v3_from() then raise exception 'invalid_date'; end if;
  v_key := 'g:' || p_mode || ':' || to_char(p_date, 'YYYY-MM-DD');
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
--  PROMPT 43 — način Skupine 👥 (16 likov, 4 skrite skupine po 4)
--
--  herodle_groups          uganka dneva: tiles (16 premešanih id-jev) + groups [{ id, label, level, ids[4] }] po stopnjah;
--                          za anon/authenticated NI berljiva. Ustvari jo tools/herodle-groups.mjs s SKRIVNIM seedom
--                          (okolje HERODLE_GROUPS_SEED, nikoli v repo) prek private.herodle_groups_import (samo lastnik baze).
--                          Uvoz je idempotenten; pretekli in današnji dnevi se nikoli ne prepišejo.
--  herodle_progress        za 'skupine': wrong = napake, found = indeksi najdenih skupin (po vrsti), tries = poskusi
--  RPC:
--    herodle_groups_today(p_date)            → { tiles } (samo premešani id-ji, brez skupin)
--    herodle_check('skupine', p_date, 'a,b,c,d') → { kind: correct|wrong|repeat, one_away, group?, found, tries, wrong, solved, lost, groups? }
--                                              (groups = vse skupine šele, ko je uganka rešena ali izgubljena; po 4 napakah → 'finished')
--    herodle_hint('skupine', p_date)         → isto stanje (osvežitev strani)
--    herodle_reveal('skupine', p_date)       → { tiles, groups } samo za pretekle dneve (arhiv)
--  Pravila so enaka groups.step v games/herodle/groups.js (4 življenja, »ena manjka« = 3 od 4, ponovljen izbor ne stane).
-- =====================================================================
create table if not exists public.herodle_groups (
  date        date primary key,
  tiles       text[] not null check (cardinality(tiles) = 16),
  groups      jsonb not null check (jsonb_typeof(groups) = 'array' and jsonb_array_length(groups) = 4),
  created_at  timestamptz not null default now()
);
alter table public.herodle_groups enable row level security;
-- brez pravil: uganke berejo SAMO security definer funkcije spodaj
revoke all on table public.herodle_groups from public, anon, authenticated;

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

-- Stanje igralca: najdene skupine (po vrsti), poskusi, napake; vse skupine šele po koncu
create or replace function private.herodle_groups_out(p_groups jsonb, p_found jsonb, p_tries jsonb, p_wrong int)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'found', coalesce((select jsonb_agg(private.herodle_group_pub(p_groups -> (i::int)) order by o)
                       from jsonb_array_elements_text(p_found) with ordinality t(i, o)), '[]'::jsonb),
    'tries', p_tries, 'wrong', p_wrong,
    'solved', jsonb_array_length(p_found) >= 4,
    'lost', jsonb_array_length(p_found) < 4 and p_wrong >= 4)
  || case when jsonb_array_length(p_found) >= 4 or p_wrong >= 4
       then jsonb_build_object('groups', private.herodle_groups_public(p_groups)) else '{}'::jsonb end;
$$;
revoke all on function private.herodle_groups_out(jsonb, jsonb, jsonb, int) from public, anon, authenticated;

create or replace function private.herodle_groups_state(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  pz  public.herodle_groups;
  pr  public.herodle_progress;
begin
  perform private.herodle_guard('skupine', p_date);
  select * into pz from public.herodle_groups x where x.date = p_date;
  if not found then raise exception 'no_puzzle'; end if;
  select * into pr from public.herodle_progress x where x.user_id = auth.uid() and x.date = p_date and x.mode = 'skupine';
  return private.herodle_groups_out(pz.groups, coalesce(pr.found, '[]'::jsonb), coalesce(pr.tries, '[]'::jsonb), coalesce(pr.wrong, 0));
end $$;
revoke all on function private.herodle_groups_state(date) from public, anon, authenticated;

-- Poskus (kliče ga herodle_check). p_ids: 4 id-ji, ločeni z vejico.
create or replace function private.herodle_groups_check(p_date date, p_ids text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  pz     public.herodle_groups;
  pr     public.herodle_progress;
  raw    text[];
  ids    text[];
  done   text[];
  k      int;
  n      int;
  hit    int;
  one    boolean := false;
  f      jsonb;
  t      jsonb;
  w      int;
begin
  perform private.herodle_guard('skupine', p_date);
  perform 1 from public.profiles p where p.id = auth.uid();
  if not found then raise exception 'no_profile'; end if;
  select * into pz from public.herodle_groups x where x.date = p_date;
  if not found then raise exception 'no_puzzle'; end if;
  raw := array(select trim(u) from unnest(string_to_array(left(coalesce(p_ids, ''), 400), ',')) u where trim(u) <> '');
  ids := array(select distinct u from unnest(raw) u order by 1);
  insert into public.herodle_progress (user_id, date, mode) values (auth.uid(), p_date, 'skupine') on conflict do nothing;
  select * into pr from public.herodle_progress x
    where x.user_id = auth.uid() and x.date = p_date and x.mode = 'skupine' for update;
  if jsonb_array_length(pr.found) >= 4 or pr.wrong >= 4 then raise exception 'finished'; end if;
  done := array(select jsonb_array_elements_text(pz.groups -> (i::int) -> 'ids') from jsonb_array_elements_text(pr.found) i);
  if cardinality(raw) <> 4 or cardinality(ids) <> 4 or not (ids <@ pz.tiles) or ids && done then raise exception 'invalid_tiles'; end if;
  -- ponovljen izbor (v katerem koli vrstnem redu) ne stane življenja
  if exists (select 1 from jsonb_array_elements(pr.tries) e
             where (select string_agg(v, ',' order by v) from jsonb_array_elements_text(e) v) = array_to_string(ids, ',')) then
    return private.herodle_groups_out(pz.groups, pr.found, pr.tries, pr.wrong) || jsonb_build_object('kind', 'repeat', 'one_away', false);
  end if;
  for k in 0..3 loop
    select count(*) into n from jsonb_array_elements_text(pz.groups -> k -> 'ids') v where v = any(ids);
    if n = 4 then hit := k; elsif n = 3 then one := true; end if;
  end loop;
  t := pr.tries || jsonb_build_array(to_jsonb(raw));
  if hit is not null then f := pr.found || to_jsonb(hit); w := pr.wrong;
  else f := pr.found; w := pr.wrong + 1; end if;
  update public.herodle_progress x set found = f, tries = t, wrong = w, solved = jsonb_array_length(f) >= 4, updated_at = now()
    where x.user_id = auth.uid() and x.date = p_date and x.mode = 'skupine';
  return private.herodle_groups_out(pz.groups, f, t, w)
    || jsonb_build_object('kind', case when hit is null then 'wrong' else 'correct' end, 'one_away', hit is null and one)
    || case when hit is not null then jsonb_build_object('group', private.herodle_group_pub(pz.groups -> hit)) else '{}'::jsonb end;
end $$;
revoke all on function private.herodle_groups_check(date, text) from public, anon, authenticated;

-- Današnja mreža: samo premešani id-ji (BREZ skupin)
create or replace function private.herodle_groups_today(p_date date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  tl text[];
begin
  perform private.herodle_guard('skupine', p_date);
  select x.tiles into tl from public.herodle_groups x where x.date = p_date;
  if tl is null then raise exception 'no_puzzle'; end if;
  return jsonb_build_object('tiles', to_jsonb(tl));
end $$;
revoke all on function private.herodle_groups_today(date) from public, anon;
grant execute on function private.herodle_groups_today(date) to authenticated;

create or replace function public.herodle_groups_today(p_date date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.herodle_groups_today(p_date);
$$;
revoke all on function public.herodle_groups_today(date) from public, anon;
grant execute on function public.herodle_groups_today(date) to authenticated;

-- notranje funkcije (herodle_groups_check, _state, _out …) kliče le security definer koda (herodle_check, herodle_hint,
-- herodle_reveal) — zato zanje NI grant za authenticated.

-- Uvoz ugank (SAMO lastnik baze; generira tools/herodle-groups.mjs). Kompakten JSON:
--   { heroes: [id, …], cats: [[id, label], …], days: [[datum, [16 indeksov likov = vrstni red mreže], '0123…' (skupina vsake ploščice), [4 indeksi kategorij po stopnjah]], …] }
-- Pretekli in današnji dnevi se ne prepišejo; prihodnji se posodobijo.
create or replace function private.herodle_groups_import(p jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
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
    if cardinality(tl) <> 16 or length(dg) <> 16 then raise exception 'invalid_day %', d ->> 0; end if;
    if exists (select 1 from unnest(tl) u where not exists (select 1 from public.herodle_heroes h where h.id = u)) then
      raise exception 'unknown_hero %', d ->> 0;
    end if;
    grp := '[]'::jsonb;
    for k in 0..3 loop
      c := cs -> ((d -> 3 ->> k)::int);
      grp := grp || jsonb_build_array(jsonb_build_object('id', c ->> 0, 'label', c ->> 1, 'level', k + 1,
        'ids', to_jsonb(array(select tl[i] from generate_series(1, 16) i where substr(dg, i, 1) = k::text order by i))));
    end loop;
    insert into public.herodle_groups (date, tiles, groups) values ((d ->> 0)::date, tl, grp)
      on conflict (date) do update set tiles = excluded.tiles, groups = excluded.groups, created_at = now()
      where public.herodle_groups.date > today;
    ins := ins + 1;
  end loop;
  return ins;
end $$;
revoke all on function private.herodle_groups_import(jsonb) from public, anon, authenticated;
