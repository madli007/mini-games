-- =====================================================================
--  ARKANA — iskre ✦, zbirka, paketki z redkostmi, varovalka, prah (prompt 73)
--
--  Idempotentno. Zahteva supabase/schema.sql (private.mg_today, private.mg_imul, profiles, coin_ledger).
--  Klient ničesar ne piše in ne žreba: samo RPC arkana_state(), arkana_starter(deck), arkana_open_pack(komplet, n),
--  arkana_reward('training', težavnost), arkana_exchange(), arkana_dismantle(karte), arkana_craft(karta),
--  arkana_album(igralec); kampanja (prompt 74): arkana_campaign_state/win/chest/buy (razdelek KAMPANJA).
--  Iskre -> kovanci NE OBSTAJA (ne neposredno ne posredno). Kovanci -> iskre: arkana_exchange().
--  Žreb: private.arkana_roll = rollPack v games/arkana/cards/packs.js (enakost: tests/arkana-golden.json).
--  Katalog, paketki, gospodarstvo in začetni decki: blok ARKANA_DATA (node tools/arkana-sql.mjs --write).
--  Zbirke so berljive vsem prijavljenim (menjava v 76, »poglej album prijatelja«); denarnice, dnevniki in
--  neodprti paketki le lastniku.
-- =====================================================================

-- ---------------------------------------------------------------------
--  Tabele
-- ---------------------------------------------------------------------
create table if not exists public.arkana_cards (
  id      text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  set     text not null,
  num     int not null,
  rarity  text not null check (rarity in ('navadna', 'redka', 'super', 'ultra')),
  data    jsonb not null
);

create table if not exists public.arkana_config (
  id      text primary key check (id ~ '^[a-z0-9-]{1,32}$'),
  config  jsonb not null
);

create table if not exists public.arkana_wallets (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  iskre       bigint not null default 0 check (iskre >= 0),
  prah        bigint not null default 0 check (prah >= 0),
  pity        jsonb not null default '{}'::jsonb,     -- komplet -> paketki od zadnje ultra
  starter     text,                                    -- izbran začetni deck (enkrat)
  daily_day   date,                                    -- zadnja dnevna nagrada
  train_day   date,                                    -- nagrade treninga: števec za dan
  train_n     int not null default 0,
  train_at    timestamptz,
  ex_day      date,                                    -- menjava kovanci -> iskre
  ex_n        int not null default 0,
  sec_at      timestamptz,                             -- omejitev hitrosti: okno 1 s
  sec_n       int not null default 0,
  day_at      date,                                    -- dnevna meja paketkov
  day_n       int not null default 0,
  stats       jsonb not null default '{}'::jsonb,      -- packs, ultra, duh, ultimativna, dismantled, crafted
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.arkana_collection (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  card_id   text not null references public.arkana_cards(id) on delete cascade,
  finish    text not null check (finish in ('osnovna', 'ultimativna', 'duh')),
  qty       int not null check (qty > 0 and qty <= 100000),
  first_at  timestamptz not null default now(),
  primary key (user_id, card_id, finish)
);
create index if not exists arkana_collection_card on public.arkana_collection (card_id);

-- neodprti paketki iz nagrad (začetni paket, kampanja v 74 …)
create table if not exists public.arkana_packs (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  set         text not null,
  source      text not null check (source ~ '^[a-z0-9:-]{1,40}$'),
  qty         int not null check (qty > 0),
  created_at  timestamptz not null default now(),
  primary key (user_id, set, source)
);

create table if not exists public.arkana_pack_log (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  batch       uuid not null,
  set         text not null,
  source      text not null,
  seed        bigint not null,
  pity        int not null,
  cards       jsonb not null,
  created_at  timestamptz not null default now()
);
create index if not exists arkana_pack_log_user_time on public.arkana_pack_log (user_id, created_at desc);

-- dnevnik isker in prahu (razlogi: start, daily, training, exchange, pack, dismantle, craft; 74–76 dodajo svoje)
create table if not exists public.arkana_ledger (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  currency    text not null check (currency in ('iskre', 'prah')),
  delta       bigint not null check (delta <> 0),
  balance     bigint not null,
  reason      text not null check (char_length(reason) <= 40),
  ref         text check (ref is null or char_length(ref) <= 80),
  created_at  timestamptz not null default now()
);
create index if not exists arkana_ledger_user_time on public.arkana_ledger (user_id, created_at);

alter table public.arkana_cards      enable row level security;
alter table public.arkana_config     enable row level security;
alter table public.arkana_wallets    enable row level security;
alter table public.arkana_collection enable row level security;
alter table public.arkana_packs      enable row level security;
alter table public.arkana_pack_log   enable row level security;
alter table public.arkana_ledger     enable row level security;

drop policy if exists arkana_cards_select on public.arkana_cards;
create policy arkana_cards_select on public.arkana_cards for select to authenticated using (true);
drop policy if exists arkana_config_select on public.arkana_config;
create policy arkana_config_select on public.arkana_config for select to authenticated using (true);
drop policy if exists arkana_wallets_select on public.arkana_wallets;
create policy arkana_wallets_select on public.arkana_wallets for select to authenticated
  using (user_id = (select auth.uid()));
-- zbirke so javne prijavljenim (album prijatelja, menjava)
drop policy if exists arkana_collection_select on public.arkana_collection;
create policy arkana_collection_select on public.arkana_collection for select to authenticated using (true);
drop policy if exists arkana_packs_select on public.arkana_packs;
create policy arkana_packs_select on public.arkana_packs for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists arkana_pack_log_select on public.arkana_pack_log;
create policy arkana_pack_log_select on public.arkana_pack_log for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists arkana_ledger_select on public.arkana_ledger;
create policy arkana_ledger_select on public.arkana_ledger for select to authenticated
  using (user_id = (select auth.uid()));

-- samo branje; pišejo le private.* funkcije
revoke all on table public.arkana_cards, public.arkana_config, public.arkana_wallets, public.arkana_collection,
  public.arkana_packs, public.arkana_pack_log, public.arkana_ledger
  from public, anon, authenticated;
grant select on table public.arkana_cards, public.arkana_config, public.arkana_wallets, public.arkana_collection,
  public.arkana_packs, public.arkana_pack_log, public.arkana_ledger
  to authenticated;

-- ---------------------------------------------------------------------
--  Žreb: mulberry32 (= packs.js next) in en paketek (= rollPack)
-- ---------------------------------------------------------------------
create or replace function private.arkana_next(p_a bigint)
returns bigint[] language plpgsql immutable set search_path = '' as $$
declare
  a bigint := (p_a + 1831565813) & 4294967295;      -- 0x6d2b79f5
  t bigint := a;
begin
  t := private.mg_imul(t # (t >> 15), t | 1);
  t := t # ((t + private.mg_imul(t # (t >> 7), t | 61)) & 4294967295);
  return array[a, t # (t >> 14)];
end $$;

-- p_config: packConfig() · p_seed: 32 bitov · p_pity: paketki od zadnje ultra pred tem paketkom
-- vrne { cards: [{ id, r, f }] (vrstni red razkritja, najboljša zadnja), pity }
create or replace function private.arkana_roll(p_config jsonb, p_seed bigint, p_pity int)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  a     bigint := p_seed & 4294967295;
  nx    bigint[];
  slot  jsonb;
  i     int;
  x     int;
  w     int;
  r     text;
  rr    text;
  pool  jsonb;
  n     int;
  idx   int;
  k     int;
  lo    int;
  rk    text[] := array['navadna', 'redka', 'super', 'ultra'];
  ids   text[] := '{}';
  rars  text[] := '{}';
  fins  text[] := '{}';
  dw    int := (p_config #>> '{finish,duh,w}')::int;
  uw    int := (p_config #>> '{finish,ultimativna,w}')::int;
  drs   jsonb := p_config #> '{finish,duh,rarities}';
  urs   jsonb := p_config #> '{finish,ultimativna,rarities}';
begin
  for slot in select s.v from jsonb_array_elements(p_config -> 'slots') with ordinality s(v, o) order by s.o loop
    for i in 1 .. (slot ->> 'n')::int loop
      nx := private.arkana_next(a); a := nx[1];
      x := ((nx[2] * 10000) >> 32)::int;
      r := 'navadna';
      foreach rr in array rk loop
        w := coalesce((slot -> 'w' ->> rr)::int, 0);
        if x < w then r := rr; exit; end if;
        x := x - w;
      end loop;
      if coalesce((slot ->> 'gold')::boolean, false) and r <> 'ultra' and p_pity + 1 >= (p_config ->> 'pity')::int
         and not ('ultra' = any (rars)) then
        r := 'ultra';
      end if;
      pool := p_config -> 'pools' -> r;
      n := jsonb_array_length(pool);
      nx := private.arkana_next(a); a := nx[1];
      idx := ((nx[2] * n) >> 32)::int;
      k := 0;
      while k < n and (pool ->> idx) = any (ids) loop idx := (idx + 1) % n; k := k + 1; end loop;
      ids := ids || (pool ->> idx);
      rars := rars || r;
      fins := fins || 'osnovna'::text;
    end loop;
  end loop;
  for i in 1 .. coalesce(array_length(ids, 1), 0) loop
    nx := private.arkana_next(a); a := nx[1];
    x := ((nx[2] * 10000) >> 32)::int;
    lo := case when drs ? rars[i] then dw else 0 end;
    if x < lo then fins[i] := 'duh';
    elsif urs ? rars[i] and x < lo + uw then fins[i] := 'ultimativna';
    end if;
  end loop;
  return jsonb_build_object(
    'cards', (select jsonb_agg(jsonb_build_object('id', u.id, 'r', u.r, 'f', u.f)
                 order by (array_position(rk, u.r) - 1) + case u.f when 'ultimativna' then 2 when 'duh' then 4 else 0 end, u.o)
                from unnest(ids, rars, fins) with ordinality u(id, r, f, o)),
    'pity', case when 'ultra' = any (rars) then 0 else p_pity + 1 end);
end $$;

-- ---------------------------------------------------------------------
--  Pomožne
-- ---------------------------------------------------------------------
create or replace function private.arkana_cfg(p_id text)
returns jsonb language sql stable set search_path = '' as $$
  select c.config from public.arkana_config c where c.id = p_id;
$$;

-- Spremeni iskre ali prah in zapiši v dnevnik. Napaka: not_enough_iskre / not_enough_prah.
create or replace function private.arkana_add(p_uid uuid, p_cur text, p_delta bigint, p_reason text, p_ref text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  if p_delta = 0 then
    return (select case when p_cur = 'iskre' then w.iskre else w.prah end from public.arkana_wallets w where w.user_id = p_uid);
  end if;
  if p_cur = 'iskre' then
    update public.arkana_wallets w set iskre = w.iskre + p_delta, updated_at = now()
     where w.user_id = p_uid and w.iskre + p_delta >= 0 returning w.iskre into v;
  else
    update public.arkana_wallets w set prah = w.prah + p_delta, updated_at = now()
     where w.user_id = p_uid and w.prah + p_delta >= 0 returning w.prah into v;
  end if;
  if not found then raise exception 'not_enough_%', p_cur; end if;
  insert into public.arkana_ledger (user_id, currency, delta, balance, reason, ref) values (p_uid, p_cur, p_delta, v, p_reason, left(p_ref, 80));
  return v;
end $$;

-- Denarnica obstaja (prvi obisk: začetne iskre), dnevna nagrada; zaklene vrstico. Vrne { new, daily }.
create or replace function private.arkana_touch(p_uid uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d    date := private.mg_today();
  eco  jsonb := private.arkana_cfg('economy');
  w    public.arkana_wallets;
  nw   boolean := false;
  dly  int := 0;
begin
  if p_uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_uid) then raise exception 'no_profile'; end if;
  insert into public.arkana_wallets (user_id, daily_day) values (p_uid, d) on conflict (user_id) do nothing;
  if found then
    nw := true;
    perform private.arkana_add(p_uid, 'iskre', (eco ->> 'start')::bigint, 'start');
  end if;
  select * into w from public.arkana_wallets k where k.user_id = p_uid for update;
  if w.daily_day is null or w.daily_day < d then
    dly := (eco ->> 'daily')::int;
    update public.arkana_wallets k set daily_day = d where k.user_id = p_uid;
    perform private.arkana_add(p_uid, 'iskre', dly, 'daily', d::text);
  end if;
  return jsonb_build_object('new', nw, 'daily', dly);
end $$;

-- Omejitev hitrosti klicev, ki pišejo: največ 4 na sekundo (denarnica je že zaklenjena).
create or replace function private.arkana_throttle(p_uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare w public.arkana_wallets;
begin
  select * into w from public.arkana_wallets k where k.user_id = p_uid;
  if w.sec_at is not null and clock_timestamp() - w.sec_at < interval '1 second' then
    if w.sec_n >= 4 then raise exception 'too_fast'; end if;
    update public.arkana_wallets k set sec_n = k.sec_n + 1 where k.user_id = p_uid;
  else
    update public.arkana_wallets k set sec_at = clock_timestamp(), sec_n = 1 where k.user_id = p_uid;
  end if;
end $$;

-- Doda izvode v zbirko. Vrne 'card' (karte prej ni bilo), 'finish' (nova različica) ali null.
create or replace function private.arkana_give(p_uid uuid, p_card text, p_finish text, p_n int)
returns text language plpgsql security definer set search_path = '' as $$
declare res text := null;
begin
  if not exists (select 1 from public.arkana_collection c where c.user_id = p_uid and c.card_id = p_card) then res := 'card';
  elsif not exists (select 1 from public.arkana_collection c where c.user_id = p_uid and c.card_id = p_card and c.finish = p_finish) then res := 'finish';
  end if;
  insert into public.arkana_collection (user_id, card_id, finish, qty) values (p_uid, p_card, p_finish, p_n)
  on conflict (user_id, card_id, finish) do update set qty = public.arkana_collection.qty + excluded.qty;
  return res;
end $$;

create or replace function private.arkana_stat(p_stats jsonb, p_key text, p_n int)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_set(coalesce(p_stats, '{}'::jsonb), array[p_key], to_jsonb(coalesce((p_stats ->> p_key)::bigint, 0) + p_n));
$$;

-- Zbirka igralca: [[karta, različica, število], …] po številki karte.
create or replace function private.arkana_coll(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(c.card_id, c.finish, c.qty) order by k.num, c.finish), '[]'::jsonb)
    from public.arkana_collection c join public.arkana_cards k on k.id = c.card_id
   where c.user_id = p_uid;
$$;

-- Javno stanje denarnice.
create or replace function private.arkana_info(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d    date := private.mg_today();
  eco  jsonb := private.arkana_cfg('economy');
  w    public.arkana_wallets;
begin
  select * into w from public.arkana_wallets k where k.user_id = p_uid;
  return jsonb_build_object(
    'iskre', w.iskre, 'prah', w.prah, 'pity', w.pity, 'starter', w.starter, 'stats', w.stats,
    'packs', (select coalesce(jsonb_object_agg(x.set, x.n), '{}'::jsonb)
                from (select p.set, sum(p.qty)::int n from public.arkana_packs p where p.user_id = p_uid group by p.set) x),
    'training', jsonb_build_object('per_day', (eco ->> 'trainingPerDay')::int,
       'left', greatest(0, (eco ->> 'trainingPerDay')::int - case when w.train_day = d then w.train_n else 0 end)),
    'exchange', jsonb_build_object('coins', (eco #>> '{exchange,coins}')::int, 'iskre', (eco #>> '{exchange,iskre}')::int,
       'per_day', (eco #>> '{exchange,perDay}')::int,
       'left', greatest(0, (eco #>> '{exchange,perDay}')::int - case when w.ex_day = d then w.ex_n else 0 end)));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_state — denarnica (+ prvi obisk, dnevna nagrada), zbirka, zadnji paketek
-- ---------------------------------------------------------------------
create or replace function private.arkana_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  t    jsonb;
  b    uuid;
begin
  t := private.arkana_touch(uid);
  select l.batch into b from public.arkana_pack_log l where l.user_id = uid order by l.id desc limit 1;
  return private.arkana_info(uid) || t || jsonb_build_object(
    'collection', private.arkana_coll(uid),
    'last', (select coalesce(jsonb_agg(jsonb_build_object('set', l.set, 'source', l.source, 'cards', l.cards, 'at', l.created_at) order by l.id), '[]'::jsonb)
               from public.arkana_pack_log l where l.user_id = uid and l.batch = b));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_starter(deck) — enkrat: karte prednastavljenega decka + neodprti paketki
--  napake: not_authenticated · no_profile · already_started · unknown_deck
-- ---------------------------------------------------------------------
create or replace function private.arkana_starter(p_deck text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  t    jsonb;
  dk   jsonb;
  w    public.arkana_wallets;
  e    record;
  eco  jsonb := private.arkana_cfg('economy');
begin
  t := private.arkana_touch(uid);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  if w.starter is not null then raise exception 'already_started'; end if;
  dk := private.arkana_cfg('starters') -> p_deck;
  if dk is null or p_deck is null then raise exception 'unknown_deck'; end if;
  for e in select key, value::int n from jsonb_each_text(dk) loop
    perform private.arkana_give(uid, e.key, 'osnovna', e.n);
  end loop;
  insert into public.arkana_packs (user_id, set, source, qty) values (uid, 'zora', 'starter', (eco ->> 'starterPacks')::int)
  on conflict (user_id, set, source) do update set qty = public.arkana_packs.qty + excluded.qty;
  update public.arkana_wallets k set starter = p_deck, updated_at = now() where k.user_id = uid;
  return private.arkana_info(uid) || t || jsonb_build_object('collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_open_pack(komplet, 1 | 5) — najprej neodprti paketki, nato iskre; vse v eni transakciji
--  napake: not_authenticated · no_profile · bad_count · unknown_set · not_enough_iskre · too_fast · daily_limit
--  Meja: 100 paketkov na dan, 4 klici na sekundo.
-- ---------------------------------------------------------------------
create or replace function private.arkana_open_pack(p_set text, p_count int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  d      date := private.mg_today();
  cfg    jsonb := private.arkana_cfg(p_set);
  t      jsonb;
  w      public.arkana_wallets;
  free   int;
  paid   int;
  src    text;
  pr     record;
  v_pity int;
  b      bytea;
  seed   bigint;
  res    jsonb;
  c      jsonb;
  outc   jsonb;
  packs  jsonb := '[]'::jsonb;
  batch  uuid := gen_random_uuid();
  st     jsonb;
  i      int;
  nw     text;
  srcs   text[] := '{}';
begin
  if p_count is null or p_count not in (1, 5) then raise exception 'bad_count'; end if;
  if cfg is null or not (cfg ? 'slots') then raise exception 'unknown_set'; end if;
  t := private.arkana_touch(uid);                             -- zaklene denarnico
  perform private.arkana_throttle(uid);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  if w.day_at is distinct from d then w.day_at := d; w.day_n := 0; end if;
  if w.day_n + p_count > 100 then raise exception 'daily_limit'; end if;

  -- neodprti paketki (najstarejši najprej), preostanek z iskrami
  select coalesce(sum(p.qty), 0)::int into free from public.arkana_packs p where p.user_id = uid and p.set = p_set;
  free := least(free, p_count);
  paid := p_count - free;
  if paid > 0 and w.iskre < paid * (cfg ->> 'price')::bigint then raise exception 'not_enough_iskre'; end if;
  i := free;
  for pr in select * from public.arkana_packs p where p.user_id = uid and p.set = p_set order by p.created_at, p.source for update loop
    exit when i <= 0;
    if pr.qty <= i then
      delete from public.arkana_packs p where p.user_id = uid and p.set = p_set and p.source = pr.source;
      srcs := srcs || array_fill(pr.source, array[pr.qty]);
      i := i - pr.qty;
    else
      update public.arkana_packs p set qty = p.qty - i where p.user_id = uid and p.set = p_set and p.source = pr.source;
      srcs := srcs || array_fill(pr.source, array[i]);
      i := 0;
    end if;
  end loop;
  if paid > 0 then perform private.arkana_add(uid, 'iskre', -(paid * (cfg ->> 'price')::bigint), 'pack', p_set || ':' || paid); end if;

  v_pity := coalesce((w.pity ->> p_set)::int, 0);
  st := w.stats;
  for i in 1 .. p_count loop
    src := case when i <= free then srcs[i] else 'iskre' end;
    b := extensions.gen_random_bytes(4);
    seed := (get_byte(b, 0)::bigint << 24) | (get_byte(b, 1)::bigint << 16) | (get_byte(b, 2)::bigint << 8) | get_byte(b, 3)::bigint;
    res := private.arkana_roll(cfg, seed, v_pity);
    insert into public.arkana_pack_log (user_id, batch, set, source, seed, pity, cards) values (uid, batch, p_set, src, seed, v_pity, res -> 'cards');
    v_pity := (res ->> 'pity')::int;
    outc := '[]'::jsonb;
    for c in select x from jsonb_array_elements(res -> 'cards') x loop
      nw := private.arkana_give(uid, c ->> 'id', c ->> 'f', 1);
      outc := outc || jsonb_build_array(c || case when nw is null then '{}'::jsonb else jsonb_build_object('new', nw) end);
      if c ->> 'r' = 'ultra' then st := private.arkana_stat(st, 'ultra', 1); end if;
      if c ->> 'f' <> 'osnovna' then st := private.arkana_stat(st, c ->> 'f', 1); end if;
    end loop;
    packs := packs || jsonb_build_array(jsonb_build_object('source', src, 'cards', outc));
  end loop;
  st := private.arkana_stat(st, 'packs', p_count);
  update public.arkana_wallets k
     set pity = jsonb_set(k.pity, array[p_set], to_jsonb(v_pity)), stats = st, day_at = w.day_at, day_n = w.day_n + p_count, updated_at = now()
   where k.user_id = uid;
  return private.arkana_info(uid) || jsonb_build_object('opened', packs, 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_reward('training', težavnost) — zmaga v treningu (na časten način, zato skromno in omejeno)
--  Vrne { granted, left, iskre }; ob meji ali prehitro granted = 0 in reason. Napaka: bad_kind · bad_level
-- ---------------------------------------------------------------------
create or replace function private.arkana_reward(p_kind text, p_level text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  d    date := private.mg_today();
  eco  jsonb := private.arkana_cfg('economy');
  w    public.arkana_wallets;
  amt  int;
  n    int;
  v    bigint;
begin
  if p_kind is distinct from 'training' then raise exception 'bad_kind'; end if;
  amt := (eco -> 'training' ->> p_level)::int;
  if amt is null then raise exception 'bad_level'; end if;
  perform private.arkana_touch(uid);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  n := case when w.train_day = d then w.train_n else 0 end;
  if n >= (eco ->> 'trainingPerDay')::int then
    return jsonb_build_object('granted', 0, 'left', 0, 'iskre', w.iskre, 'reason', 'daily_limit');
  end if;
  if w.train_at is not null and now() - w.train_at < make_interval(secs => (eco ->> 'trainingGapSec')::int) then
    return jsonb_build_object('granted', 0, 'left', (eco ->> 'trainingPerDay')::int - n, 'iskre', w.iskre, 'reason', 'too_fast');
  end if;
  update public.arkana_wallets k set train_day = d, train_n = n + 1, train_at = now() where k.user_id = uid;
  v := private.arkana_add(uid, 'iskre', amt, 'training', p_level);
  return jsonb_build_object('granted', amt, 'left', (eco ->> 'trainingPerDay')::int - n - 1, 'iskre', v);
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_exchange — kovanci -> iskre (obratne smeri ni)
--  napake: not_authenticated · no_profile · exchange_limit · not_enough_coins · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_exchange()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  d     date := private.mg_today();
  eco   jsonb := private.arkana_cfg('economy');
  w     public.arkana_wallets;
  c     int := (eco #>> '{exchange,coins}')::int;
  n     int;
  v_bal int;
begin
  perform private.arkana_touch(uid);                          -- najprej denarnica, nato profil
  perform private.arkana_throttle(uid);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  n := case when w.ex_day = d then w.ex_n else 0 end;
  if n >= (eco #>> '{exchange,perDay}')::int then raise exception 'exchange_limit'; end if;
  update public.profiles p set coins = p.coins - c where p.id = uid and p.coins >= c returning p.coins into v_bal;
  if not found then raise exception 'not_enough_coins'; end if;
  insert into public.coin_ledger (user_id, day, amount, reason, ref) values (uid, d, -c, 'arkana', 'exchange');
  update public.arkana_wallets k set ex_day = d, ex_n = n + 1 where k.user_id = uid;
  perform private.arkana_add(uid, 'iskre', (eco #>> '{exchange,iskre}')::bigint, 'exchange');
  return private.arkana_info(uid) || jsonb_build_object('coins', v_bal);
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_dismantle([{ card, finish, qty }]) — razstavi v prah (atomarno)
--  napake: bad_items · not_owned · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_dismantle(p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  eco   jsonb := private.arkana_cfg('economy');
  it    jsonb;
  q     int;
  rar   text;
  gain  bigint := 0;
  cnt   int := 0;
  w     public.arkana_wallets;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 300 then
    raise exception 'bad_items';
  end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  for it in select x from jsonb_array_elements(p_items) x loop
    if jsonb_typeof(it -> 'qty') <> 'number' then raise exception 'bad_items'; end if;
    q := (it ->> 'qty')::int;
    if q is null or q <= 0 or q > 100000 then raise exception 'bad_items'; end if;
    select k.rarity into rar from public.arkana_cards k where k.id = it ->> 'card';
    if rar is null or coalesce(it ->> 'finish', '') not in ('osnovna', 'ultimativna', 'duh') then raise exception 'not_owned'; end if;
    delete from public.arkana_collection c
     where c.user_id = uid and c.card_id = it ->> 'card' and c.finish = it ->> 'finish' and c.qty = q;
    if not found then
      update public.arkana_collection c set qty = c.qty - q
       where c.user_id = uid and c.card_id = it ->> 'card' and c.finish = it ->> 'finish' and c.qty > q;
      if not found then raise exception 'not_owned'; end if;
    end if;
    gain := gain + q::bigint * (eco #>> array['dust', 'value', rar])::bigint * (eco #>> array['dust', 'finishMult', it ->> 'finish'])::bigint;
    cnt := cnt + q;
  end loop;
  perform private.arkana_add(uid, 'prah', gain, 'dismantle', cnt::text);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  update public.arkana_wallets k set stats = private.arkana_stat(k.stats, 'dismantled', cnt) where k.user_id = uid;
  return private.arkana_info(uid) || jsonb_build_object('gained', gain, 'count', cnt, 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_craft(karta) — izdelaj osnovno različico navadne ali redke karte (do 3 izvode skupaj)
--  napake: unknown_card · not_craftable · craft_max · not_enough_prah · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_craft(p_card text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  eco   jsonb := private.arkana_cfg('economy');
  rar   text;
  cost  bigint;
  have  int;
  nw    text;
begin
  select k.rarity into rar from public.arkana_cards k where k.id = p_card;
  if rar is null then raise exception 'unknown_card'; end if;
  cost := (eco #>> array['dust', 'craft', rar])::bigint;
  if cost is null then raise exception 'not_craftable'; end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  select coalesce(sum(c.qty), 0) into have from public.arkana_collection c where c.user_id = uid and c.card_id = p_card;
  if have >= (eco #>> '{dust,craftMax}')::int then raise exception 'craft_max'; end if;
  perform private.arkana_add(uid, 'prah', -cost, 'craft', p_card);
  nw := private.arkana_give(uid, p_card, 'osnovna', 1);
  update public.arkana_wallets k set stats = private.arkana_stat(k.stats, 'crafted', 1) where k.user_id = uid;
  return private.arkana_info(uid) || jsonb_build_object('new', nw, 'cost', cost, 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_album(igralec) — zbirka drugega igralca (samo branje)
-- ---------------------------------------------------------------------
create or replace function private.arkana_album(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into p from public.profiles x where x.id = p_user;
  if not found then raise exception 'unknown_player'; end if;
  return jsonb_build_object('player', jsonb_build_object('id', p.id, 'nickname', p.nickname, 'avatar', p.avatar, 'equipped', p.equipped),
    'collection', private.arkana_coll(p_user));
end $$;

-- ---------------------------------------------------------------------
--  Pravice: pomožne niso izpostavljene; RPC-ji le prijavljenim, prek public ovojnic (security invoker)
-- ---------------------------------------------------------------------
revoke all on function private.arkana_next(bigint) from public, anon, authenticated;
revoke all on function private.arkana_roll(jsonb, bigint, int) from public, anon, authenticated;
revoke all on function private.arkana_cfg(text) from public, anon, authenticated;
revoke all on function private.arkana_add(uuid, text, bigint, text, text) from public, anon, authenticated;
revoke all on function private.arkana_touch(uuid) from public, anon, authenticated;
revoke all on function private.arkana_throttle(uuid) from public, anon, authenticated;
revoke all on function private.arkana_give(uuid, text, text, int) from public, anon, authenticated;
revoke all on function private.arkana_stat(jsonb, text, int) from public, anon, authenticated;
revoke all on function private.arkana_coll(uuid) from public, anon, authenticated;
revoke all on function private.arkana_info(uuid) from public, anon, authenticated;

revoke all on function private.arkana_state() from public, anon;
revoke all on function private.arkana_starter(text) from public, anon;
revoke all on function private.arkana_open_pack(text, int) from public, anon;
revoke all on function private.arkana_reward(text, text) from public, anon;
revoke all on function private.arkana_exchange() from public, anon;
revoke all on function private.arkana_dismantle(jsonb) from public, anon;
revoke all on function private.arkana_craft(text) from public, anon;
revoke all on function private.arkana_album(uuid) from public, anon;
grant execute on function private.arkana_state() to authenticated;
grant execute on function private.arkana_starter(text) to authenticated;
grant execute on function private.arkana_open_pack(text, int) to authenticated;
grant execute on function private.arkana_reward(text, text) to authenticated;
grant execute on function private.arkana_exchange() to authenticated;
grant execute on function private.arkana_dismantle(jsonb) to authenticated;
grant execute on function private.arkana_craft(text) to authenticated;
grant execute on function private.arkana_album(uuid) to authenticated;

create or replace function public.arkana_state()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_state(); $$;
create or replace function public.arkana_starter(p_deck text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_starter(p_deck); $$;
create or replace function public.arkana_open_pack(p_set text, p_count int)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_open_pack(p_set, p_count); $$;
create or replace function public.arkana_reward(p_kind text, p_level text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_reward(p_kind, p_level); $$;
create or replace function public.arkana_exchange()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_exchange(); $$;
create or replace function public.arkana_dismantle(p_items jsonb)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_dismantle(p_items); $$;
create or replace function public.arkana_craft(p_card text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_craft(p_card); $$;
create or replace function public.arkana_album(p_user uuid)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_album(p_user); $$;

revoke all on function public.arkana_state() from public, anon;
revoke all on function public.arkana_starter(text) from public, anon;
revoke all on function public.arkana_open_pack(text, int) from public, anon;
revoke all on function public.arkana_reward(text, text) from public, anon;
revoke all on function public.arkana_exchange() from public, anon;
revoke all on function public.arkana_dismantle(jsonb) from public, anon;
revoke all on function public.arkana_craft(text) from public, anon;
revoke all on function public.arkana_album(uuid) from public, anon;
grant execute on function public.arkana_state() to authenticated;
grant execute on function public.arkana_starter(text) to authenticated;
grant execute on function public.arkana_open_pack(text, int) to authenticated;
grant execute on function public.arkana_reward(text, text) to authenticated;
grant execute on function public.arkana_exchange() to authenticated;
grant execute on function public.arkana_dismantle(jsonb) to authenticated;
grant execute on function public.arkana_craft(text) to authenticated;
grant execute on function public.arkana_album(uuid) to authenticated;

-- =====================================================================
--  KAMPANJA (prompt 74): napredek in nagrade hrani strežnik (od njega zavisijo nagrade), ne le game_saves.
--  Dvoboj teče na klientu, zato je to na časten način: nagrade so omejene na vozlišče (prva zmaga, nove zvezdice)
--  in na dan (ponovne zmage). Konfiguracija 'campaign' (odklepanje, nagrade, trgovci) nastane iz
--  games/arkana/campaign/*.js (node tools/arkana-sql.mjs --write); isLocked/rewardFor v logic.js = ta koda.
--  RPC: arkana_campaign_state() · arkana_campaign_win(vozlišče, zvezdice, povzetek) · arkana_campaign_chest(vozlišče)
--       arkana_campaign_buy(vozlišče)
--  Zvezdice: bitna maska 1 = zmaga, 2 = vitalnost, 4 = dodatni pogoj (popcount = število zvezdic).
-- =====================================================================
alter table public.arkana_wallets add column if not exists camp_day date;              -- ponovne zmage kampanje: dan
alter table public.arkana_wallets add column if not exists camp_n int not null default 0;
alter table public.arkana_wallets add column if not exists camp_at timestamptz;        -- zadnja nagrajena ponovitev

create table if not exists public.arkana_campaign (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  node        text not null check (node ~ '^[a-z0-9-]{1,40}$'),
  wins        int not null default 0 check (wins >= 0),        -- dvoboj: zmage · skrinja: 1 = odprta
  stars       int not null default 0 check (stars between 0 and 7),
  day         date,                                             -- trgovec: dan zadnjega nakupa
  first_at    timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, node)
);

-- povzetki dvobojev (statistika; dnevnik dejanj omogoča kasnejšo preverbo z istim motorjem)
create table if not exists public.arkana_campaign_log (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  node        text not null,
  stars       int not null,
  summary     jsonb not null,
  granted     jsonb not null,
  created_at  timestamptz not null default now()
);
create index if not exists arkana_campaign_log_user_time on public.arkana_campaign_log (user_id, created_at desc);

alter table public.arkana_campaign     enable row level security;
alter table public.arkana_campaign_log enable row level security;
drop policy if exists arkana_campaign_select on public.arkana_campaign;
create policy arkana_campaign_select on public.arkana_campaign for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists arkana_campaign_log_select on public.arkana_campaign_log;
create policy arkana_campaign_log_select on public.arkana_campaign_log for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on table public.arkana_campaign, public.arkana_campaign_log from public, anon, authenticated;
grant select on table public.arkana_campaign, public.arkana_campaign_log to authenticated;

-- število zvezdic igralca v pokrajini (dvoboji in izzivi)
create or replace function private.arkana_camp_stars(p_uid uuid, p_region text)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce(sum((c.stars & 1) + ((c.stars >> 1) & 1) + ((c.stars >> 2) & 1)), 0)::int
    from public.arkana_campaign c
    join lateral (select private.arkana_cfg('campaign') -> 'nodes' -> c.node as n) x on true
   where c.user_id = p_uid and x.n ->> 'region' = p_region and x.n ->> 'kind' in ('duel', 'izziv');
$$;

-- ali je vozlišče odklenjeno (= isUnlocked v games/arkana/campaign/logic.js)
create or replace function private.arkana_camp_unlocked(p_uid uuid, p_node text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  n  jsonb := private.arkana_cfg('campaign') -> 'nodes' -> p_node;
  r  text;
begin
  if n is null then return false; end if;
  for r in select jsonb_array_elements_text(coalesce(n #> '{req,nodes}', '[]'::jsonb)) loop
    if not exists (select 1 from public.arkana_campaign c where c.user_id = p_uid and c.node = r and c.wins > 0) then
      return false;
    end if;
  end loop;
  if n #> '{req,stars}' is not null
     and private.arkana_camp_stars(p_uid, n #>> '{req,stars,region}') < (n #>> '{req,stars,n}')::int then
    return false;
  end if;
  return true;
end $$;

-- napredek igralca: { vozlišče: [zmage, zvezdice, dan nakupa] }
create or replace function private.arkana_camp_progress(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.node, jsonb_build_array(c.wins, c.stars, c.day)), '{}'::jsonb)
    from public.arkana_campaign c where c.user_id = p_uid;
$$;

-- dnevna ponudba trgovca (iz datuma in vozlišča; enaka za vse igralce)
create or replace function private.arkana_camp_offer(p_node text, p_day date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  cfg   jsonb := private.arkana_cfg('campaign');
  pool  jsonb := cfg -> 'nodes' -> p_node -> 'pool';
  card  text;
  rar   text;
begin
  if pool is null or jsonb_array_length(pool) = 0 then return null; end if;
  card := pool ->> (abs(hashtext(p_node || ':' || p_day::text)) % jsonb_array_length(pool));
  select k.rarity into rar from public.arkana_cards k where k.id = card;
  return jsonb_build_object('card', card, 'rarity', rar, 'price', (cfg -> 'merchantPrice' ->> rar)::int);
end $$;

create or replace function private.arkana_camp_replay(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('per_day', (private.arkana_cfg('campaign') ->> 'replayPerDay')::int,
    'left', greatest(0, (private.arkana_cfg('campaign') ->> 'replayPerDay')::int
                        - case when w.camp_day = private.mg_today() then w.camp_n else 0 end))
    from public.arkana_wallets w where w.user_id = p_uid;
$$;

-- ---------------------------------------------------------------------
--  RPC: arkana_campaign_state — napredek, dnevne ponudbe trgovcev, preostale nagrajene ponovitve
-- ---------------------------------------------------------------------
create or replace function private.arkana_campaign_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  d    date := private.mg_today();
begin
  perform private.arkana_touch(uid);
  return jsonb_build_object(
    'progress', private.arkana_camp_progress(uid), 'replay', private.arkana_camp_replay(uid), 'today', d,
    'offers', (select coalesce(jsonb_object_agg(e.key, private.arkana_camp_offer(e.key, d)), '{}'::jsonb)
                 from jsonb_each(private.arkana_cfg('campaign') -> 'nodes') e where e.value ->> 'kind' = 'merchant'),
    'iskre', (select w.iskre from public.arkana_wallets w where w.user_id = uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_campaign_win(vozlišče, zvezdice, povzetek) — zmaga v dvoboju kampanje
--  Prva zmaga: nagrada vozlišča (iskre, paketki, karte — ekskluzivne le pri šefu). Nove zvezdice (2, 4): starReward.
--  Ponovna zmaga: replay ✦, največ replayPerDay na dan in najmanj replayGapSec med njimi (sicer reason).
--  napake: not_authenticated · no_profile · unknown_node · bad_stars · bad_summary · locked · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_campaign_win(p_node text, p_stars int, p_summary jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid    uuid := auth.uid();
  d      date := private.mg_today();
  cfg    jsonb := private.arkana_cfg('campaign');
  n      jsonb := cfg -> 'nodes' -> p_node;
  c      public.arkana_campaign;
  w      public.arkana_wallets;
  fst    boolean;
  nb     int;
  isk    int := 0;
  pk     int := 0;
  cards  jsonb := '[]'::jsonb;
  rep    boolean := false;
  why    text := null;
  rn     int;
  card   text;
  g      jsonb;
begin
  if n is null or n ->> 'kind' not in ('duel', 'izziv') then raise exception 'unknown_node'; end if;
  if p_stars is null or p_stars < 1 or p_stars > 7 or (p_stars & 1) = 0 then raise exception 'bad_stars'; end if;
  if p_summary is null or jsonb_typeof(p_summary) <> 'object' or octet_length(p_summary::text) > 40000 then
    raise exception 'bad_summary';
  end if;
  perform private.arkana_touch(uid);                 -- zaklene denarnico (ena zmaga naenkrat)
  perform private.arkana_throttle(uid);
  if not private.arkana_camp_unlocked(uid, p_node) then raise exception 'locked'; end if;
  select * into c from public.arkana_campaign k where k.user_id = uid and k.node = p_node for update;
  fst := c.node is null or c.wins = 0;
  nb := p_stars & ~coalesce(c.stars, 0);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  if fst then
    isk := (n #>> '{reward,iskre}')::int;
    pk := coalesce((n #>> '{reward,packs}')::int, 0);
    cards := coalesce(n #> '{reward,cards}', '[]'::jsonb);
    update public.arkana_wallets k set camp_at = now() where k.user_id = uid;   -- tudi prva zmaga začne razmik
  else
    rn := case when w.camp_day = d then w.camp_n else 0 end;
    if rn >= (cfg ->> 'replayPerDay')::int then why := 'daily_limit';
    elsif w.camp_at is not null and now() - w.camp_at < make_interval(secs => (cfg ->> 'replayGapSec')::int) then why := 'too_fast';
    else
      isk := (n ->> 'replay')::int;
      rep := true;
      update public.arkana_wallets k set camp_day = d, camp_n = rn + 1, camp_at = now() where k.user_id = uid;
    end if;
  end if;
  isk := isk + (((nb >> 1) & 1) + ((nb >> 2) & 1)) * (n ->> 'starReward')::int;

  insert into public.arkana_campaign (user_id, node, wins, stars) values (uid, p_node, 1, p_stars)
  on conflict (user_id, node) do update
    set wins = public.arkana_campaign.wins + 1, stars = public.arkana_campaign.stars | excluded.stars, updated_at = now();
  if isk > 0 then
    perform private.arkana_add(uid, 'iskre', isk, case when fst then 'campaign' when rep then 'campaign-replay' else 'campaign-star' end, p_node);
  end if;
  if pk > 0 then
    insert into public.arkana_packs (user_id, set, source, qty) values (uid, 'zora', 'kampanja:' || p_node, pk)
    on conflict (user_id, set, source) do update set qty = public.arkana_packs.qty + excluded.qty;
  end if;
  for card in select jsonb_array_elements_text(cards) loop
    perform private.arkana_give(uid, card, 'osnovna', 1);
  end loop;
  g := jsonb_build_object('first', fst, 'iskre', isk, 'packs', pk, 'cards', cards, 'stars', nb, 'replay', rep, 'reason', why);
  insert into public.arkana_campaign_log (user_id, node, stars, summary, granted) values (uid, p_node, p_stars, p_summary, g);
  return private.arkana_info(uid) || jsonb_build_object('granted', g, 'progress', private.arkana_camp_progress(uid),
    'replay', private.arkana_camp_replay(uid), 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_campaign_chest(vozlišče) — skrinja (enkrat, ko je odklenjena z zvezdicami)
--  napake: unknown_node · locked · already_opened · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_campaign_chest(p_node text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  n    jsonb := private.arkana_cfg('campaign') -> 'nodes' -> p_node;
  isk  int;
  pk   int;
  pr   int;
begin
  if n is null or n ->> 'kind' <> 'chest' then raise exception 'unknown_node'; end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  if not private.arkana_camp_unlocked(uid, p_node) then raise exception 'locked'; end if;
  insert into public.arkana_campaign (user_id, node, wins) values (uid, p_node, 1) on conflict (user_id, node) do nothing;
  if not found then raise exception 'already_opened'; end if;
  isk := coalesce((n #>> '{reward,iskre}')::int, 0);
  pk := coalesce((n #>> '{reward,packs}')::int, 0);
  pr := coalesce((n #>> '{reward,prah}')::int, 0);
  if isk > 0 then perform private.arkana_add(uid, 'iskre', isk, 'chest', p_node); end if;
  if pr > 0 then perform private.arkana_add(uid, 'prah', pr, 'chest', p_node); end if;
  if pk > 0 then
    insert into public.arkana_packs (user_id, set, source, qty) values (uid, 'zora', 'kampanja:' || p_node, pk)
    on conflict (user_id, set, source) do update set qty = public.arkana_packs.qty + excluded.qty;
  end if;
  return private.arkana_info(uid) || jsonb_build_object('granted', jsonb_build_object('iskre', isk, 'packs', pk, 'prah', pr),
    'progress', private.arkana_camp_progress(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_campaign_buy(vozlišče) — dnevna ponudba trgovca (en nakup na dan in trgovca)
--  napake: unknown_node · locked · already_bought · not_enough_iskre · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_campaign_buy(p_node text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  d    date := private.mg_today();
  n    jsonb := private.arkana_cfg('campaign') -> 'nodes' -> p_node;
  o    jsonb;
  nw   text;
begin
  if n is null or n ->> 'kind' <> 'merchant' then raise exception 'unknown_node'; end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  if not private.arkana_camp_unlocked(uid, p_node) then raise exception 'locked'; end if;
  if exists (select 1 from public.arkana_campaign c where c.user_id = uid and c.node = p_node and c.day = d) then
    raise exception 'already_bought';
  end if;
  o := private.arkana_camp_offer(p_node, d);
  perform private.arkana_add(uid, 'iskre', -(o ->> 'price')::bigint, 'merchant', p_node || ':' || (o ->> 'card'));
  nw := private.arkana_give(uid, o ->> 'card', 'osnovna', 1);
  insert into public.arkana_campaign (user_id, node, day) values (uid, p_node, d)
  on conflict (user_id, node) do update set day = excluded.day, updated_at = now();
  return private.arkana_info(uid) || jsonb_build_object('bought', o, 'new', nw, 'progress', private.arkana_camp_progress(uid),
    'collection', private.arkana_coll(uid));
end $$;

revoke all on function private.arkana_camp_stars(uuid, text) from public, anon, authenticated;
revoke all on function private.arkana_camp_unlocked(uuid, text) from public, anon, authenticated;
revoke all on function private.arkana_camp_progress(uuid) from public, anon, authenticated;
revoke all on function private.arkana_camp_offer(text, date) from public, anon, authenticated;
revoke all on function private.arkana_camp_replay(uuid) from public, anon, authenticated;
revoke all on function private.arkana_campaign_state() from public, anon;
revoke all on function private.arkana_campaign_win(text, int, jsonb) from public, anon;
revoke all on function private.arkana_campaign_chest(text) from public, anon;
revoke all on function private.arkana_campaign_buy(text) from public, anon;
grant execute on function private.arkana_campaign_state() to authenticated;
grant execute on function private.arkana_campaign_win(text, int, jsonb) to authenticated;
grant execute on function private.arkana_campaign_chest(text) to authenticated;
grant execute on function private.arkana_campaign_buy(text) to authenticated;

create or replace function public.arkana_campaign_state()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_campaign_state(); $$;
create or replace function public.arkana_campaign_win(p_node text, p_stars int, p_summary jsonb)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_campaign_win(p_node, p_stars, p_summary); $$;
create or replace function public.arkana_campaign_chest(p_node text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_campaign_chest(p_node); $$;
create or replace function public.arkana_campaign_buy(p_node text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_campaign_buy(p_node); $$;
revoke all on function public.arkana_campaign_state() from public, anon;
revoke all on function public.arkana_campaign_win(text, int, jsonb) from public, anon;
revoke all on function public.arkana_campaign_chest(text) from public, anon;
revoke all on function public.arkana_campaign_buy(text) from public, anon;
grant execute on function public.arkana_campaign_state() to authenticated;
grant execute on function public.arkana_campaign_win(text, int, jsonb) to authenticated;
grant execute on function public.arkana_campaign_chest(text) to authenticated;
grant execute on function public.arkana_campaign_buy(text) to authenticated;

-- ---------------------------------------------------------------------
--  Podatki (katalog, paketki, gospodarstvo, začetni decki) — en vir: games/arkana/cards/*.js
-- ---------------------------------------------------------------------
-- ARKANA_DATA:BEGIN (ustvari: node tools/arkana-sql.mjs --write)
insert into public.arkana_cards (id, set, num, rarity, data) values
  ('iskrica', 'zora', 1, 'navadna', '{"name":"Iskrica","type":"bitje","element":"Ogenj","level":1}'::jsonb),
  ('ognjeni-lisjak', 'zora', 2, 'navadna', '{"name":"Ognjeni lisjak","type":"bitje","element":"Ogenj","level":2}'::jsonb),
  ('plamenski-skrat', 'zora', 3, 'navadna', '{"name":"Plamenski škrat","type":"bitje","element":"Ogenj","level":2}'::jsonb),
  ('kurentov-plesalec', 'zora', 4, 'navadna', '{"name":"Kurentov plesalec","type":"bitje","element":"Ogenj","level":3}'::jsonb),
  ('kresna-vila', 'zora', 5, 'redka', '{"name":"Kresna vila","type":"bitje","element":"Ogenj","level":3}'::jsonb),
  ('ognjeni-petelin', 'zora', 6, 'navadna', '{"name":"Ognjeni petelin","type":"bitje","element":"Ogenj","level":4}'::jsonb),
  ('kresnik', 'zora', 7, 'ultra', '{"name":"Kresnik, sin sonca","type":"bitje","element":"Ogenj","level":6}'::jsonb),
  ('lintvern', 'zora', 8, 'super', '{"name":"Lintvern","type":"bitje","element":"Ogenj","level":7}'::jsonb),
  ('zmaj-smarne-gore', 'zora', 9, 'ultra', '{"name":"Zmaj s Šmarne gore","type":"bitje","element":"Ogenj","level":8}'::jsonb),
  ('rakec-iz-potoka', 'zora', 10, 'navadna', '{"name":"Rakec iz potoka","type":"bitje","element":"Voda","level":1}'::jsonb),
  ('vodna-vila', 'zora', 11, 'navadna', '{"name":"Vodna vila","type":"bitje","element":"Voda","level":2}'::jsonb),
  ('vidra-s-krke', 'zora', 12, 'navadna', '{"name":"Vidra s Krke","type":"bitje","element":"Voda","level":3}'::jsonb),
  ('vodomec', 'zora', 13, 'navadna', '{"name":"Vodomec","type":"bitje","element":"Voda","level":3}'::jsonb),
  ('bistriski-povodnjak', 'zora', 14, 'redka', '{"name":"Bistriški povodnjak","type":"bitje","element":"Voda","level":4}'::jsonb),
  ('duh-jezera', 'zora', 15, 'redka', '{"name":"Duh presihajočega jezera","type":"bitje","element":"Voda","level":4}'::jsonb),
  ('kacja-kraljica', 'zora', 16, 'super', '{"name":"Kačja kraljica","type":"bitje","element":"Voda","level":5}'::jsonb),
  ('povodni-moz', 'zora', 17, 'ultra', '{"name":"Povodni mož iz Ljubljanice","type":"bitje","element":"Voda","level":6}'::jsonb),
  ('ledeni-velikan', 'zora', 18, 'super', '{"name":"Ledeni velikan","type":"bitje","element":"Voda","level":7}'::jsonb),
  ('jazbec-varuh', 'zora', 19, 'navadna', '{"name":"Jazbec varuh","type":"bitje","element":"Zemlja","level":1}'::jsonb),
  ('rudarski-skrat', 'zora', 20, 'navadna', '{"name":"Rudarski škrat","type":"bitje","element":"Zemlja","level":2}'::jsonb),
  ('skrat-z-lucko', 'zora', 21, 'navadna', '{"name":"Škrat z lučko","type":"bitje","element":"Zemlja","level":2}'::jsonb),
  ('perkmandeljc', 'zora', 22, 'redka', '{"name":"Škrat Perkmandeljc","type":"bitje","element":"Zemlja","level":3}'::jsonb),
  ('kamniti-moz', 'zora', 23, 'navadna', '{"name":"Kamniti mož","type":"bitje","element":"Zemlja","level":4}'::jsonb),
  ('medved-s-sneznika', 'zora', 24, 'navadna', '{"name":"Medved s Snežnika","type":"bitje","element":"Zemlja","level":4}'::jsonb),
  ('peter-klepec', 'zora', 25, 'super', '{"name":"Peter Klepec","type":"bitje","element":"Zemlja","level":5}'::jsonb),
  ('gorski-velikan', 'zora', 26, 'super', '{"name":"Gorski velikan","type":"bitje","element":"Zemlja","level":6}'::jsonb),
  ('speci-kralj', 'zora', 27, 'ultra', '{"name":"Speči kralj pod goro","type":"bitje","element":"Zemlja","level":8}'::jsonb),
  ('lastovka', 'zora', 28, 'navadna', '{"name":"Lastovka","type":"bitje","element":"Zrak","level":1}'::jsonb),
  ('sraka-tatica', 'zora', 29, 'navadna', '{"name":"Sraka tatica","type":"bitje","element":"Zrak","level":2}'::jsonb),
  ('vila-z-nanosa', 'zora', 30, 'redka', '{"name":"Vila z Nanosa","type":"bitje","element":"Zrak","level":3}'::jsonb),
  ('duh-burje', 'zora', 31, 'navadna', '{"name":"Duh burje","type":"bitje","element":"Zrak","level":4}'::jsonb),
  ('veternica', 'zora', 32, 'navadna', '{"name":"Veternica","type":"bitje","element":"Zrak","level":4}'::jsonb),
  ('orel-s-triglava', 'zora', 33, 'navadna', '{"name":"Orel s Triglava","type":"bitje","element":"Zrak","level":4}'::jsonb),
  ('vedomec', 'zora', 34, 'super', '{"name":"Vedomec","type":"bitje","element":"Zrak","level":5}'::jsonb),
  ('zlati-ptic', 'zora', 35, 'super', '{"name":"Zlati ptič","type":"bitje","element":"Zrak","level":6}'::jsonb),
  ('vetrni-zmaj', 'zora', 36, 'ultra', '{"name":"Vetrni zmaj z Nanosa","type":"bitje","element":"Zrak","level":7}'::jsonb),
  ('soncni-sokol', 'zora', 37, 'navadna', '{"name":"Sončni sokol","type":"bitje","element":"Svetloba","level":1}'::jsonb),
  ('svetlobna-vila', 'zora', 38, 'navadna', '{"name":"Svetlobna vila","type":"bitje","element":"Svetloba","level":2}'::jsonb),
  ('danica', 'zora', 39, 'navadna', '{"name":"Danica","type":"bitje","element":"Svetloba","level":3}'::jsonb),
  ('beli-konj', 'zora', 40, 'navadna', '{"name":"Beli konj","type":"bitje","element":"Svetloba","level":3}'::jsonb),
  ('bela-zena', 'zora', 41, 'redka', '{"name":"Bela žena","type":"bitje","element":"Svetloba","level":4}'::jsonb),
  ('vitez-svetle-sulice', 'zora', 42, 'navadna', '{"name":"Vitez svetle sulice","type":"bitje","element":"Svetloba","level":4}'::jsonb),
  ('rojenice', 'zora', 43, 'super', '{"name":"Rojenice","type":"bitje","element":"Svetloba","level":5}'::jsonb),
  ('zarja', 'zora', 44, 'super', '{"name":"Zarja, hči sonca","type":"bitje","element":"Svetloba","level":6}'::jsonb),
  ('zlatorog', 'zora', 45, 'ultra', '{"name":"Zlatorog","type":"bitje","element":"Svetloba","level":7}'::jsonb),
  ('nocna-vesca', 'zora', 46, 'navadna', '{"name":"Nočna vešča","type":"bitje","element":"Senca","level":1}'::jsonb),
  ('nocni-skrat', 'zora', 47, 'navadna', '{"name":"Nočni škrat","type":"bitje","element":"Senca","level":2}'::jsonb),
  ('crni-macek', 'zora', 48, 'navadna', '{"name":"Črni maček","type":"bitje","element":"Senca","level":3}'::jsonb),
  ('grobni-duh', 'zora', 49, 'redka', '{"name":"Grobni duh","type":"bitje","element":"Senca","level":3}'::jsonb),
  ('mora', 'zora', 50, 'super', '{"name":"Mora","type":"bitje","element":"Senca","level":4}'::jsonb),
  ('volkodlak', 'zora', 51, 'navadna', '{"name":"Volkodlak","type":"bitje","element":"Senca","level":4}'::jsonb),
  ('pesoglavec', 'zora', 52, 'super', '{"name":"Pesoglavec","type":"bitje","element":"Senca","level":5}'::jsonb),
  ('hudi-duh-ursljegore', 'zora', 53, 'super', '{"name":"Hudi duh z Uršlje gore","type":"bitje","element":"Senca","level":6}'::jsonb),
  ('trot', 'zora', 54, 'ultra', '{"name":"Trot, zmaj teme","type":"bitje","element":"Senca","level":8}'::jsonb),
  ('kresna-noc', 'zora', 55, 'super', '{"name":"Kresna noč","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('ognjeni-dih', 'zora', 56, 'navadna', '{"name":"Ognjeni dih","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('kurentov-ples', 'zora', 57, 'redka', '{"name":"Kurentov ples","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('plima', 'zora', 58, 'redka', '{"name":"Plima","type":"urok","element":"Voda","level":0}'::jsonb),
  ('jutranja-megla', 'zora', 59, 'navadna', '{"name":"Jutranja megla","type":"urok","element":"Voda","level":0}'::jsonb),
  ('zemeljski-plaz', 'zora', 60, 'super', '{"name":"Zemeljski plaz","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('skratov-zaklad', 'zora', 61, 'navadna', '{"name":"Škratov zaklad","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('kamnita-koza', 'zora', 62, 'navadna', '{"name":"Kamnita koža","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('burja', 'zora', 63, 'redka', '{"name":"Burja","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('vrtinec-misli', 'zora', 64, 'navadna', '{"name":"Vrtinec misli","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('krila-vetra', 'zora', 65, 'navadna', '{"name":"Krila vetra","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('studenec-zivljenja', 'zora', 66, 'navadna', '{"name":"Studenec življenja","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('triglavska-roza', 'zora', 67, 'redka', '{"name":"Triglavska roža","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('svetli-scit', 'zora', 68, 'navadna', '{"name":"Svetli ščit","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('klic-iz-pozabe', 'zora', 69, 'redka', '{"name":"Klic iz Pozabe","type":"urok","element":"Senca","level":0}'::jsonb),
  ('temni-obred', 'zora', 70, 'navadna', '{"name":"Temni obred","type":"urok","element":"Senca","level":0}'::jsonb),
  ('prekletstvo', 'zora', 71, 'redka', '{"name":"Prekletstvo","type":"urok","element":"Senca","level":0}'::jsonb),
  ('zlatorogov-rog', 'zora', 72, 'redka', '{"name":"Zlatorogov rog","type":"urok","element":null,"level":0}'::jsonb),
  ('carobni-napoj', 'zora', 73, 'navadna', '{"name":"Čarobni napoj","type":"urok","element":null,"level":0}'::jsonb),
  ('potres', 'zora', 74, 'redka', '{"name":"Potres","type":"urok","element":null,"level":0}'::jsonb),
  ('ognjeni-zid', 'zora', 75, 'redka', '{"name":"Ognjeni zid","type":"zanka","element":"Ogenj","level":0}'::jsonb),
  ('iskre-v-slami', 'zora', 76, 'navadna', '{"name":"Iskre v slami","type":"zanka","element":"Ogenj","level":0}'::jsonb),
  ('vrtinec', 'zora', 77, 'redka', '{"name":"Vrtinec","type":"zanka","element":"Voda","level":0}'::jsonb),
  ('poplava', 'zora', 78, 'redka', '{"name":"Poplava","type":"zanka","element":"Voda","level":0}'::jsonb),
  ('medvedja-jama', 'zora', 79, 'redka', '{"name":"Medvedja jama","type":"zanka","element":"Zemlja","level":0}'::jsonb),
  ('kamniti-zid', 'zora', 80, 'navadna', '{"name":"Kamniti zid","type":"zanka","element":"Zemlja","level":0}'::jsonb),
  ('protiveter', 'zora', 81, 'redka', '{"name":"Protiveter","type":"zanka","element":"Zrak","level":0}'::jsonb),
  ('vetrna-past', 'zora', 82, 'navadna', '{"name":"Vetrna past","type":"zanka","element":"Zrak","level":0}'::jsonb),
  ('blescava', 'zora', 83, 'navadna', '{"name":"Bleščava","type":"zanka","element":"Svetloba","level":0}'::jsonb),
  ('scit-svetlobe', 'zora', 84, 'redka', '{"name":"Ščit svetlobe","type":"zanka","element":"Svetloba","level":0}'::jsonb),
  ('senca-zanka', 'zora', 85, 'redka', '{"name":"Senčna zanka","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('pajkova-mreza', 'zora', 86, 'navadna', '{"name":"Pajkova mreža","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('vstajenje-iz-megle', 'zora', 87, 'navadna', '{"name":"Vstajenje iz megle","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('zrcalo-resnice', 'zora', 88, 'redka', '{"name":"Zrcalo resnice","type":"zanka","element":null,"level":0}'::jsonb),
  ('verige', 'zora', 89, 'navadna', '{"name":"Verige","type":"zanka","element":null,"level":0}'::jsonb),
  ('prazen-sod', 'zora', 90, 'navadna', '{"name":"Prazen sod","type":"zanka","element":null,"level":0}'::jsonb),
  ('pohorska-krona', 'kampanja', 1, 'super', '{"name":"Krona Pohorja","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('barjanski-zmaj', 'kampanja', 2, 'ultra', '{"name":"Barjanski zmaj","type":"bitje","element":"Voda","level":7}'::jsonb),
  ('kolisce', 'kampanja', 3, 'super', '{"name":"Kolišče","type":"zanka","element":"Voda","level":0}'::jsonb),
  ('predjamski-grad', 'kampanja', 4, 'super', '{"name":"Predjamski grad","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('zeleni-lovec', 'kampanja', 5, 'ultra', '{"name":"Zeleni lovec","type":"bitje","element":"Ogenj","level":6}'::jsonb),
  ('morana', 'kampanja', 6, 'ultra', '{"name":"Morana, gospa zime","type":"bitje","element":"Senca","level":8}'::jsonb),
  ('ledeni-dih', 'kampanja', 7, 'super', '{"name":"Ledeni dih","type":"zanka","element":"Senca","level":0}'::jsonb)
on conflict (id) do update set set = excluded.set, num = excluded.num, rarity = excluded.rarity, data = excluded.data;
insert into public.arkana_config (id, config) values
  ('zora', '{"id":"zora","name":"Zora arkan","price":100,"v":1,"slots":[{"n":7,"w":{"navadna":10000}},{"n":1,"w":{"redka":7500,"super":2000,"ultra":500}},{"n":1,"w":{"redka":5000,"super":3200,"ultra":1800},"gold":true}],"pity":10,"finish":{"duh":{"w":44,"rarities":["super","ultra"]},"ultimativna":{"w":28,"rarities":["navadna","redka","super","ultra"]}},"pools":{"navadna":["iskrica","ognjeni-lisjak","plamenski-skrat","kurentov-plesalec","ognjeni-petelin","rakec-iz-potoka","vodna-vila","vidra-s-krke","vodomec","jazbec-varuh","rudarski-skrat","skrat-z-lucko","kamniti-moz","medved-s-sneznika","lastovka","sraka-tatica","duh-burje","veternica","orel-s-triglava","soncni-sokol","svetlobna-vila","danica","beli-konj","vitez-svetle-sulice","nocna-vesca","nocni-skrat","crni-macek","volkodlak","ognjeni-dih","jutranja-megla","skratov-zaklad","kamnita-koza","vrtinec-misli","krila-vetra","studenec-zivljenja","svetli-scit","temni-obred","carobni-napoj","iskre-v-slami","kamniti-zid","vetrna-past","blescava","pajkova-mreza","vstajenje-iz-megle","verige","prazen-sod"],"redka":["kresna-vila","bistriski-povodnjak","duh-jezera","perkmandeljc","vila-z-nanosa","bela-zena","grobni-duh","kurentov-ples","plima","burja","triglavska-roza","klic-iz-pozabe","prekletstvo","zlatorogov-rog","potres","ognjeni-zid","vrtinec","poplava","medvedja-jama","protiveter","scit-svetlobe","senca-zanka","zrcalo-resnice"],"super":["lintvern","kacja-kraljica","ledeni-velikan","peter-klepec","gorski-velikan","vedomec","zlati-ptic","rojenice","zarja","mora","pesoglavec","hudi-duh-ursljegore","kresna-noc","zemeljski-plaz"],"ultra":["kresnik","zmaj-smarne-gore","povodni-moz","speci-kralj","vetrni-zmaj","zlatorog","trot"]}}'::jsonb),
  ('economy', '{"start":300,"daily":30,"training":{"vajenec":8,"vesc":12,"mojster":20},"trainingPerDay":5,"trainingGapSec":45,"exchange":{"coins":20,"iskre":50,"perDay":3},"starterPacks":3,"dust":{"value":{"navadna":5,"redka":20,"super":80,"ultra":300},"finishMult":{"osnovna":1,"ultimativna":4,"duh":20},"craft":{"navadna":50,"redka":200},"keep":3,"craftMax":3}}'::jsonb),
  ('starters', '{"kresni-ogenj":{"iskrica":3,"ognjeni-lisjak":3,"plamenski-skrat":2,"kurentov-plesalec":3,"kresna-vila":2,"ognjeni-petelin":3,"kresnik":1,"lintvern":1,"zmaj-smarne-gore":1,"ognjeni-dih":2,"kurentov-ples":2,"kresna-noc":1,"zlatorogov-rog":1,"ognjeni-zid":2,"iskre-v-slami":2,"zrcalo-resnice":1},"globine-ljubljanice":{"rakec-iz-potoka":2,"vodna-vila":1,"vidra-s-krke":3,"vodomec":3,"bistriski-povodnjak":2,"duh-jezera":2,"kacja-kraljica":2,"povodni-moz":1,"ledeni-velikan":1,"plima":3,"jutranja-megla":1,"zlatorogov-rog":1,"carobni-napoj":1,"vrtinec":2,"poplava":2,"kamniti-zid":1,"zrcalo-resnice":1,"verige":1},"pohorski-skrati":{"jazbec-varuh":2,"rudarski-skrat":3,"skrat-z-lucko":3,"perkmandeljc":3,"kamniti-moz":2,"medved-s-sneznika":3,"peter-klepec":1,"gorski-velikan":1,"speci-kralj":1,"zemeljski-plaz":2,"zlatorogov-rog":2,"kamnita-koza":1,"medvedja-jama":2,"kamniti-zid":2,"verige":2},"vetrovi-nanosa":{"lastovka":3,"sraka-tatica":2,"vila-z-nanosa":3,"duh-burje":3,"veternica":2,"orel-s-triglava":3,"vedomec":1,"zlati-ptic":1,"vetrni-zmaj":1,"burja":2,"vrtinec-misli":2,"krila-vetra":2,"protiveter":2,"vetrna-past":2,"prazen-sod":1},"straza-svita":{"soncni-sokol":2,"svetlobna-vila":3,"danica":2,"beli-konj":3,"bela-zena":2,"vitez-svetle-sulice":3,"rojenice":1,"zarja":1,"zlatorog":1,"studenec-zivljenja":1,"triglavska-roza":2,"svetli-scit":1,"zlatorogov-rog":1,"blescava":2,"scit-svetlobe":2,"zrcalo-resnice":2,"verige":1},"nocna-mora":{"nocna-vesca":3,"nocni-skrat":3,"crni-macek":3,"grobni-duh":2,"mora":2,"volkodlak":3,"pesoglavec":1,"hudi-duh-ursljegore":1,"trot":1,"klic-iz-pozabe":2,"temni-obred":2,"prekletstvo":2,"senca-zanka":2,"pajkova-mreza":1,"vstajenje-iz-megle":2}}'::jsonb),
  ('campaign', '{"v":1,"replayPerDay":10,"replayGapSec":45,"merchantPrice":{"redka":150,"super":450},"regions":["pohorje","barje","kras","triglav","morin"],"duels":["pohorje-1","pohorje-2","pohorje-3","pohorje-4","pohorje-sef","barje-1","barje-2","barje-3","barje-4","barje-sef","barje-izziv","kras-1","kras-2","kras-3","kras-4","kras-sef","kras-izziv","triglav-1","triglav-2","triglav-3","triglav-4","triglav-sef","triglav-izziv","morin-1","morin-2","morin-3","morin-4","morin-sef"],"nodes":{"pohorje-1":{"kind":"duel","region":"pohorje","req":{"nodes":[]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":[]},"starReward":4,"replay":3},"pohorje-2":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-1"]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":[]},"starReward":4,"replay":3},"pohorje-3":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-2"]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":["gorski-velikan"]},"starReward":4,"replay":3},"pohorje-4":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-3"]},"boss":false,"reward":{"iskre":20,"packs":1,"cards":[]},"starReward":4,"replay":3},"pohorje-sef":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["pohorska-krona"]},"starReward":4,"replay":5},"pohorje-trgovec":{"kind":"merchant","region":"pohorje","req":{"nodes":["pohorje-1"]},"pool":["perkmandeljc","peter-klepec","gorski-velikan","zemeljski-plaz","zlatorogov-rog","potres","medvedja-jama","zrcalo-resnice"]},"pohorje-skrinja":{"kind":"chest","region":"pohorje","req":{"nodes":[],"stars":{"region":"pohorje","n":8}},"reward":{"iskre":30,"packs":1,"prah":0}},"barje-1":{"kind":"duel","region":"barje","req":{"nodes":["pohorje-sef"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-2":{"kind":"duel","region":"barje","req":{"nodes":["barje-1"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":["klic-iz-pozabe"]},"starReward":5,"replay":4},"barje-3":{"kind":"duel","region":"barje","req":{"nodes":["barje-2"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-4":{"kind":"duel","region":"barje","req":{"nodes":["barje-3"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-sef":{"kind":"duel","region":"barje","req":{"nodes":["barje-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["barjanski-zmaj","kolisce"]},"starReward":5,"replay":6},"barje-izziv":{"kind":"izziv","region":"barje","req":{"nodes":["barje-2"],"stars":{"region":"barje","n":4}},"boss":false,"reward":{"iskre":40,"packs":1,"cards":[]},"starReward":5,"replay":4},"barje-skrinja":{"kind":"chest","region":"barje","req":{"nodes":[],"stars":{"region":"barje","n":8}},"reward":{"iskre":30,"packs":0,"prah":300}},"kras-1":{"kind":"duel","region":"kras","req":{"nodes":["barje-sef"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-2":{"kind":"duel","region":"kras","req":{"nodes":["kras-1"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":["zlati-ptic"]},"starReward":6,"replay":5},"kras-3":{"kind":"duel","region":"kras","req":{"nodes":["kras-2"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-4":{"kind":"duel","region":"kras","req":{"nodes":["kras-3"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-sef":{"kind":"duel","region":"kras","req":{"nodes":["kras-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["predjamski-grad"]},"starReward":6,"replay":7},"kras-trgovec":{"kind":"merchant","region":"kras","req":{"nodes":["kras-1"]},"pool":["vila-z-nanosa","vedomec","zlati-ptic","burja","zlatorogov-rog","potres","protiveter","zrcalo-resnice"]},"kras-izziv":{"kind":"izziv","region":"kras","req":{"nodes":["kras-2"],"stars":{"region":"kras","n":4}},"boss":false,"reward":{"iskre":50,"packs":1,"cards":[]},"starReward":6,"replay":5},"kras-skrinja":{"kind":"chest","region":"kras","req":{"nodes":[],"stars":{"region":"kras","n":8}},"reward":{"iskre":30,"packs":1,"prah":0}},"triglav-1":{"kind":"duel","region":"triglav","req":{"nodes":["kras-sef"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-2":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-1"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":["zarja"]},"starReward":7,"replay":6},"triglav-3":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-2"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-4":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-3"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-sef":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["zeleni-lovec"]},"starReward":7,"replay":8},"triglav-izziv":{"kind":"izziv","region":"triglav","req":{"nodes":["triglav-2"],"stars":{"region":"triglav","n":4}},"boss":false,"reward":{"iskre":60,"packs":1,"cards":[]},"starReward":7,"replay":6},"triglav-skrinja":{"kind":"chest","region":"triglav","req":{"nodes":[],"stars":{"region":"triglav","n":9}},"reward":{"iskre":40,"packs":1,"prah":0}},"morin-1":{"kind":"duel","region":"morin","req":{"nodes":["triglav-sef"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-2":{"kind":"duel","region":"morin","req":{"nodes":["morin-1"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-3":{"kind":"duel","region":"morin","req":{"nodes":["morin-2"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":["pesoglavec"]},"starReward":8,"replay":7},"morin-4":{"kind":"duel","region":"morin","req":{"nodes":["morin-3"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-sef":{"kind":"duel","region":"morin","req":{"nodes":["morin-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["morana","ledeni-dih"]},"starReward":8,"replay":9},"morin-skrinja":{"kind":"chest","region":"morin","req":{"nodes":[],"stars":{"region":"morin","n":9}},"reward":{"iskre":0,"packs":1,"prah":400}}}}'::jsonb)
on conflict (id) do update set config = excluded.config;
-- ARKANA_DATA:END
