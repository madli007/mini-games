-- =====================================================================
--  ARKANA — iskre ✦, zbirka, paketki z redkostmi, varovalka, prah (prompt 73)
--
--  Idempotentno. Zahteva supabase/schema.sql (private.mg_today, private.mg_imul, profiles, coin_ledger).
--  Klient ničesar ne piše in ne žreba: samo RPC arkana_state(), arkana_starter(deck), arkana_open_pack(komplet, n),
--  arkana_reward('training', težavnost), arkana_dismantle(karte), arkana_craft(karta),
--  arkana_album(igralec); kampanja (prompt 74): arkana_campaign_state/win/chest/buy (razdelek KAMPANJA);
--  dvoboj in sealed (prompt 75): arkana_lock_deck, arkana_match_end/reveal, arkana_sealed_* (razdelek DVOBOJ).
--  menjava in tržnica (prompt 76): arkana_trade_*, arkana_market_*, arkana_mail_seen, arkana_traders (razdelek MENJAVA IN
--  TRŽNICA; zaklep v arkana_escrow, provizija 5 %); preverjanje: tools/arkana-market-check.sql.
--  Iskre so zaprt sistem: s kovanci se ne menjajo v nobeno smer (ne neposredno ne posredno).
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

-- dnevnik isker in prahu (razlogi: start, daily, training, pack, (zgodovinsko exchange), dismantle, craft; 74–76 dodajo svoje)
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
       'left', greatest(0, (eco ->> 'trainingPerDay')::int - case when w.train_day = d then w.train_n else 0 end)));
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
--       arkana_reward('duel', soba) — zmaga v dvoboju s prijateljem (private.arkana_duel_reward, prompt 75)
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
  if p_kind = 'duel' then return private.arkana_duel_reward(uid, p_level); end if;   -- p_level = koda sobe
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

-- menjava kovanci -> iskre je odstranjena (zaprt sistem isker)
drop function if exists public.arkana_exchange();
drop function if exists private.arkana_exchange();
alter table public.arkana_wallets drop column if exists ex_day, drop column if exists ex_n;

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
revoke all on function private.arkana_dismantle(jsonb) from public, anon;
revoke all on function private.arkana_craft(text) from public, anon;
revoke all on function private.arkana_album(uuid) from public, anon;
grant execute on function private.arkana_state() to authenticated;
grant execute on function private.arkana_starter(text) to authenticated;
grant execute on function private.arkana_open_pack(text, int) to authenticated;
grant execute on function private.arkana_reward(text, text) to authenticated;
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
revoke all on function public.arkana_dismantle(jsonb) from public, anon;
revoke all on function public.arkana_craft(text) from public, anon;
revoke all on function public.arkana_album(uuid) from public, anon;
grant execute on function public.arkana_state() to authenticated;
grant execute on function public.arkana_starter(text) to authenticated;
grant execute on function public.arkana_open_pack(text, int) to authenticated;
grant execute on function public.arkana_reward(text, text) to authenticated;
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
    insert into public.arkana_packs (user_id, set, source, qty) values (uid, coalesce(n #>> '{reward,set}', 'zora'), 'kampanja:' || p_node, pk)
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
    insert into public.arkana_packs (user_id, set, source, qty) values (uid, coalesce(n #>> '{reward,set}', 'zora'), 'kampanja:' || p_node, pk)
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
-- =====================================================================
--  DVOBOJ 1v1 IN PAKETNI TURNIR (prompt 75)
--  Dvoboj teče na klientih (commit-reveal, games/arkana/engine/hidden.js); strežnik le:
--  · arkana_lock_deck(soba, hash, deck, vrsta) — zaklene deck za sobo: lastni deck mora biti v zbirki, prednastavljeni
--    enak predlogi, sealed enak decku turnirja. Deck nihče ne bere med igro (tabela brez select pravice).
--  · arkana_match_end(soba, izid) — konec tekme (izid po klientu, na časten način), rating (Elo) in zmage tedna.
--  · arkana_match_reveal(soba) — nasprotnikov zaklenjen deck šele, ko sta oba končala (ali po 3 urah).
--  · arkana_reward('duel', soba) — iskre za zmago: le z zaklenjenim deckom obeh, največ 5 na dan in 2 proti istemu.
--  · sealed: arkana_sealed_state / start / join(soba) / deck / result / finish — bazen 6 paketkov (ločeno od zbirke),
--    karte gredo v zbirko šele ob koncu turnirja. Draft (prompt 101) je vrsta 'draft' istih funkcij: razdelek DRAFT spodaj.
-- =====================================================================
alter table public.arkana_wallets add column if not exists tickets int not null default 0 check (tickets >= 0);
alter table public.arkana_wallets add column if not exists sealed_week text;           -- ISO teden zadnjega vstopa
alter table public.arkana_wallets add column if not exists sealed_n int not null default 0;
alter table public.arkana_wallets add column if not exists sealed_welcome boolean not null default false;

create table if not exists public.arkana_match_decks (
  room_code   text not null references public.rooms(code) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        text not null check (kind in ('own', 'preset', 'mirror', 'sealed')),
  deck_hash   text not null check (deck_hash ~ '^[0-9a-f]{64}$'),
  deck        jsonb not null check (jsonb_typeof(deck) = 'array' and jsonb_array_length(deck) between 20 and 40),
  result      text check (result in ('win', 'loss', 'invalid')),
  ended_at    timestamptz,
  rewarded    boolean not null default false,
  rated       boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (room_code, user_id)
);
create index if not exists arkana_match_decks_user on public.arkana_match_decks (user_id);
-- 2v2 (prompt 77): ekipa 0/1, null = dvoboj 1 proti 1 (brez Elo za ekipne dvoboje)
alter table public.arkana_match_decks add column if not exists team smallint check (team in (0, 1));

create table if not exists public.arkana_duel_rewards (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  opp_id      uuid not null references public.profiles(id) on delete cascade,
  room_code   text not null,
  day         date not null,
  amount      int not null,
  created_at  timestamptz not null default now()
);
alter table public.arkana_duel_rewards add column if not exists id bigint generated always as identity primary key;
create index if not exists arkana_duel_rewards_user_day on public.arkana_duel_rewards (user_id, day);
create index if not exists arkana_duel_rewards_opp on public.arkana_duel_rewards (opp_id);

create table if not exists public.arkana_ratings (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  rating      int not null default 1200,
  games       int not null default 0,
  wins        int not null default 0,
  week        text,
  week_wins   int not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.arkana_sealed (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  room_code   text check (room_code is null or room_code ~ '^[A-HJ-NP-Z2-9]{4}$'),   -- null = solo
  pool        jsonb not null,                       -- [{ id, r, f }] (6 paketkov)
  seeds       jsonb not null,                       -- semena paketkov (revizija)
  deck        jsonb,
  status      text not null default 'build' check (status in ('build', 'play', 'done')),
  wins        int not null default 0,
  losses      int not null default 0,
  matches     int not null default 0,
  last_at     timestamptz,
  entry       text not null check (entry in ('iskre', 'ticket')),
  reward      jsonb,
  created_at  timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists arkana_sealed_user on public.arkana_sealed (user_id, created_at desc);
create unique index if not exists arkana_sealed_solo_active on public.arkana_sealed (user_id) where room_code is null and status <> 'done';
-- ena aktivna vstopnica v isto sobo (koda sobe se lahko kasneje ponovi, zato le za nedokončane)
create unique index if not exists arkana_sealed_room_active on public.arkana_sealed (user_id, room_code) where room_code is not null and status <> 'done';

alter table public.arkana_match_decks  enable row level security;
alter table public.arkana_duel_rewards enable row level security;
alter table public.arkana_ratings      enable row level security;
alter table public.arkana_sealed       enable row level security;
-- decki dvobojev: nihče ne bere neposredno (samo arkana_match_reveal po koncu)
drop policy if exists arkana_duel_rewards_select on public.arkana_duel_rewards;
create policy arkana_duel_rewards_select on public.arkana_duel_rewards for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists arkana_ratings_select on public.arkana_ratings;
create policy arkana_ratings_select on public.arkana_ratings for select to authenticated using (true);
drop policy if exists arkana_sealed_select on public.arkana_sealed;
create policy arkana_sealed_select on public.arkana_sealed for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on table public.arkana_match_decks, public.arkana_duel_rewards, public.arkana_ratings, public.arkana_sealed
  from public, anon, authenticated;
grant select on table public.arkana_duel_rewards, public.arkana_ratings, public.arkana_sealed to authenticated;

-- Ali je trenutni uporabnik član sobe Arkane? Vrne true/false.
create or replace function private.arkana_in_room(p_uid uuid, p_room text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rooms r join public.room_players rp on rp.room_code = r.code
                  where r.code = p_room and r.game = 'arkana' and rp.user_id = p_uid);
$$;

-- Kanonični hash decka (= sha256hex(canonDeck(deck)) v engine/hidden.js; id-ji so ASCII, zato collate "C" = JS sort).
create or replace function private.arkana_deck_hash(p_deck jsonb)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(coalesce(string_agg(x, ',' order by x collate "C"), ''), 'UTF8'), 'sha256'), 'hex')
    from jsonb_array_elements_text(p_deck) x;
$$;

-- Preveri deck (seznam id-jev): velikost, znane karte, izvodi (edinstvene 1). Vrne napako ali null.
create or replace function private.arkana_deck_err(p_deck jsonb, p_min int, p_max int, p_copies int)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  rules jsonb := private.arkana_cfg('deckrules');
  r     record;
begin
  if p_deck is null or jsonb_typeof(p_deck) <> 'array' then return 'bad_deck'; end if;
  if jsonb_array_length(p_deck) < p_min or jsonb_array_length(p_deck) > p_max then return 'bad_size'; end if;
  if exists (select 1 from jsonb_array_elements(p_deck) x where jsonb_typeof(x) <> 'string') then return 'bad_deck'; end if;
  if exists (select 1 from jsonb_array_elements_text(p_deck) x where not exists (select 1 from public.arkana_cards c where c.id = x)) then
    return 'unknown_card';
  end if;
  for r in select x id, count(*)::int n from jsonb_array_elements_text(p_deck) x group by x loop
    if r.n > (case when (rules -> 'unique') ? r.id then 1 else p_copies end) then return 'too_many_copies'; end if;
  end loop;
  return null;
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_lock_deck(soba, hash, deck, vrsta) — zaklep decka za tekmo v sobi
--  napake: not_in_room · bad_kind · bad_deck · bad_size · unknown_card · too_many_copies · bad_hash · not_owned ·
--          not_preset · not_sealed · already_locked · bad_team (2v2: ekipa 0/1, v ekipi sta največ dva)
-- ---------------------------------------------------------------------
drop function if exists public.arkana_lock_deck(text, text, jsonb, text);    -- prejšnji podpis brez ekipe
drop function if exists private.arkana_lock_deck(text, text, jsonb, text);
create or replace function private.arkana_lock_deck(p_room text, p_deck_hash text, p_deck jsonb, p_kind text, p_team int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  e     text;
  h     text;
  ex    public.arkana_match_decks;
  rm    public.rooms;
  sd    public.arkana_sealed;
  r     record;
  ok    boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not private.arkana_in_room(uid, p_room) then raise exception 'not_in_room'; end if;
  if p_kind is null or p_kind not in ('own', 'preset', 'mirror', 'sealed') then raise exception 'bad_kind'; end if;
  if p_team is not null and (p_team not in (0, 1) or p_kind not in ('own', 'preset')) then raise exception 'bad_team'; end if;
  if p_kind = 'sealed' then e := private.arkana_deck_err(p_deck, 20, 40, 99);
  else e := private.arkana_deck_err(p_deck, 30, 40, 3); end if;
  if e is not null then raise exception '%', e; end if;
  h := private.arkana_deck_hash(p_deck);
  if p_deck_hash is distinct from h then raise exception 'bad_hash'; end if;
  if p_kind = 'own' then
    -- vse karte morajo biti v zbirki (vse različice skupaj)
    for r in select x id, count(*)::int n from jsonb_array_elements_text(p_deck) x group by x loop
      if coalesce((select sum(c.qty) from public.arkana_collection c where c.user_id = uid and c.card_id = r.id), 0) < r.n then
        raise exception 'not_owned';
      end if;
    end loop;
  elsif p_kind in ('preset', 'mirror') then
    select exists (
      select 1 from jsonb_each(coalesce(private.arkana_cfg('presets'), private.arkana_cfg('starters'))) s
       where (select string_agg(k.key || ':' || k.value, ',' order by k.key collate "C") from jsonb_each_text(s.value) k)
           = (select string_agg(y.id || ':' || y.n, ',' order by y.id collate "C") from (select x id, count(*) n from jsonb_array_elements_text(p_deck) x group by x) y)
    ) into ok;
    if not ok then raise exception 'not_preset'; end if;
  else
    select * into sd from public.arkana_sealed s where s.user_id = uid and s.room_code = p_room and s.status = 'play' order by s.id desc limit 1;
    if sd.id is null or sd.deck is null or private.arkana_deck_hash(sd.deck) <> h then raise exception 'not_sealed'; end if;
  end if;
  select * into rm from public.rooms k where k.code = p_room;
  select * into ex from public.arkana_match_decks m where m.room_code = p_room and m.user_id = uid for update;
  if ex.user_id is not null and ex.ended_at is null and ex.created_at >= rm.created_at then
    if ex.deck_hash = h and ex.kind = p_kind and ex.team is not distinct from p_team then return jsonb_build_object('locked', true, 'hash', h); end if;
    raise exception 'already_locked';   -- med tekmo decka ni mogoče zamenjati
  end if;
  if p_team is not null and (select count(*) from public.arkana_match_decks m where m.room_code = p_room and m.user_id <> uid
     and m.team = p_team and m.ended_at is null and m.created_at > now() - interval '6 hours') >= 2 then raise exception 'bad_team'; end if;
  insert into public.arkana_match_decks as m (room_code, user_id, kind, deck_hash, deck, team)
  values (p_room, uid, p_kind, h, p_deck, p_team)
  on conflict (room_code, user_id) do update
    set team = excluded.team, kind = excluded.kind, deck_hash = excluded.deck_hash, deck = excluded.deck, result = null, ended_at = null,
        rewarded = false, rated = false, created_at = now();
  return jsonb_build_object('locked', true, 'hash', h);
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_match_end(soba, izid) — 'win' | 'loss' | 'invalid'; enkrat na tekmo. Rating, ko poročata oba (skladno).
-- ---------------------------------------------------------------------
create or replace function private.arkana_match_end(p_room text, p_result text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  wk    text := to_char(private.mg_today(), 'IYYY-IW');
  me    public.arkana_match_decks;
  op    public.arkana_match_decks;
  ra    int; rb int; ea float8; k int := 32; sa float8;
  rt    public.arkana_ratings;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_result is null or p_result not in ('win', 'loss', 'invalid') then raise exception 'bad_result'; end if;
  select * into me from public.arkana_match_decks m where m.room_code = p_room and m.user_id = uid for update;
  if me.user_id is null then raise exception 'no_match'; end if;
  if me.ended_at is null then
    update public.arkana_match_decks m set result = p_result, ended_at = now() where m.room_code = p_room and m.user_id = uid;
    me.result := p_result;
    insert into public.arkana_ratings (user_id) values (uid) on conflict (user_id) do nothing;
    if p_result = 'win' then
      update public.arkana_ratings t set week_wins = case when t.week = wk then t.week_wins + 1 else 1 end, week = wk where t.user_id = uid;
    end if;
  end if;
  select * into op from public.arkana_match_decks m where m.room_code = p_room and m.user_id <> uid and m.created_at > now() - interval '6 hours'
   order by m.created_at desc limit 1 for update;
  -- Elo (samo 1 proti 1): oba sta poročala, izida se ujemata (zmaga + poraz), še ni ocenjeno
  if op.user_id is not null and me.team is null and op.team is null and not me.rated and not op.rated and me.result in ('win', 'loss') and op.result in ('win', 'loss')
     and me.result <> op.result then
    insert into public.arkana_ratings (user_id) values (op.user_id) on conflict (user_id) do nothing;
    select t.rating into ra from public.arkana_ratings t where t.user_id = uid for update;
    select t.rating into rb from public.arkana_ratings t where t.user_id = op.user_id for update;
    ea := 1.0 / (1.0 + power(10.0, (rb - ra) / 400.0));
    sa := case when me.result = 'win' then 1.0 else 0.0 end;
    update public.arkana_ratings t set rating = greatest(100, ra + round(k * (sa - ea))::int), games = t.games + 1,
           wins = t.wins + (sa::int), updated_at = now() where t.user_id = uid;
    update public.arkana_ratings t set rating = greatest(100, rb + round(k * ((1 - sa) - (1 - ea)))::int), games = t.games + 1,
           wins = t.wins + (1 - sa::int), updated_at = now() where t.user_id = op.user_id;
    update public.arkana_match_decks m set rated = true where m.room_code = p_room and m.user_id in (uid, op.user_id);
  end if;
  select * into rt from public.arkana_ratings t where t.user_id = uid;
  return jsonb_build_object('rating', rt.rating, 'games', rt.games, 'wins', rt.wins,
    'week_wins', case when rt.week = wk then rt.week_wins else 0 end, 'week', wk);
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_match_reveal(soba) — hashi zaklenjenih deckov ostalih (vedno), deck šele, ko sta oba končala ali po 3 urah
-- ---------------------------------------------------------------------
create or replace function private.arkana_match_reveal(p_room text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  me   public.arkana_match_decks;
begin
  select * into me from public.arkana_match_decks m where m.room_code = p_room and m.user_id = uid;
  if me.user_id is null then raise exception 'no_match'; end if;
  -- hash je javen že med tekmo (preverjanje razkritja); sam deck šele, ko sta oba končala ali po 3 urah
  return jsonb_build_object('decks', coalesce((select jsonb_agg(jsonb_build_object('user_id', op.user_id, 'kind', op.kind, 'hash', op.deck_hash, 'team', op.team,
    'deck', case when (me.ended_at is not null and op.ended_at is not null) or now() - op.created_at > interval '3 hours' then op.deck end,
    'result', case when me.ended_at is not null then op.result end) order by op.created_at desc)
    from public.arkana_match_decks op where op.room_code = p_room and op.user_id <> uid), '[]'::jsonb));
end $$;

-- Nagrada za zmago v dvoboju (kliče arkana_reward('duel', soba)). Na časten način in omejeno.
create or replace function private.arkana_duel_reward(p_uid uuid, p_room text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  d    date := private.mg_today();
  eco  jsonb := private.arkana_cfg('economy');
  me   public.arkana_match_decks;
  op   public.arkana_match_decks;
  amt  int := (eco ->> 'duel')::int;
  n    int;
  v    bigint;
begin
  perform private.arkana_touch(p_uid);
  select * into me from public.arkana_match_decks m where m.room_code = p_room and m.user_id = p_uid for update;
  if me.user_id is null then raise exception 'no_match'; end if;           -- brez zaklenjenega decka ni nagrade
  if me.result is distinct from 'win' then raise exception 'not_won'; end if;
  if me.rewarded then return jsonb_build_object('granted', 0, 'reason', 'already'); end if;
  if me.kind not in ('own', 'preset') then return jsonb_build_object('granted', 0, 'reason', 'no_reward'); end if;  -- zrcalni in sealed brez isker za dvoboj
  -- nasprotnik: zaklenjen deck v isti sobi, iz iste tekme (zaklepa največ 6 ur narazen); 2v2: človek iz druge ekipe,
  -- najprej tisti, ki nagradi oporeka, nato tisti, proti kateremu je danes najmanj nagrad
  select * into op from public.arkana_match_decks m where m.room_code = p_room and m.user_id <> p_uid
     and case when me.team is null then m.team is null else m.team = 1 - me.team end
     and abs(extract(epoch from m.created_at - me.created_at)) < 21600
   order by (m.result in ('win', 'invalid')) desc nulls last,
            (select count(*) from public.arkana_duel_rewards r where r.user_id = p_uid and r.day = d and r.opp_id = m.user_id), m.created_at desc limit 1;
  if op.user_id is null then raise exception 'no_opponent'; end if;
  if op.result in ('win', 'invalid') then raise exception 'disputed'; end if;  -- oba trdita, da sta zmagala, ali nasprotnik tekmo zavrača
  update public.arkana_match_decks m set rewarded = true where m.room_code = p_room and m.user_id = p_uid;
  select count(*)::int into n from public.arkana_duel_rewards r where r.user_id = p_uid and r.day = d;
  if n >= (eco ->> 'duelPerDay')::int then return jsonb_build_object('granted', 0, 'reason', 'daily_limit'); end if;
  select count(*)::int into n from public.arkana_duel_rewards r where r.user_id = p_uid and r.day = d and r.opp_id = op.user_id;
  if n >= (eco ->> 'duelPerOpp')::int then return jsonb_build_object('granted', 0, 'reason', 'same_opponent'); end if;
  insert into public.arkana_duel_rewards (user_id, opp_id, room_code, day, amount) values (p_uid, op.user_id, p_room, d, amt);
  v := private.arkana_add(p_uid, 'iskre', amt, 'duel', p_room);
  return jsonb_build_object('granted', amt, 'iskre', v);
end $$;

-- ---------------------------------------------------------------------
--  SEALED
-- ---------------------------------------------------------------------
-- 6 svežih paketkov (brez varovalke, ne štejejo v dnevno mejo paketkov). Vrne { pool, seeds }.
create or replace function private.arkana_sealed_roll()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  cfg   jsonb := private.arkana_cfg('zora');
  n     int := (private.arkana_cfg('sealed') ->> 'packs')::int;
  b     bytea;
  seed  bigint;
  res   jsonb;
  pool  jsonb := '[]'::jsonb;
  seeds jsonb := '[]'::jsonb;
  i     int;
begin
  for i in 1 .. n loop
    b := extensions.gen_random_bytes(4);
    seed := (get_byte(b, 0)::bigint << 24) | (get_byte(b, 1)::bigint << 16) | (get_byte(b, 2)::bigint << 8) | get_byte(b, 3)::bigint;
    res := private.arkana_roll(cfg, seed, 0);
    seeds := seeds || to_jsonb(seed);
    pool := pool || (res -> 'cards');
  end loop;
  return jsonb_build_object('pool', pool, 'seeds', seeds);
end $$;

-- Javno stanje sealed igralca.
create or replace function private.arkana_sealed_info(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  sc   jsonb := private.arkana_cfg('sealed');
  w    public.arkana_wallets;
  wk   text := to_char(private.mg_today(), 'IYYY-IW');
  run  public.arkana_sealed;
begin
  select * into w from public.arkana_wallets k where k.user_id = p_uid;
  select * into run from public.arkana_sealed s where s.user_id = p_uid and s.room_code is null and s.status <> 'done';
  return jsonb_build_object('tickets', w.tickets, 'iskre', w.iskre, 'entry', (sc ->> 'entry')::int,
    'left', greatest(0, (sc ->> 'perWeek')::int - case when w.sealed_week = wk then w.sealed_n else 0 end),
    'run', case when run.id is null then null else to_jsonb(run) - 'seeds' end);
end $$;

create or replace function private.arkana_sealed_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); sc jsonb := private.arkana_cfg('sealed'); k int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  k := private.arkana_draft_settle(uid);                   -- zapuščeni drafti (razdelek DRAFT)
  perform private.arkana_touch(uid);
  update public.arkana_wallets k set tickets = k.tickets + (sc ->> 'welcomeTickets')::int, sealed_welcome = true
   where k.user_id = uid and not k.sealed_welcome;
  return private.arkana_sealed_info(uid) || jsonb_build_object('settled', k);
end $$;

-- Vstop: plača vstopnino (iskre ali vstopnica), tedenska meja. Vrne nov zapis.
-- p_kind 'draft': bazen je prazen, karte pridejo iz drafta (razdelek DRAFT).
drop function if exists private.arkana_sealed_enter(uuid, text, text);
create or replace function private.arkana_sealed_enter(p_uid uuid, p_room text, p_entry text, p_kind text default 'sealed')
returns public.arkana_sealed language plpgsql security definer set search_path = '' as $$
declare
  sc   jsonb := private.arkana_cfg('sealed');
  wk   text := to_char(private.mg_today(), 'IYYY-IW');
  w    public.arkana_wallets;
  n    int;
  rl   jsonb;
  run  public.arkana_sealed;
begin
  if p_entry is null or p_entry not in ('iskre', 'ticket') then raise exception 'bad_entry'; end if;
  perform private.arkana_touch(p_uid);                     -- zaklene denarnico
  perform private.arkana_throttle(p_uid);
  select * into w from public.arkana_wallets k where k.user_id = p_uid;
  n := case when w.sealed_week = wk then w.sealed_n else 0 end;
  if n >= (sc ->> 'perWeek')::int then raise exception 'weekly_limit'; end if;
  if p_entry = 'ticket' then
    update public.arkana_wallets k set tickets = k.tickets - 1 where k.user_id = p_uid and k.tickets > 0;
    if not found then raise exception 'no_ticket'; end if;
  else
    perform private.arkana_add(p_uid, 'iskre', -((sc ->> 'entry')::bigint), p_kind, coalesce(p_room, 'solo'));
  end if;
  update public.arkana_wallets k set sealed_week = wk, sealed_n = n + 1 where k.user_id = p_uid;
  if p_kind = 'draft' then
    insert into public.arkana_sealed (user_id, room_code, pool, seeds, entry, kind, status)
    values (p_uid, p_room, '[]'::jsonb, '[]'::jsonb, p_entry, 'draft', 'draft') returning * into run;
    return run;
  end if;
  rl := private.arkana_sealed_roll();
  insert into public.arkana_sealed (user_id, room_code, pool, seeds, entry) values (p_uid, p_room, rl -> 'pool', rl -> 'seeds', p_entry)
  returning * into run;
  return run;
end $$;

-- RPC: arkana_sealed_start(vstop) — solo turnir. napake: already_active · weekly_limit · no_ticket · not_enough_iskre
create or replace function private.arkana_sealed_start(p_entry text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); run public.arkana_sealed;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.arkana_sealed s where s.user_id = uid and s.room_code is null and s.status <> 'done') then
    raise exception 'already_active';
  end if;
  run := private.arkana_sealed_enter(uid, null, p_entry);
  return private.arkana_sealed_info(uid) || jsonb_build_object('run', to_jsonb(run) - 'seeds');
end $$;

-- RPC: arkana_sealed_join(soba, vstop, vrsta) — bazen za turnir v sobi; drugi klic vrne isti bazen (brez nove vstopnine).
--  vrsta 'draft': vstop v draft (napaka draft_started, če se je že začel).
drop function if exists public.arkana_sealed_join(text, text);
drop function if exists private.arkana_sealed_join(text, text);
create or replace function private.arkana_sealed_join(p_room text, p_entry text, p_kind text default 'sealed')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); run public.arkana_sealed;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_kind is null or p_kind not in ('sealed', 'draft') then raise exception 'bad_kind'; end if;
  if not private.arkana_in_room(uid, p_room) then raise exception 'not_in_room'; end if;
  if p_kind = 'draft' then perform pg_advisory_xact_lock(hashtext('arkana_draft:' || p_room)); end if;   -- ne hkrati z arkana_draft_begin
  select * into run from public.arkana_sealed s where s.user_id = uid and s.room_code = p_room and s.status <> 'done';
  if run.id is null then
    if exists (select 1 from public.arkana_sealed s join public.rooms r on r.code = s.room_code
                where s.user_id = uid and s.room_code = p_room and s.created_at >= r.created_at) then
      raise exception 'already_done';                          -- ista soba, turnir je že končan
    end if;
    if p_kind = 'draft' and private.arkana_draft_of(uid, p_room) is not null then raise exception 'draft_started'; end if;
    run := private.arkana_sealed_enter(uid, p_room, p_entry, p_kind);
  end if;
  return private.arkana_sealed_info(uid) || jsonb_build_object('room_run', to_jsonb(run) - 'seeds');
end $$;

-- RPC: arkana_sealed_deck(id, deck) — shrani deck (iz bazena + Osnova), turnir preide v igro.
--  napake: no_run · already_done · bad_size · not_in_pool …
create or replace function private.arkana_sealed_deck(p_id bigint, p_deck jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  sc   jsonb := private.arkana_cfg('sealed');
  run  public.arkana_sealed;
  e    text;
  r    record;
begin
  select * into run from public.arkana_sealed s where s.id = p_id and s.user_id = uid for update;
  if run.id is null then raise exception 'no_run'; end if;
  if run.status = 'done' then raise exception 'already_done'; end if;
  if run.status = 'draft' then raise exception 'not_playing'; end if;
  if run.status = 'play' and run.matches > 0 then raise exception 'already_playing'; end if;
  e := private.arkana_deck_err(p_deck, (sc ->> 'deckMin')::int, (sc ->> 'deckMax')::int, 99);
  if e is not null then raise exception '%', e; end if;
  for r in select x id, count(*)::int n from jsonb_array_elements_text(p_deck) x group by x loop
    if (sc -> 'osnova') ? r.id then continue; end if;
    if (select count(*) from jsonb_array_elements(run.pool) c where c ->> 'id' = r.id) < r.n then raise exception 'not_in_pool'; end if;
  end loop;
  update public.arkana_sealed s set deck = p_deck, status = 'play' where s.id = p_id returning * into run;
  return jsonb_build_object('run', to_jsonb(run) - 'seeds');
end $$;

-- Konec turnirja: karte bazena v zbirko, iskre po zmagah (enkrat). Vrne zapis.
create or replace function private.arkana_sealed_close(p_run public.arkana_sealed)
returns public.arkana_sealed language plpgsql security definer set search_path = '' as $$
declare
  sc   jsonb := private.arkana_cfg('sealed');
  c    jsonb;
  amt  int := (sc -> 'rewards' ->> least(3, p_run.wins))::int;
  run  public.arkana_sealed;
begin
  for c in select x from jsonb_array_elements(p_run.pool) x loop
    perform private.arkana_give(p_run.user_id, c ->> 'id', c ->> 'f', 1);
  end loop;
  if amt > 0 then perform private.arkana_add(p_run.user_id, 'iskre', amt, 'sealed_win', p_run.id::text || ':' || p_run.wins); end if;
  update public.arkana_sealed s set status = 'done', finished_at = now(),
         reward = jsonb_build_object('iskre', amt, 'cards', jsonb_array_length(p_run.pool), 'wins', p_run.wins)
   where s.id = p_run.id returning * into run;
  return run;
end $$;

-- RPC: arkana_sealed_result(id, zmaga) — rezultat dvoboja turnirja (na časten način; najmanj 30 s narazen, največ 3).
--  Solo: konec ob 3 dvobojih ali 2 porazih. napake: no_run · not_playing · too_fast · already_done
create or replace function private.arkana_sealed_result(p_id bigint, p_won boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  sc   jsonb := private.arkana_cfg('sealed');
  run  public.arkana_sealed;
begin
  select * into run from public.arkana_sealed s where s.id = p_id and s.user_id = uid for update;
  if run.id is null then raise exception 'no_run'; end if;
  if run.status = 'done' then raise exception 'already_done'; end if;
  if run.status <> 'play' then raise exception 'not_playing'; end if;
  if run.last_at is not null and now() - run.last_at < make_interval(secs => (sc ->> 'resultGapSec')::int) then raise exception 'too_fast'; end if;
  update public.arkana_sealed s set wins = s.wins + case when p_won then 1 else 0 end, losses = s.losses + case when p_won then 0 else 1 end,
         matches = s.matches + 1, last_at = now() where s.id = p_id returning * into run;
  if run.matches >= (sc ->> 'maxMatches')::int or (run.room_code is null and run.losses >= (sc ->> 'maxLosses')::int) then
    run := private.arkana_sealed_close(run);
  end if;
  return private.arkana_sealed_info(uid) || jsonb_build_object('result_run', to_jsonb(run) - 'seeds', 'collection', private.arkana_coll(uid));
end $$;

-- RPC: arkana_sealed_finish(id) — predčasen konec (preostali dvoboji = porazi): bazen v zbirko, iskre po doseženih zmagah.
create or replace function private.arkana_sealed_finish(p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); run public.arkana_sealed;
begin
  select * into run from public.arkana_sealed s where s.id = p_id and s.user_id = uid for update;
  if run.id is null then raise exception 'no_run'; end if;
  if run.status = 'done' then raise exception 'already_done'; end if;
  if run.status in ('draft', 'build') then raise exception 'not_playing'; end if;   -- najprej sestavi deck
  run := private.arkana_sealed_close(run);
  return private.arkana_sealed_info(uid) || jsonb_build_object('result_run', to_jsonb(run) - 'seeds', 'collection', private.arkana_coll(uid));
end $$;

-- Pravice
revoke all on function private.arkana_in_room(uuid, text) from public, anon, authenticated;
revoke all on function private.arkana_deck_hash(jsonb) from public, anon, authenticated;
revoke all on function private.arkana_deck_err(jsonb, int, int, int) from public, anon, authenticated;
revoke all on function private.arkana_duel_reward(uuid, text) from public, anon, authenticated;
revoke all on function private.arkana_sealed_roll() from public, anon, authenticated;
revoke all on function private.arkana_sealed_info(uuid) from public, anon, authenticated;
revoke all on function private.arkana_sealed_enter(uuid, text, text, text) from public, anon, authenticated;
revoke all on function private.arkana_sealed_close(public.arkana_sealed) from public, anon, authenticated;
revoke all on function private.arkana_lock_deck(text, text, jsonb, text, int) from public, anon;
revoke all on function private.arkana_match_end(text, text) from public, anon;
revoke all on function private.arkana_match_reveal(text) from public, anon;
revoke all on function private.arkana_sealed_state() from public, anon;
revoke all on function private.arkana_sealed_start(text) from public, anon;
revoke all on function private.arkana_sealed_join(text, text, text) from public, anon;
revoke all on function private.arkana_sealed_deck(bigint, jsonb) from public, anon;
revoke all on function private.arkana_sealed_result(bigint, boolean) from public, anon;
revoke all on function private.arkana_sealed_finish(bigint) from public, anon;
grant execute on function private.arkana_lock_deck(text, text, jsonb, text, int) to authenticated;
grant execute on function private.arkana_match_end(text, text) to authenticated;
grant execute on function private.arkana_match_reveal(text) to authenticated;
grant execute on function private.arkana_sealed_state() to authenticated;
grant execute on function private.arkana_sealed_start(text) to authenticated;
grant execute on function private.arkana_sealed_join(text, text, text) to authenticated;
grant execute on function private.arkana_sealed_deck(bigint, jsonb) to authenticated;
grant execute on function private.arkana_sealed_result(bigint, boolean) to authenticated;
grant execute on function private.arkana_sealed_finish(bigint) to authenticated;

create or replace function public.arkana_lock_deck(p_room text, p_deck_hash text, p_deck jsonb, p_kind text, p_team int default null)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_lock_deck(p_room, p_deck_hash, p_deck, p_kind, p_team); $$;
create or replace function public.arkana_match_end(p_room text, p_result text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_match_end(p_room, p_result); $$;
create or replace function public.arkana_match_reveal(p_room text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_match_reveal(p_room); $$;
create or replace function public.arkana_sealed_state()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_state(); $$;
create or replace function public.arkana_sealed_start(p_entry text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_start(p_entry); $$;
create or replace function public.arkana_sealed_join(p_room text, p_entry text, p_kind text default 'sealed')
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_join(p_room, p_entry, p_kind); $$;
create or replace function public.arkana_sealed_deck(p_id bigint, p_deck jsonb)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_deck(p_id, p_deck); $$;
create or replace function public.arkana_sealed_result(p_id bigint, p_won boolean)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_result(p_id, p_won); $$;
create or replace function public.arkana_sealed_finish(p_id bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_sealed_finish(p_id); $$;
revoke all on function public.arkana_lock_deck(text, text, jsonb, text, int) from public, anon;
revoke all on function public.arkana_match_end(text, text) from public, anon;
revoke all on function public.arkana_match_reveal(text) from public, anon;
revoke all on function public.arkana_sealed_state() from public, anon;
revoke all on function public.arkana_sealed_start(text) from public, anon;
revoke all on function public.arkana_sealed_join(text, text, text) from public, anon;
revoke all on function public.arkana_sealed_deck(bigint, jsonb) from public, anon;
revoke all on function public.arkana_sealed_result(bigint, boolean) from public, anon;
revoke all on function public.arkana_sealed_finish(bigint) from public, anon;
grant execute on function public.arkana_lock_deck(text, text, jsonb, text, int) to authenticated;
grant execute on function public.arkana_match_end(text, text) to authenticated;
grant execute on function public.arkana_match_reveal(text) to authenticated;
grant execute on function public.arkana_sealed_state() to authenticated;
grant execute on function public.arkana_sealed_start(text) to authenticated;
grant execute on function public.arkana_sealed_join(text, text, text) to authenticated;
grant execute on function public.arkana_sealed_deck(bigint, jsonb) to authenticated;
grant execute on function public.arkana_sealed_result(bigint, boolean) to authenticated;
grant execute on function public.arkana_sealed_finish(bigint) to authenticated;

-- =====================================================================
--  DRAFT »VZEMI IN PODAJ« (prompt 101) — različica paketnega turnirja: ista vstopnina, tedenska meja in nagrade.
--  Vstop: arkana_sealed_join(soba, vstop, 'draft') → zapis v arkana_sealed (status 'draft', prazen bazen).
--  arkana_draft_begin(soba, težavnost botov) — host: razporedi sedeže (boti dopolnijo na 4 ali 8), odpre prve paketke.
--  arkana_draft_state(soba, odsotni) — moj pogled (samo moj paketek; TV in gledalci brez kart); izvede tudi zapadle izbire.
--  arkana_draft_pick(soba, izbira, karta) — izberi karto. Po 30. izbiri gredo karte v bazen (status 'build'), naprej kot sealed.
--  Stanje drafta (paketki, semena) ni berljivo za klienta. Izbira bota in podajanje = games/arkana/draft/logic.js
--  (tools/arkana-draft-golden.mjs).
-- =====================================================================
create table if not exists public.arkana_drafts (
  id          bigint generated always as identity primary key,
  room_code   text not null check (room_code ~ '^[A-HJ-NP-Z2-9]{4}$'),   -- brez tujega ključa: draft se konča tudi, če sobe ni več
  state       jsonb not null,
  done        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists arkana_drafts_room on public.arkana_drafts (room_code, created_at desc);
alter table public.arkana_drafts enable row level security;      -- brez pravil: samo prek funkcij
revoke all on table public.arkana_drafts from public, anon, authenticated;

alter table public.arkana_sealed add column if not exists kind text not null default 'sealed' check (kind in ('sealed', 'draft'));
alter table public.arkana_sealed add column if not exists draft_id bigint references public.arkana_drafts(id) on delete set null;
create index if not exists arkana_sealed_draft on public.arkana_sealed (draft_id) where draft_id is not null;
alter table public.arkana_sealed drop constraint if exists arkana_sealed_status_check;
alter table public.arkana_sealed add constraint arkana_sealed_status_check check (status in ('draft', 'build', 'play', 'done'));

-- Paketek drafta (10 kart, brez varovalke).
create or replace function private.arkana_draft_pack(p_seed bigint)
returns jsonb language sql stable set search_path = '' as $$
  select private.arkana_roll(private.arkana_cfg('zora') || jsonb_build_object('slots', private.arkana_cfg('draft') -> 'slots'), p_seed, 0) -> 'cards';
$$;

-- Izbira bota: indeks karte v paketku (= botPick v draft/logic.js).
create or replace function private.arkana_draft_bot(p_cfg jsonb, p_level text, p_pack jsonb, p_picks jsonb, p_seed bigint)
returns int language plpgsql immutable set search_path = '' as $$
declare
  l     jsonb := coalesce(p_cfg -> 'levels' -> p_level, p_cfg -> 'levels' -> 'vesc');
  cards jsonb := p_cfg -> 'cards';
  cnt   int[] := array[0, 0, 0, 0, 0, 0];
  big   int := 0;
  spell int := 0;
  np    int := jsonb_array_length(p_picks);
  e1    int := -1;
  e2    int := -1;
  a     bigint := p_seed & 4294967295;
  nx    bigint[];
  v     jsonb;
  c     jsonb;
  e     int;
  s     bigint;
  bs    bigint := -1000000000;
  best  int := 0;
  i     int := 0;
begin
  for c in select x from jsonb_array_elements(p_picks) x loop
    v := cards -> (c ->> 'id'); e := (v ->> 1)::int;
    if e >= 0 then cnt[e + 1] := cnt[e + 1] + 1; end if;
    big := big + (v ->> 2)::int; spell := spell + (v ->> 3)::int;
  end loop;
  for e in 0 .. 5 loop
    if cnt[e + 1] > 0 and (e1 < 0 or cnt[e + 1] > cnt[e1 + 1]) then e1 := e; end if;
  end loop;
  for e in 0 .. 5 loop
    if e <> e1 and cnt[e + 1] > 0 and (e2 < 0 or cnt[e + 1] > cnt[e2 + 1]) then e2 := e; end if;
  end loop;
  for c in select t.x from jsonb_array_elements(p_pack) with ordinality t(x, o) order by t.o loop
    v := cards -> (c ->> 'id'); e := (v ->> 1)::int;
    nx := private.arkana_next(a); a := nx[1];
    s := (v ->> 0)::bigint + ((nx[2] * (l ->> 'noise')::bigint) >> 32);
    if e >= 0 then
      s := s + (l ->> 'el')::int * least(8, cnt[e + 1]);
      if np >= (l ->> 'from')::int and e <> e1 and e <> e2 then s := s - (l ->> 'off')::int; end if;
    end if;
    if (v ->> 2)::int = 1 and big >= (p_cfg ->> 'maxBig')::int then s := s - (l ->> 'big')::int; end if;
    if (v ->> 3)::int = 1 and spell >= (p_cfg ->> 'maxSpell')::int then s := s - (l ->> 'spell')::int; end if;
    if s > bs then bs := s; best := i; end if;
    i := i + 1;
  end loop;
  return best;
end $$;

-- Izvede zrele izbire (vsi izbrali ali je čas potekel) in poda paketke (= advance v draft/logic.js). p_now v ms.
create or replace function private.arkana_draft_advance(p_st jsonb, p_now bigint)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  cfg    jsonb := private.arkana_cfg('draft');
  st     jsonb := p_st;
  n      int := jsonb_array_length(p_st -> 'seats');
  size   int := (cfg ->> 'size')::int;
  packs  int := (cfg ->> 'packs')::int;
  no     int := (p_st ->> 'no')::int;
  at     bigint := (p_st ->> 'at')::bigint;
  until  bigint := (p_st ->> 'until')::bigint;
  seed   bigint := (p_st ->> 'seed')::bigint;
  cur    jsonb[];
  nxt    jsonb[];
  picks  jsonb[];
  chosen jsonb := p_st -> 'chosen';
  ready  boolean;
  lft    int;
  i      int;
  s      int;
  r      int;
  d      int;
begin
  if (st ->> 'done')::boolean then return st; end if;
  select array_agg(x order by o) into cur from jsonb_array_elements(st -> 'cur') with ordinality t(x, o);
  select array_agg(x order by o) into picks from jsonb_array_elements(st -> 'picks') with ordinality t(x, o);
  loop
    lft := jsonb_array_length(cur[1]);
    select bool_and((st -> 'seats' -> k ->> 'bot') is not null or (st -> 'away' ->> k)::boolean or (chosen ->> k) is not null)
      into ready from generate_series(0, n - 1) k;
    exit when lft > 1 and not ready and p_now < until;
    for s in 0 .. n - 1 loop
      i := coalesce((chosen ->> s)::int, private.arkana_draft_bot(cfg, coalesce(st -> 'seats' -> s ->> 'bot', cfg ->> 'auto'),
             cur[s + 1], picks[s + 1], (seed + s * 1000003::bigint + no * 7919::bigint) % 4294967296));
      picks[s + 1] := picks[s + 1] || jsonb_build_array(cur[s + 1] -> i);
      cur[s + 1] := cur[s + 1] - i;
    end loop;
    select jsonb_agg(null::int) into chosen from generate_series(1, n);
    at := least(p_now, until);
    no := no + 1;
    r := no / size;
    if r >= packs then
      return st || jsonb_build_object('done', true, 'no', no, 'at', at, 'until', until, 'cur', '[]'::jsonb, 'picks', to_jsonb(picks), 'chosen', chosen);
    end if;
    if no % size = 0 then
      for s in 0 .. n - 1 loop cur[s + 1] := private.arkana_draft_pack((st -> 'seeds' ->> (r * n + s))::bigint); end loop;
    else
      d := case when r % 2 = 1 then -1 else 1 end;
      nxt := cur;
      for s in 0 .. n - 1 loop cur[s + 1] := nxt[(s - d + n) % n + 1]; end loop;
    end if;
    until := at + (cfg -> 'time' ->> jsonb_array_length(cur[1]))::int * 1000;
  end loop;
  return st || jsonb_build_object('no', no, 'at', at, 'until', until, 'cur', to_jsonb(cur), 'picks', to_jsonb(picks), 'chosen', chosen);
end $$;

-- Začetno stanje (= newDraft). p_seats: [{ id, bot }], p_seeds: n·3 semen paketkov.
create or replace function private.arkana_draft_new(p_seats jsonb, p_seeds jsonb, p_seed bigint, p_now bigint)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('v', 1, 'seats', p_seats, 'seeds', p_seeds, 'seed', p_seed, 'no', 0, 'at', p_now,
    'until', p_now + (private.arkana_cfg('draft') -> 'time' ->> (private.arkana_cfg('draft') ->> 'size')::int)::int * 1000, 'timed', true, 'done', false,
    'cur', jsonb_agg(private.arkana_draft_pack((p_seeds ->> k)::bigint) order by k), 'picks', jsonb_agg('[]'::jsonb),
    'chosen', jsonb_agg(null::int), 'away', jsonb_agg(false))
  from generate_series(0, jsonb_array_length(p_seats) - 1) k;
$$;

create or replace function private.arkana_ms()
returns bigint language sql volatile set search_path = '' as $$ select floor(extract(epoch from clock_timestamp()) * 1000)::bigint; $$;

create or replace function private.arkana_seed32()
returns bigint language sql volatile set search_path = '' as $$
  select (get_byte(b, 0)::bigint << 24) | (get_byte(b, 1)::bigint << 16) | (get_byte(b, 2)::bigint << 8) | get_byte(b, 3)::bigint
    from (select extensions.gen_random_bytes(4) b) x;
$$;

-- Shrani stanje po zapadlih izbirah; ob koncu gredo izbrane karte v bazene igralcev. Vrstica drafta mora biti že zaklenjena.
create or replace function private.arkana_draft_save(p_id bigint, p_st jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare st jsonb := private.arkana_draft_advance(p_st, private.arkana_ms());
begin
  update public.arkana_drafts d set state = st, done = (st ->> 'done')::boolean where d.id = p_id;
  if (st ->> 'done')::boolean then
    update public.arkana_sealed s set status = 'build', seeds = st -> 'seeds', pool = st -> 'picks' -> (q.o::int - 1)
      from jsonb_array_elements(st -> 'seats') with ordinality q(x, o)
     where s.draft_id = p_id and s.status = 'draft' and q.x ->> 'id' = s.user_id::text;
  end if;
  return st;
end $$;

-- Pogled sedeža (= viewOf); p_uid brez sedeža (TV) ne dobi kart.
create or replace function private.arkana_draft_view(p_st jsonb, p_uid uuid)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  me   int;
  dn   boolean := (p_st ->> 'done')::boolean;
begin
  select o::int - 1 into me from jsonb_array_elements(p_st -> 'seats') with ordinality t(x, o) where x ->> 'id' = p_uid::text;
  return jsonb_build_object('no', p_st -> 'no', 'left', coalesce(jsonb_array_length(p_st -> 'cur' -> 0), 0), 'done', dn, 'seat', coalesce(me, -1),
    'ms', case when dn then null else greatest(0, (p_st ->> 'until')::bigint - private.arkana_ms()) end,
    'seats', (select jsonb_agg(jsonb_build_object('id', x -> 'id', 'bot', x -> 'bot', 'away', p_st -> 'away' -> (o::int - 1),
        'picked', (x ->> 'bot') is not null or (p_st -> 'away' ->> (o::int - 1))::boolean or (p_st -> 'chosen' ->> (o::int - 1)) is not null) order by o)
        from jsonb_array_elements(p_st -> 'seats') with ordinality t(x, o)),
    'pack', case when me is null or dn then null else p_st -> 'cur' -> me end,
    'chosen', case when me is null or dn then null else p_st -> 'cur' -> me -> (p_st -> 'chosen' ->> me)::int ->> 'id' end,
    'picks', case when me is null then null else p_st -> 'picks' -> me end,
    'bots', case when dn then (select jsonb_object_agg(x ->> 'id', p_st -> 'picks' -> (o::int - 1))
        from jsonb_array_elements(p_st -> 'seats') with ordinality t(x, o) where (x ->> 'bot') is not null) end);
end $$;

-- Draft trenutne sobe (id) ali null; preveri članstvo.
create or replace function private.arkana_draft_of(p_uid uuid, p_room text)
returns bigint language plpgsql stable security definer set search_path = '' as $$
begin
  if p_uid is null then raise exception 'not_authenticated'; end if;
  if not private.arkana_in_room(p_uid, p_room) then raise exception 'not_in_room'; end if;
  return (select d.id from public.arkana_drafts d join public.rooms r on r.code = d.room_code
           where d.room_code = p_room and d.created_at >= r.created_at order by d.id desc limit 1);
end $$;

-- Nedokončani drafti igralca (zapustil sobo ali zaprl stran): nezačet → vrne vstopnino po 10 min; začet → boti izberejo do konca;
-- turnir, ki se po 3 urah ni končal → karte v zbirko, iskre po doseženih zmagah. Vrne število zaključenih.
create or replace function private.arkana_draft_settle(p_uid uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare
  r   public.arkana_sealed;
  d   public.arkana_drafts;
  k   int := 0;
begin
  for d in select x.* from public.arkana_drafts x where not x.done
             and x.id in (select s.draft_id from public.arkana_sealed s where s.user_id = p_uid and s.status = 'draft') for update loop
    perform private.arkana_draft_save(d.id, d.state);
  end loop;
  for r in select * from public.arkana_sealed s where s.user_id = p_uid and s.kind = 'draft' and s.status <> 'done' for update loop
    if r.draft_id is null and r.status = 'draft' then
      continue when r.created_at > now() - interval '10 minutes';
      delete from public.arkana_sealed s where s.id = r.id;
      if r.entry = 'ticket' then update public.arkana_wallets w set tickets = w.tickets + 1 where w.user_id = p_uid;
      else perform private.arkana_add(p_uid, 'iskre', (private.arkana_cfg('sealed') ->> 'entry')::bigint, 'draft_refund', r.id::text); end if;
      update public.arkana_wallets w set sealed_n = greatest(0, w.sealed_n - 1)
       where w.user_id = p_uid and w.sealed_week = to_char((r.created_at at time zone 'Europe/Ljubljana')::date, 'IYYY-IW');
      k := k + 1;
    elsif r.status in ('build', 'play') and r.created_at < now() - interval '3 hours' then
      perform private.arkana_sealed_close(r);
      k := k + 1;
    end if;
  end loop;
  return k;
end $$;

-- RPC: arkana_draft_begin(soba, težavnost) — host. napake: not_host · bad_level · no_entries. Drugi klic vrne obstoječ draft.
create or replace function private.arkana_draft_begin(p_room text, p_level text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  cfg   jsonb := private.arkana_cfg('draft');
  rm    public.rooms;
  id0   bigint := private.arkana_draft_of(uid, p_room);
  st    jsonb;
  seats jsonb;
  seeds jsonb;
  n     int;
begin
  select * into rm from public.rooms k where k.code = p_room;
  if rm.host_id <> uid then raise exception 'not_host'; end if;
  if p_level is null or not (cfg -> 'levels') ? p_level then raise exception 'bad_level'; end if;
  perform pg_advisory_xact_lock(hashtext('arkana_draft:' || p_room));
  id0 := private.arkana_draft_of(uid, p_room);
  if id0 is null then
    delete from public.arkana_drafts d where d.done and d.created_at < now() - interval '7 days';
    select jsonb_agg(jsonb_build_object('id', e.user_id, 'bot', null)) into seats
      from (select s.user_id from public.arkana_sealed s where s.room_code = p_room and s.kind = 'draft' and s.status = 'draft'
              and s.draft_id is null and s.created_at >= rm.created_at order by s.id limit 8 for update) e;
    if seats is null then raise exception 'no_entries'; end if;
    n := case when jsonb_array_length(seats) <= 4 then 4 else 8 end;
    select jsonb_agg(z.x order by extensions.gen_random_bytes(8)) into seats from (
      select x from jsonb_array_elements(seats) x
      union all select jsonb_build_object('id', 'bot:' || i, 'bot', p_level) from generate_series(1, n - jsonb_array_length(seats)) i) z;
    select jsonb_agg(private.arkana_seed32()) into seeds from generate_series(1, n * (cfg ->> 'packs')::int);
    st := private.arkana_draft_new(seats, seeds, private.arkana_seed32(), private.arkana_ms());
    insert into public.arkana_drafts (room_code, state) values (p_room, st) returning id into id0;
    update public.arkana_sealed s set draft_id = id0 where s.room_code = p_room and s.kind = 'draft' and s.status = 'draft'
       and s.draft_id is null and s.created_at >= rm.created_at and s.user_id::text in (select x ->> 'id' from jsonb_array_elements(seats) x);
  else
    select d.state into st from public.arkana_drafts d where d.id = id0;
  end if;
  return private.arkana_draft_view(st, uid);
end $$;

-- RPC: arkana_draft_state(soba, odsotni) — odsotne (id-ji igralcev) sme javiti le host; kdor pokliče sam, ni več odsoten. null = draft še ni začet.
create or replace function private.arkana_draft_state(p_room text, p_away jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  did  bigint := private.arkana_draft_of(uid, p_room);
  st   jsonb;
  hst  boolean;
  s    record;
  nw   boolean;
begin
  if did is null then return null; end if;
  select d.state into st from public.arkana_drafts d where d.id = did for update;
  if not (st ->> 'done')::boolean then
    select r.host_id = uid into hst from public.rooms r where r.code = p_room;
    for s in select x ->> 'id' id, (x ->> 'bot') is not null bot, o::int - 1 i from jsonb_array_elements(st -> 'seats') with ordinality t(x, o) loop
      if s.bot then continue; end if;
      nw := case when s.id = uid::text then false
                 when hst and jsonb_typeof(p_away) = 'array' then p_away ? s.id
                 else (st -> 'away' ->> s.i)::boolean end;
      st := jsonb_set(st, array['away', s.i::text], to_jsonb(nw));
    end loop;
    st := private.arkana_draft_save(did, st);
  end if;
  return private.arkana_draft_view(st, uid);
end $$;

-- RPC: arkana_draft_pick(soba, izbira 0–29, karta) — prepozna ali ponovljena izbira ne spremeni ničesar (vrne trenutni pogled).
--  napake: no_draft · not_seated · bad_card
create or replace function private.arkana_draft_pick(p_room text, p_no int, p_card text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  did  bigint := private.arkana_draft_of(uid, p_room);
  st   jsonb;
  me   int;
  i    int;
begin
  if did is null then raise exception 'no_draft'; end if;
  select d.state into st from public.arkana_drafts d where d.id = did for update;
  select o::int - 1 into me from jsonb_array_elements(st -> 'seats') with ordinality t(x, o) where x ->> 'id' = uid::text;
  if me is null then raise exception 'not_seated'; end if;
  st := private.arkana_draft_save(did, st);                      -- najprej zapadle izbire
  if not (st ->> 'done')::boolean and (st ->> 'no')::int = p_no and (st -> 'chosen' ->> me) is null then
    select o::int - 1 into i from jsonb_array_elements(st -> 'cur' -> me) with ordinality t(x, o) where x ->> 'id' = p_card;
    if i is null then raise exception 'bad_card'; end if;
    st := jsonb_set(jsonb_set(st, array['chosen', me::text], to_jsonb(i)), array['away', me::text], 'false'::jsonb);
    st := private.arkana_draft_save(did, st);
  end if;
  return private.arkana_draft_view(st, uid);
end $$;

revoke all on function private.arkana_draft_pack(bigint) from public, anon, authenticated;
revoke all on function private.arkana_draft_bot(jsonb, text, jsonb, jsonb, bigint) from public, anon, authenticated;
revoke all on function private.arkana_draft_advance(jsonb, bigint) from public, anon, authenticated;
revoke all on function private.arkana_draft_new(jsonb, jsonb, bigint, bigint) from public, anon, authenticated;
revoke all on function private.arkana_ms() from public, anon, authenticated;
revoke all on function private.arkana_seed32() from public, anon, authenticated;
revoke all on function private.arkana_draft_save(bigint, jsonb) from public, anon, authenticated;
revoke all on function private.arkana_draft_view(jsonb, uuid) from public, anon, authenticated;
revoke all on function private.arkana_draft_of(uuid, text) from public, anon, authenticated;
revoke all on function private.arkana_draft_settle(uuid) from public, anon, authenticated;
revoke all on function private.arkana_draft_begin(text, text) from public, anon;
revoke all on function private.arkana_draft_state(text, jsonb) from public, anon;
revoke all on function private.arkana_draft_pick(text, int, text) from public, anon;
grant execute on function private.arkana_draft_begin(text, text) to authenticated;
grant execute on function private.arkana_draft_state(text, jsonb) to authenticated;
grant execute on function private.arkana_draft_pick(text, int, text) to authenticated;
create or replace function public.arkana_draft_begin(p_room text, p_level text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_draft_begin(p_room, p_level); $$;
create or replace function public.arkana_draft_state(p_room text, p_away jsonb default null)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_draft_state(p_room, p_away); $$;
create or replace function public.arkana_draft_pick(p_room text, p_no int, p_card text)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_draft_pick(p_room, p_no, p_card); $$;
revoke all on function public.arkana_draft_begin(text, text) from public, anon;
revoke all on function public.arkana_draft_state(text, jsonb) from public, anon;
revoke all on function public.arkana_draft_pick(text, int, text) from public, anon;
grant execute on function public.arkana_draft_begin(text, text) to authenticated;
grant execute on function public.arkana_draft_state(text, jsonb) to authenticated;
grant execute on function public.arkana_draft_pick(text, int, text) to authenticated;

-- =====================================================================
--  MENJAVA IN TRŽNICA (prompt 76)
--  Vse, kar premika karte ali iskre, je ena atomarna funkcija (security definer v private, public ovojnica).
--  · Menjava: arkana_trade_offer(komu, dam, dam ✦, želim, želim ✦, sporočilo, protiponudba na) · arkana_trade_accept /
--    decline / cancel(ponudba). Ob oddaji se moje karte in iskre zaklenejo (arkana_escrow), ob zavrnitvi, preklicu,
--    protiponudbi ali poteku (3 dni) se vrnejo; ob sprejemu se v eni transakciji preveri, da ima prejemnik zahtevano.
--  · Tržnica: arkana_market_list(karta, različica, cena) · arkana_market_cancel(oglas) · arkana_market_buy(oglas) —
--    provizija 5 % (izgine), meje cen po redkosti in različici (config 'market' = games/arkana/market/logic.js),
--    oglas poteče po 7 dneh (leno: private.arkana_mk_expire ob vsakem branju in pisanju; brez pg_cron).
--  · Branje: arkana_market() (odprti oglasi + dnevni povzetki cen 30 dni), arkana_trade_state() (moje ponudbe,
--    oglasi, zgodovina, pošta), arkana_traders() (igralci z zbirko), arkana_mail_seen().
--  Omejitve: 30 dejanj na minuto, 4 na sekundo, 50 nakupov na dan, 20 odprtih oglasov in 20 poslanih ponudb.
--  Karte kampanje (nagrade šefov) se ne menjajo in ne prodajajo (config market.sets). Iskre → kovanci ne obstaja.
--  Ohranitev: karte (zbirka + zaklep) se ohranijo; iskre (denarnice + zaklep) se zmanjšajo natanko za provizijo.
-- =====================================================================
alter table public.arkana_wallets add column if not exists mk_at timestamptz;          -- okno 1 min za dejanja tržnice
alter table public.arkana_wallets add column if not exists mk_n int not null default 0;
alter table public.arkana_wallets add column if not exists buy_day date;                -- dnevna meja nakupov
alter table public.arkana_wallets add column if not exists buy_n int not null default 0;

create table if not exists public.arkana_offers (
  id          bigint generated always as identity primary key,
  from_id     uuid not null references public.profiles(id) on delete cascade,
  to_id       uuid not null references public.profiles(id) on delete cascade,
  give        jsonb not null default '[]'::jsonb,       -- [{ card, finish, qty }] (pošiljatelj da; zaklenjeno)
  give_iskre  int not null default 0 check (give_iskre >= 0),
  want        jsonb not null default '[]'::jsonb,       -- [{ card, finish, qty }] (pošiljatelj želi)
  want_iskre  int not null default 0 check (want_iskre >= 0),
  msg         text check (msg is null or msg ~ '^[a-z-]{1,20}$'),
  parent_id   bigint references public.arkana_offers(id) on delete set null,   -- protiponudba na
  status      text not null default 'open' check (status in ('open', 'accepted', 'declined', 'cancelled', 'expired', 'countered')),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  closed_at   timestamptz,
  seen_from   boolean not null default true,            -- pošiljatelj je videl izid
  seen_to     boolean not null default false,           -- prejemnik je videl ponudbo
  check (from_id <> to_id)
);
create index if not exists arkana_offers_from on public.arkana_offers (from_id, status);
create index if not exists arkana_offers_to on public.arkana_offers (to_id, status);
create index if not exists arkana_offers_open on public.arkana_offers (expires_at) where status = 'open';
create index if not exists arkana_offers_parent on public.arkana_offers (parent_id);

create table if not exists public.arkana_listings (
  id          bigint generated always as identity primary key,
  seller_id   uuid not null references public.profiles(id) on delete cascade,
  card_id     text not null references public.arkana_cards(id),
  finish      text not null check (finish in ('osnovna', 'ultimativna', 'duh')),
  price       int not null check (price > 0),
  status      text not null default 'open' check (status in ('open', 'sold', 'cancelled', 'expired')),
  buyer_id    uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  closed_at   timestamptz,
  seen        boolean not null default true             -- prodajalec je videl izid (false ob prodaji ali poteku)
);
create index if not exists arkana_listings_open on public.arkana_listings (card_id, finish, price) where status = 'open';
create index if not exists arkana_listings_open_exp on public.arkana_listings (expires_at) where status = 'open';
create index if not exists arkana_listings_seller on public.arkana_listings (seller_id, created_at desc);
create index if not exists arkana_listings_buyer on public.arkana_listings (buyer_id);

-- zaklep: karte (ali iskre) ponudbe ali oglasa, odštete od zbirke/denarnice
create table if not exists public.arkana_escrow (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  offer_id    bigint references public.arkana_offers(id) on delete cascade,
  listing_id  bigint references public.arkana_listings(id) on delete cascade,
  card_id     text references public.arkana_cards(id),
  finish      text check (finish is null or finish in ('osnovna', 'ultimativna', 'duh')),
  qty         int not null default 0 check (qty >= 0),
  iskre       bigint not null default 0 check (iskre >= 0),
  created_at  timestamptz not null default now(),
  check ((offer_id is null) <> (listing_id is null)),
  check ((card_id is not null and finish is not null and qty > 0 and iskre = 0) or (card_id is null and finish is null and qty = 0 and iskre > 0))
);
create index if not exists arkana_escrow_user on public.arkana_escrow (user_id);
create index if not exists arkana_escrow_offer on public.arkana_escrow (offer_id);
create index if not exists arkana_escrow_listing on public.arkana_escrow (listing_id);
create index if not exists arkana_escrow_card on public.arkana_escrow (card_id);

create table if not exists public.arkana_trades (
  id          bigint generated always as identity primary key,
  offer_id    bigint not null unique references public.arkana_offers(id) on delete cascade,
  a_id        uuid references public.profiles(id) on delete set null,     -- pošiljatelj ponudbe
  b_id        uuid references public.profiles(id) on delete set null,     -- sprejel
  a_gave      jsonb not null,
  a_iskre     int not null default 0,
  b_gave      jsonb not null,
  b_iskre     int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists arkana_trades_a on public.arkana_trades (a_id);
create index if not exists arkana_trades_b on public.arkana_trades (b_id);

create table if not exists public.arkana_market_history (
  id          bigint generated always as identity primary key,
  listing_id  bigint not null unique references public.arkana_listings(id) on delete cascade,
  card_id     text not null references public.arkana_cards(id),
  finish      text not null,
  price       int not null,
  fee         int not null,
  seller_id   uuid references public.profiles(id) on delete set null,
  buyer_id    uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists arkana_market_history_card on public.arkana_market_history (card_id, finish, created_at);
create index if not exists arkana_market_history_seller on public.arkana_market_history (seller_id);
create index if not exists arkana_market_history_buyer on public.arkana_market_history (buyer_id);

alter table public.arkana_offers         enable row level security;
alter table public.arkana_listings       enable row level security;
alter table public.arkana_escrow         enable row level security;
alter table public.arkana_trades         enable row level security;
alter table public.arkana_market_history enable row level security;
-- ponudbe le obema stranema; oglasi vsem prijavljenim; zaklep in dnevniki le lastniku
drop policy if exists arkana_offers_select on public.arkana_offers;
create policy arkana_offers_select on public.arkana_offers for select to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()));
drop policy if exists arkana_listings_select on public.arkana_listings;
create policy arkana_listings_select on public.arkana_listings for select to authenticated using (true);
drop policy if exists arkana_escrow_select on public.arkana_escrow;
create policy arkana_escrow_select on public.arkana_escrow for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists arkana_trades_select on public.arkana_trades;
create policy arkana_trades_select on public.arkana_trades for select to authenticated
  using (a_id = (select auth.uid()) or b_id = (select auth.uid()));
drop policy if exists arkana_market_history_select on public.arkana_market_history;
create policy arkana_market_history_select on public.arkana_market_history for select to authenticated
  using (seller_id = (select auth.uid()) or buyer_id = (select auth.uid()));
revoke all on table public.arkana_offers, public.arkana_listings, public.arkana_escrow, public.arkana_trades, public.arkana_market_history
  from public, anon, authenticated;
grant select on table public.arkana_offers, public.arkana_listings, public.arkana_escrow, public.arkana_trades, public.arkana_market_history
  to authenticated;

-- ---------------------------------------------------------------------
--  Pomožne
-- ---------------------------------------------------------------------
create or replace function private.arkana_player(p_uid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'nickname', p.nickname, 'avatar', p.avatar, 'equipped', p.equipped)
    from public.profiles p where p.id = p_uid;
$$;

-- Omejitev: actionsPerMin dejanj tržnice/menjave na minuto (denarnica je že zaklenjena). Napaka: rate_limit.
create or replace function private.arkana_mk_limit(p_uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  w   public.arkana_wallets;
  mx  int := (private.arkana_cfg('market') ->> 'actionsPerMin')::int;
begin
  select * into w from public.arkana_wallets k where k.user_id = p_uid;
  if w.mk_at is not null and clock_timestamp() - w.mk_at < interval '1 minute' then
    if w.mk_n >= mx then raise exception 'rate_limit'; end if;
    update public.arkana_wallets k set mk_n = k.mk_n + 1 where k.user_id = p_uid;
  else
    update public.arkana_wallets k set mk_at = clock_timestamp(), mk_n = 1 where k.user_id = p_uid;
  end if;
end $$;

-- Odvzame izvode iz zbirke. Napaka: not_owned.
create or replace function private.arkana_take(p_uid uuid, p_card text, p_finish text, p_n int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_n is null or p_n <= 0 then raise exception 'bad_items'; end if;
  delete from public.arkana_collection c where c.user_id = p_uid and c.card_id = p_card and c.finish = p_finish and c.qty = p_n;
  if not found then
    update public.arkana_collection c set qty = c.qty - p_n
     where c.user_id = p_uid and c.card_id = p_card and c.finish = p_finish and c.qty > p_n;
    if not found then raise exception 'not_owned'; end if;
  end if;
end $$;

-- Preveri in združi postavke ponudbe: [{ card, finish, qty }] → urejen seznam brez ponovitev.
-- napake: bad_items · not_tradable · too_many_cards
create or replace function private.arkana_items(p_items jsonb, p_max int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  it    jsonb;
  sets  jsonb := private.arkana_cfg('market') -> 'sets';
  q     numeric;
  tot   int := 0;
  res   jsonb;
begin
  if p_items is null or p_items = 'null'::jsonb then return '[]'::jsonb; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > p_max then raise exception 'bad_items'; end if;
  for it in select x from jsonb_array_elements(p_items) x loop
    if jsonb_typeof(it) <> 'object' or jsonb_typeof(it -> 'qty') is distinct from 'number' or jsonb_typeof(it -> 'card') is distinct from 'string' then
      raise exception 'bad_items';
    end if;
    q := (it ->> 'qty')::numeric;
    if q <> trunc(q) or q < 1 or q > p_max then raise exception 'bad_items'; end if;
    if coalesce(it ->> 'finish', '') not in ('osnovna', 'ultimativna', 'duh') then raise exception 'bad_items'; end if;
    if not exists (select 1 from public.arkana_cards k where k.id = it ->> 'card' and sets ? k.set) then raise exception 'not_tradable'; end if;
    tot := tot + q::int;
  end loop;
  if tot > p_max then raise exception 'too_many_cards'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('card', s.c, 'finish', s.f, 'qty', s.n) order by s.c collate "C", s.f collate "C"), '[]'::jsonb) into res
    from (select x ->> 'card' c, x ->> 'finish' f, sum((x ->> 'qty')::numeric)::int n from jsonb_array_elements(p_items) x group by 1, 2) s;
  return res;
end $$;

-- Vrne zaklenjeno lastniku (karte v zbirko, iskre v denarnico) in zbriše zaklep. p_kind: 'offer' | 'listing'.
create or replace function private.arkana_unescrow(p_kind text, p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare e public.arkana_escrow;
begin
  for e in select * from public.arkana_escrow x
            where (p_kind = 'offer' and x.offer_id = p_id) or (p_kind = 'listing' and x.listing_id = p_id) order by x.id loop
    if e.card_id is not null then perform private.arkana_give(e.user_id, e.card_id, e.finish, e.qty);
    else perform private.arkana_add(e.user_id, 'iskre', e.iskre, 'escrow-return', left(p_kind, 1) || ':' || p_id); end if;
  end loop;
  delete from public.arkana_escrow x where (p_kind = 'offer' and x.offer_id = p_id) or (p_kind = 'listing' and x.listing_id = p_id);
end $$;

-- Leno zapiranje potečenih ponudb in oglasov (ob vsakem branju/pisanju tržnice; brez pg_cron).
create or replace function private.arkana_mk_expire()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r  record;
  n  int := 0;
begin
  for r in select o.id from public.arkana_offers o where o.status = 'open' and o.expires_at <= now() order by o.id for update skip locked loop
    update public.arkana_offers o set status = 'expired', closed_at = now(), seen_from = false, seen_to = true where o.id = r.id;
    perform private.arkana_unescrow('offer', r.id);
    n := n + 1;
  end loop;
  for r in select l.id from public.arkana_listings l where l.status = 'open' and l.expires_at <= now() order by l.id for update skip locked loop
    update public.arkana_listings l set status = 'expired', closed_at = now(), seen = false where l.id = r.id;
    perform private.arkana_unescrow('listing', r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Ponudba kot JSON za klienta (seen = ali sem jo jaz že videl).
create or replace function private.arkana_offer_json(o public.arkana_offers, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'from', o.from_id, 'to', o.to_id, 'give', o.give, 'give_iskre', o.give_iskre,
    'want', o.want, 'want_iskre', o.want_iskre, 'msg', o.msg, 'parent', o.parent_id, 'status', o.status,
    'created_at', o.created_at, 'expires_at', o.expires_at, 'closed_at', o.closed_at,
    'seen', case when o.from_id = p_me then o.seen_from else o.seen_to end);
$$;

create or replace function private.arkana_listing_json(l public.arkana_listings)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'seller', l.seller_id, 'card', l.card_id, 'finish', l.finish, 'price', l.price,
    'status', l.status, 'buyer', l.buyer_id, 'created_at', l.created_at, 'expires_at', l.expires_at, 'closed_at', l.closed_at, 'seen', l.seen);
$$;

-- ---------------------------------------------------------------------
--  RPC: arkana_trade_offer — nova ponudba (ali protiponudba na p_parent: stara se zapre, zaklep se vrne)
--  napake: bad_target · unknown_player · bad_items · not_tradable · too_many_cards · bad_iskre · empty_offer · bad_msg ·
--          not_open · too_many_offers · target_missing · not_owned · not_enough_iskre · rate_limit · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_trade_offer(p_to uuid, p_give jsonb, p_give_iskre int, p_want jsonb, p_want_iskre int, p_msg text, p_parent bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  cfg   jsonb := private.arkana_cfg('market');
  mx    int := (cfg ->> 'offerMaxCards')::int;
  g     jsonb;
  wn    jsonb;
  gi    int := coalesce(p_give_iskre, 0);
  wi    int := coalesce(p_want_iskre, 0);
  par   public.arkana_offers;
  it    jsonb;
  oid   bigint;
  o     public.arkana_offers;
begin
  perform private.arkana_mk_expire();
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  if p_to is null or p_to = uid then raise exception 'bad_target'; end if;
  if not exists (select 1 from public.arkana_wallets k where k.user_id = p_to and k.starter is not null) then raise exception 'unknown_player'; end if;
  g := private.arkana_items(p_give, mx);
  wn := private.arkana_items(p_want, mx);
  if gi < 0 or wi < 0 or gi > (cfg ->> 'offerMaxIskre')::int or wi > (cfg ->> 'offerMaxIskre')::int then raise exception 'bad_iskre'; end if;
  if jsonb_array_length(g) = 0 and jsonb_array_length(wn) = 0 then raise exception 'empty_offer'; end if;
  if p_msg is not null and not ((cfg -> 'messages') ? p_msg) then raise exception 'bad_msg'; end if;
  if p_parent is not null then
    select * into par from public.arkana_offers x where x.id = p_parent for update;
    if par.id is null or par.to_id <> uid or par.from_id <> p_to or par.status <> 'open' then raise exception 'not_open'; end if;
    update public.arkana_offers x set status = 'countered', closed_at = now(), seen_from = false, seen_to = true where x.id = p_parent;
    perform private.arkana_unescrow('offer', p_parent);
  end if;
  if (select count(*) from public.arkana_offers x where x.from_id = uid and x.status = 'open') >= (cfg ->> 'offersOpenMax')::int then
    raise exception 'too_many_offers';
  end if;
  -- prejemnik mora zahtevane karte imeti zdaj (dokončno se preveri ob sprejemu)
  for it in select x from jsonb_array_elements(wn) x loop
    if coalesce((select c.qty from public.arkana_collection c where c.user_id = p_to and c.card_id = it ->> 'card' and c.finish = it ->> 'finish'), 0) < (it ->> 'qty')::int then
      raise exception 'target_missing';
    end if;
  end loop;
  insert into public.arkana_offers (from_id, to_id, give, give_iskre, want, want_iskre, msg, parent_id, expires_at)
  values (uid, p_to, g, gi, wn, wi, p_msg, p_parent, now() + make_interval(days => (cfg ->> 'offerDays')::int))
  returning id into oid;
  -- zaklep mojih kart in isker
  for it in select x from jsonb_array_elements(g) x loop
    perform private.arkana_take(uid, it ->> 'card', it ->> 'finish', (it ->> 'qty')::int);
    insert into public.arkana_escrow (user_id, offer_id, card_id, finish, qty) values (uid, oid, it ->> 'card', it ->> 'finish', (it ->> 'qty')::int);
  end loop;
  if gi > 0 then
    perform private.arkana_add(uid, 'iskre', -gi, 'trade-escrow', 'o:' || oid);
    insert into public.arkana_escrow (user_id, offer_id, iskre) values (uid, oid, gi);
  end if;
  select * into o from public.arkana_offers x where x.id = oid;
  return private.arkana_info(uid) || jsonb_build_object('offer', private.arkana_offer_json(o, uid), 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_trade_accept(ponudba) — prejemnik sprejme; vse v eni transakciji
--  napake: unknown_offer · not_open · not_owned (prejemnik karte nima več; ponudba ostane) · not_enough_iskre · rate_limit
-- ---------------------------------------------------------------------
create or replace function private.arkana_trade_accept(p_offer bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  o    public.arkana_offers;
  it   jsonb;
  e    public.arkana_escrow;
  ref  text := 'o:' || p_offer;
begin
  perform private.arkana_mk_expire();
  select * into o from public.arkana_offers x where x.id = p_offer for update;
  if o.id is null or o.to_id is distinct from uid then raise exception 'unknown_offer'; end if;
  if o.status <> 'open' or o.expires_at <= now() then raise exception 'not_open'; end if;
  perform 1 from public.arkana_wallets k where k.user_id in (o.from_id, o.to_id) order by k.user_id for update;   -- vrstni red zaklepanja
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  -- prejemnik (jaz) da zahtevano
  for it in select x from jsonb_array_elements(o.want) x loop
    perform private.arkana_take(uid, it ->> 'card', it ->> 'finish', (it ->> 'qty')::int);
    perform private.arkana_give(o.from_id, it ->> 'card', it ->> 'finish', (it ->> 'qty')::int);
  end loop;
  if o.want_iskre > 0 then
    perform private.arkana_add(uid, 'iskre', -o.want_iskre, 'trade', ref);
    perform private.arkana_add(o.from_id, 'iskre', o.want_iskre, 'trade', ref);
  end if;
  -- zaklenjeno od pošiljatelja meni
  for e in select * from public.arkana_escrow x where x.offer_id = p_offer order by x.id loop
    if e.card_id is not null then perform private.arkana_give(uid, e.card_id, e.finish, e.qty);
    else perform private.arkana_add(uid, 'iskre', e.iskre, 'trade', ref); end if;
  end loop;
  delete from public.arkana_escrow x where x.offer_id = p_offer;
  update public.arkana_offers x set status = 'accepted', closed_at = now(), seen_from = false, seen_to = true where x.id = p_offer;
  insert into public.arkana_trades (offer_id, a_id, b_id, a_gave, a_iskre, b_gave, b_iskre)
  values (p_offer, o.from_id, uid, o.give, o.give_iskre, o.want, o.want_iskre);
  update public.arkana_wallets k set stats = private.arkana_stat(k.stats, 'trades', 1) where k.user_id in (o.from_id, uid);
  select * into o from public.arkana_offers x where x.id = p_offer;
  return private.arkana_info(uid) || jsonb_build_object('offer', private.arkana_offer_json(o, uid), 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_trade_decline(ponudba) — prejemnik zavrne · arkana_trade_cancel(ponudba) — pošiljatelj prekliče
--  Zaklep se vrne pošiljatelju. napake: unknown_offer · not_open · rate_limit
-- ---------------------------------------------------------------------
create or replace function private.arkana_trade_close(p_offer bigint, p_cancel boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  o    public.arkana_offers;
begin
  perform private.arkana_mk_expire();
  select * into o from public.arkana_offers x where x.id = p_offer for update;
  if o.id is null or (p_cancel and o.from_id is distinct from uid) or (not p_cancel and o.to_id is distinct from uid) then
    raise exception 'unknown_offer';
  end if;
  if o.status <> 'open' then raise exception 'not_open'; end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  update public.arkana_offers x
     set status = case when p_cancel then 'cancelled' else 'declined' end, closed_at = now(),
         seen_from = p_cancel, seen_to = true
   where x.id = p_offer;
  perform private.arkana_unescrow('offer', p_offer);
  select * into o from public.arkana_offers x where x.id = p_offer;
  return private.arkana_info(uid) || jsonb_build_object('offer', private.arkana_offer_json(o, uid), 'collection', private.arkana_coll(uid));
end $$;
create or replace function private.arkana_trade_decline(p_offer bigint)
returns jsonb language sql security definer set search_path = '' as $$ select private.arkana_trade_close(p_offer, false); $$;
create or replace function private.arkana_trade_cancel(p_offer bigint)
returns jsonb language sql security definer set search_path = '' as $$ select private.arkana_trade_close(p_offer, true); $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_market_list(karta, različica, cena) — oglas; karta se zaklene
--  napake: not_tradable · bad_price · too_many_listings · not_owned · rate_limit · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_market_list(p_card text, p_finish text, p_price int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  cfg  jsonb := private.arkana_cfg('market');
  k    public.arkana_cards;
  lo   bigint;
  hi   bigint;
  lid  bigint;
  l    public.arkana_listings;
begin
  perform private.arkana_mk_expire();
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  select * into k from public.arkana_cards c where c.id = p_card;
  if k.id is null or not ((cfg -> 'sets') ? k.set) or coalesce(p_finish, '') not in ('osnovna', 'ultimativna', 'duh') then raise exception 'not_tradable'; end if;
  lo := (cfg #>> array['price', k.rarity, '0'])::bigint * (cfg #>> array['finishMult', p_finish])::bigint;
  hi := (cfg #>> array['price', k.rarity, '1'])::bigint * (cfg #>> array['finishMult', p_finish])::bigint;
  if p_price is null or p_price < lo or p_price > hi then raise exception 'bad_price'; end if;
  if (select count(*) from public.arkana_listings x where x.seller_id = uid and x.status = 'open') >= (cfg ->> 'listingsMax')::int then
    raise exception 'too_many_listings';
  end if;
  perform private.arkana_take(uid, p_card, p_finish, 1);
  insert into public.arkana_listings (seller_id, card_id, finish, price, expires_at)
  values (uid, p_card, p_finish, p_price, now() + make_interval(days => (cfg ->> 'listingDays')::int)) returning id into lid;
  insert into public.arkana_escrow (user_id, listing_id, card_id, finish, qty) values (uid, lid, p_card, p_finish, 1);
  select * into l from public.arkana_listings x where x.id = lid;
  return private.arkana_info(uid) || jsonb_build_object('listing', private.arkana_listing_json(l), 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_market_cancel(oglas) — umik oglasa (karta nazaj). napake: unknown_listing · not_available · rate_limit
-- ---------------------------------------------------------------------
create or replace function private.arkana_market_cancel(p_listing bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  l    public.arkana_listings;
begin
  perform private.arkana_mk_expire();
  select * into l from public.arkana_listings x where x.id = p_listing for update;
  if l.id is null or l.seller_id is distinct from uid then raise exception 'unknown_listing'; end if;
  if l.status <> 'open' then raise exception 'not_available'; end if;
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  update public.arkana_listings x set status = 'cancelled', closed_at = now() where x.id = p_listing;
  perform private.arkana_unescrow('listing', p_listing);
  select * into l from public.arkana_listings x where x.id = p_listing;
  return private.arkana_info(uid) || jsonb_build_object('listing', private.arkana_listing_json(l), 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_market_buy(oglas) — takojšen nakup: iskre prodajalcu minus provizija (izgine), karta kupcu
--  Hkratna nakupa: oglas je zaklenjen (for update), drugi kupec dobi not_available.
--  napake: unknown_listing · not_available · own_listing · not_enough_iskre · daily_limit · rate_limit · too_fast
-- ---------------------------------------------------------------------
create or replace function private.arkana_market_buy(p_listing bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  d    date := private.mg_today();
  cfg  jsonb := private.arkana_cfg('market');
  l    public.arkana_listings;
  w    public.arkana_wallets;
  fee  int;
  n    int;
  ref  text := 'l:' || p_listing;
begin
  perform private.arkana_mk_expire();
  select * into l from public.arkana_listings x where x.id = p_listing for update;
  if l.id is null then raise exception 'unknown_listing'; end if;
  if l.status <> 'open' or l.expires_at <= now() then raise exception 'not_available'; end if;
  if l.seller_id = uid then raise exception 'own_listing'; end if;
  perform 1 from public.arkana_wallets k where k.user_id in (uid, l.seller_id) order by k.user_id for update;   -- vrstni red zaklepanja
  perform private.arkana_touch(uid);
  perform private.arkana_throttle(uid);
  perform private.arkana_mk_limit(uid);
  select * into w from public.arkana_wallets k where k.user_id = uid;
  n := case when w.buy_day = d then w.buy_n else 0 end;
  if n >= (cfg ->> 'buysPerDay')::int then raise exception 'daily_limit'; end if;
  fee := greatest(1, (l.price * (cfg ->> 'fee')::int + 99) / 100);
  perform private.arkana_add(uid, 'iskre', -l.price, 'market-buy', ref);
  perform private.arkana_add(l.seller_id, 'iskre', l.price - fee, 'market-sale', ref);
  delete from public.arkana_escrow x where x.listing_id = p_listing;
  perform private.arkana_give(uid, l.card_id, l.finish, 1);
  update public.arkana_listings x set status = 'sold', buyer_id = uid, closed_at = now(), seen = false where x.id = p_listing;
  insert into public.arkana_market_history (listing_id, card_id, finish, price, fee, seller_id, buyer_id)
  values (p_listing, l.card_id, l.finish, l.price, fee, l.seller_id, uid);
  update public.arkana_wallets k set buy_day = d, buy_n = n + 1, stats = private.arkana_stat(k.stats, 'bought', 1) where k.user_id = uid;
  update public.arkana_wallets k set stats = private.arkana_stat(k.stats, 'sold', 1) where k.user_id = l.seller_id;
  select * into l from public.arkana_listings x where x.id = p_listing;
  return private.arkana_info(uid) || jsonb_build_object('listing', private.arkana_listing_json(l), 'fee', fee, 'collection', private.arkana_coll(uid));
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_market() — odprti oglasi (z izdelanimi prodajalci) in dnevni povzetki cen zadnjih 30 dni
--  prices: [[karta, različica, 'YYYY-MM-DD', število prodaj, vsota cen], …] (brez kupcev in prodajalcev)
-- ---------------------------------------------------------------------
create or replace function private.arkana_market()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  perform private.arkana_mk_expire();
  return jsonb_build_object(
    'listings', (select coalesce(jsonb_agg(private.arkana_listing_json(l) order by l.price, l.id), '[]'::jsonb)
                   from public.arkana_listings l where l.id in (select x.id from public.arkana_listings x where x.status = 'open' order by x.price, x.id limit 1000)),
    'sellers', (select coalesce(jsonb_agg(private.arkana_player(s.seller_id)), '[]'::jsonb)
                  from (select distinct x.seller_id from public.arkana_listings x where x.status = 'open') s),
    'prices', (select coalesce(jsonb_agg(jsonb_build_array(h.card_id, h.finish, h.dy, h.n, h.s) order by h.card_id, h.finish, h.dy), '[]'::jsonb)
                 from (select x.card_id, x.finish, to_char((x.created_at at time zone 'UTC')::date, 'YYYY-MM-DD') as dy, count(*)::int n, sum(x.price)::bigint s
                         from public.arkana_market_history x where x.created_at > now() - interval '30 days' group by 1, 2, 3) h),
    'now', now());
end $$;

-- ---------------------------------------------------------------------
--  RPC: arkana_trade_state() — moje ponudbe, oglasi in zgodovina (30/60 dni) + soigralci; pošta = neprebrano
-- ---------------------------------------------------------------------
create or replace function private.arkana_trade_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform private.arkana_mk_expire();
  return jsonb_build_object(
    'offers', (select coalesce(jsonb_agg(private.arkana_offer_json(o, uid) order by o.id desc), '[]'::jsonb)
                 from public.arkana_offers o where o.id in (select x.id from public.arkana_offers x where (x.from_id = uid or x.to_id = uid)
                          and (x.status = 'open' or x.closed_at > now() - interval '30 days') order by x.id desc limit 100)),
    'listings', (select coalesce(jsonb_agg(private.arkana_listing_json(l) order by l.id desc), '[]'::jsonb)
                   from public.arkana_listings l where l.id in (select x.id from public.arkana_listings x where x.seller_id = uid
                            and (x.status = 'open' or x.closed_at > now() - interval '30 days') order by x.id desc limit 100)),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'card', h.card_id, 'finish', h.finish, 'price', h.price, 'fee', h.fee,
                    'side', case when h.seller_id = uid then 'sold' else 'bought' end, 'other', case when h.seller_id = uid then h.buyer_id else h.seller_id end,
                    'at', h.created_at) order by h.id desc), '[]'::jsonb)
                  from (select * from public.arkana_market_history x where x.seller_id = uid or x.buyer_id = uid order by x.id desc limit 200) h),
    'trades', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'offer', t.offer_id, 'a', t.a_id, 'b', t.b_id, 'a_gave', t.a_gave, 'a_iskre', t.a_iskre,
                    'b_gave', t.b_gave, 'b_iskre', t.b_iskre, 'at', t.created_at) order by t.id desc), '[]'::jsonb)
                 from (select * from public.arkana_trades x where x.a_id = uid or x.b_id = uid order by x.id desc limit 100) t),
    'players', (select coalesce(jsonb_agg(private.arkana_player(p.u)), '[]'::jsonb) from (
                  select x.from_id u from public.arkana_offers x where x.to_id = uid union
                  select x.to_id from public.arkana_offers x where x.from_id = uid union
                  select x.buyer_id from public.arkana_market_history x where x.seller_id = uid and x.buyer_id is not null union
                  select x.seller_id from public.arkana_market_history x where x.buyer_id = uid and x.seller_id is not null) p),
    'counts', jsonb_build_object(
      'sold', (select count(*) from public.arkana_market_history x where x.seller_id = uid),
      'bought', (select count(*) from public.arkana_market_history x where x.buyer_id = uid),
      'trades', (select count(*) from public.arkana_trades x where x.a_id = uid or x.b_id = uid)),
    'now', now());
end $$;

-- RPC: arkana_mail_seen() — vsa pošta prebrana (ponudbe, izidi, prodani in potečeni oglasi)
create or replace function private.arkana_mail_seen()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  update public.arkana_offers x set seen_from = true where x.from_id = uid and not x.seen_from;
  update public.arkana_offers x set seen_to = true where x.to_id = uid and not x.seen_to;
  update public.arkana_listings x set seen = true where x.seller_id = uid and not x.seen;
  return jsonb_build_object('ok', true);
end $$;

-- RPC: arkana_traders() — igralci z zbirko Arkane (za menjavo), brez mene
create or replace function private.arkana_traders()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  return (select coalesce(jsonb_agg(private.arkana_player(w.user_id) || jsonb_build_object('cards',
            (select count(distinct c.card_id) from public.arkana_collection c where c.user_id = w.user_id)) order by w.updated_at desc), '[]'::jsonb)
            from public.arkana_wallets w where w.starter is not null and w.user_id <> uid);
end $$;

revoke all on function private.arkana_player(uuid) from public, anon, authenticated;
revoke all on function private.arkana_mk_limit(uuid) from public, anon, authenticated;
revoke all on function private.arkana_take(uuid, text, text, int) from public, anon, authenticated;
revoke all on function private.arkana_items(jsonb, int) from public, anon, authenticated;
revoke all on function private.arkana_unescrow(text, bigint) from public, anon, authenticated;
revoke all on function private.arkana_mk_expire() from public, anon, authenticated;
revoke all on function private.arkana_offer_json(public.arkana_offers, uuid) from public, anon, authenticated;
revoke all on function private.arkana_listing_json(public.arkana_listings) from public, anon, authenticated;
revoke all on function private.arkana_trade_close(bigint, boolean) from public, anon, authenticated;
revoke all on function private.arkana_trade_offer(uuid, jsonb, int, jsonb, int, text, bigint) from public, anon;
revoke all on function private.arkana_trade_accept(bigint) from public, anon;
revoke all on function private.arkana_trade_decline(bigint) from public, anon;
revoke all on function private.arkana_trade_cancel(bigint) from public, anon;
revoke all on function private.arkana_market_list(text, text, int) from public, anon;
revoke all on function private.arkana_market_cancel(bigint) from public, anon;
revoke all on function private.arkana_market_buy(bigint) from public, anon;
revoke all on function private.arkana_market() from public, anon;
revoke all on function private.arkana_trade_state() from public, anon;
revoke all on function private.arkana_mail_seen() from public, anon;
revoke all on function private.arkana_traders() from public, anon;
grant execute on function private.arkana_trade_offer(uuid, jsonb, int, jsonb, int, text, bigint) to authenticated;
grant execute on function private.arkana_trade_accept(bigint) to authenticated;
grant execute on function private.arkana_trade_decline(bigint) to authenticated;
grant execute on function private.arkana_trade_cancel(bigint) to authenticated;
grant execute on function private.arkana_market_list(text, text, int) to authenticated;
grant execute on function private.arkana_market_cancel(bigint) to authenticated;
grant execute on function private.arkana_market_buy(bigint) to authenticated;
grant execute on function private.arkana_market() to authenticated;
grant execute on function private.arkana_trade_state() to authenticated;
grant execute on function private.arkana_mail_seen() to authenticated;
grant execute on function private.arkana_traders() to authenticated;

create or replace function public.arkana_trade_offer(p_to uuid, p_give jsonb, p_give_iskre int, p_want jsonb, p_want_iskre int, p_msg text default null, p_parent bigint default null)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_trade_offer(p_to, p_give, p_give_iskre, p_want, p_want_iskre, p_msg, p_parent); $$;
create or replace function public.arkana_trade_accept(p_offer bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_trade_accept(p_offer); $$;
create or replace function public.arkana_trade_decline(p_offer bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_trade_decline(p_offer); $$;
create or replace function public.arkana_trade_cancel(p_offer bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_trade_cancel(p_offer); $$;
create or replace function public.arkana_market_list(p_card text, p_finish text, p_price int)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_market_list(p_card, p_finish, p_price); $$;
create or replace function public.arkana_market_cancel(p_listing bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_market_cancel(p_listing); $$;
create or replace function public.arkana_market_buy(p_listing bigint)
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_market_buy(p_listing); $$;
create or replace function public.arkana_market()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_market(); $$;
create or replace function public.arkana_trade_state()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_trade_state(); $$;
create or replace function public.arkana_mail_seen()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_mail_seen(); $$;
create or replace function public.arkana_traders()
returns jsonb language sql security invoker set search_path = '' as $$ select private.arkana_traders(); $$;
revoke all on function public.arkana_trade_offer(uuid, jsonb, int, jsonb, int, text, bigint) from public, anon;
revoke all on function public.arkana_trade_accept(bigint) from public, anon;
revoke all on function public.arkana_trade_decline(bigint) from public, anon;
revoke all on function public.arkana_trade_cancel(bigint) from public, anon;
revoke all on function public.arkana_market_list(text, text, int) from public, anon;
revoke all on function public.arkana_market_cancel(bigint) from public, anon;
revoke all on function public.arkana_market_buy(bigint) from public, anon;
revoke all on function public.arkana_market() from public, anon;
revoke all on function public.arkana_trade_state() from public, anon;
revoke all on function public.arkana_mail_seen() from public, anon;
revoke all on function public.arkana_traders() from public, anon;
grant execute on function public.arkana_trade_offer(uuid, jsonb, int, jsonb, int, text, bigint) to authenticated;
grant execute on function public.arkana_trade_accept(bigint) to authenticated;
grant execute on function public.arkana_trade_decline(bigint) to authenticated;
grant execute on function public.arkana_trade_cancel(bigint) to authenticated;
grant execute on function public.arkana_market_list(text, text, int) to authenticated;
grant execute on function public.arkana_market_cancel(bigint) to authenticated;
grant execute on function public.arkana_market_buy(bigint) to authenticated;
grant execute on function public.arkana_market() to authenticated;
grant execute on function public.arkana_trade_state() to authenticated;
grant execute on function public.arkana_mail_seen() to authenticated;
grant execute on function public.arkana_traders() to authenticated;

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
  ('ledeni-dih', 'kampanja', 7, 'super', '{"name":"Ledeni dih","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('coprniska-jama', 'kampanja', 8, 'super', '{"name":"Coprniška jama","type":"urok","element":"Senca","level":0}'::jsonb),
  ('kresnicka', 'mrak', 1, 'navadna', '{"name":"Kresnička","type":"bitje","element":"Ogenj","level":1}'::jsonb),
  ('skopnik', 'mrak', 2, 'navadna', '{"name":"Škopnik","type":"bitje","element":"Ogenj","level":2}'::jsonb),
  ('oglar', 'mrak', 3, 'navadna', '{"name":"Oglar ob kopi","type":"bitje","element":"Ogenj","level":3}'::jsonb),
  ('coprnica-z-metlo', 'mrak', 4, 'navadna', '{"name":"Coprnica z metlo","type":"bitje","element":"Ogenj","level":3}'::jsonb),
  ('sotni-duh', 'mrak', 5, 'redka', '{"name":"Šotni duh","type":"bitje","element":"Ogenj","level":4}'::jsonb),
  ('zmajcek-iz-sote', 'mrak', 6, 'super', '{"name":"Zmajček iz šote","type":"bitje","element":"Ogenj","level":5}'::jsonb),
  ('ognjeni-mejas', 'mrak', 7, 'ultra', '{"name":"Ognjeni mejaš","type":"bitje","element":"Ogenj","level":7}'::jsonb),
  ('mocvirska-sklednica', 'mrak', 8, 'navadna', '{"name":"Močvirska sklednica","type":"bitje","element":"Voda","level":1}'::jsonb),
  ('zaba-regarica', 'mrak', 9, 'navadna', '{"name":"Žaba regarica","type":"bitje","element":"Voda","level":2}'::jsonb),
  ('kacji-pastir', 'mrak', 10, 'navadna', '{"name":"Kačji pastir","type":"bitje","element":"Voda","level":2}'::jsonb),
  ('mostiscar', 'mrak', 11, 'navadna', '{"name":"Mostiščar","type":"bitje","element":"Voda","level":3}'::jsonb),
  ('cloveska-ribica', 'mrak', 12, 'redka', '{"name":"Človeška ribica","type":"bitje","element":"Voda","level":3}'::jsonb),
  ('povodna-deklica', 'mrak', 13, 'navadna', '{"name":"Povodna deklica iz Iške","type":"bitje","element":"Voda","level":4}'::jsonb),
  ('som-iz-ljubljanice', 'mrak', 14, 'super', '{"name":"Som iz Ljubljanice","type":"bitje","element":"Voda","level":5}'::jsonb),
  ('gospodar-jezera', 'mrak', 15, 'ultra', '{"name":"Gospodar Cerkniškega jezera","type":"bitje","element":"Voda","level":7}'::jsonb),
  ('sotni-mah', 'mrak', 16, 'navadna', '{"name":"Šotni mah","type":"bitje","element":"Zemlja","level":1}'::jsonb),
  ('polh', 'mrak', 17, 'navadna', '{"name":"Polh zaspanec","type":"bitje","element":"Zemlja","level":1}'::jsonb),
  ('rosika', 'mrak', 18, 'navadna', '{"name":"Rosika","type":"bitje","element":"Zemlja","level":2}'::jsonb),
  ('malik', 'mrak', 19, 'redka', '{"name":"Škrat Malik","type":"bitje","element":"Zemlja","level":2}'::jsonb),
  ('hrast-starosta', 'mrak', 20, 'navadna', '{"name":"Hrast starosta","type":"bitje","element":"Zemlja","level":4}'::jsonb),
  ('lesnik', 'mrak', 21, 'navadna', '{"name":"Lesnik","type":"bitje","element":"Zemlja","level":4}'::jsonb),
  ('jamski-medved', 'mrak', 22, 'super', '{"name":"Jamski medved","type":"bitje","element":"Zemlja","level":5}'::jsonb),
  ('ajd', 'mrak', 23, 'ultra', '{"name":"Ajd, zadnji velikan","type":"bitje","element":"Zemlja","level":7}'::jsonb),
  ('kosec', 'mrak', 24, 'navadna', '{"name":"Kosec","type":"bitje","element":"Zrak","level":1}'::jsonb),
  ('mali-podkovnjak', 'mrak', 25, 'navadna', '{"name":"Mali podkovnjak","type":"bitje","element":"Zrak","level":2}'::jsonb),
  ('roj-komarjev', 'mrak', 26, 'navadna', '{"name":"Roj komarjev","type":"bitje","element":"Zrak","level":2}'::jsonb),
  ('crna-storklja', 'mrak', 27, 'navadna', '{"name":"Črna štorklja","type":"bitje","element":"Zrak","level":3}'::jsonb),
  ('coprnica-tocarica', 'mrak', 28, 'redka', '{"name":"Coprnica točarica","type":"bitje","element":"Zrak","level":4}'::jsonb),
  ('velika-uharica', 'mrak', 29, 'super', '{"name":"Velika uharica","type":"bitje","element":"Zrak","level":5}'::jsonb),
  ('vodja-divje-jage', 'mrak', 30, 'ultra', '{"name":"Vodja divje jage","type":"bitje","element":"Zrak","level":7}'::jsonb),
  ('beli-lokvanj', 'mrak', 31, 'navadna', '{"name":"Beli lokvanj","type":"bitje","element":"Svetloba","level":1}'::jsonb),
  ('kranjska-cebela', 'mrak', 32, 'navadna', '{"name":"Kranjska čebela","type":"bitje","element":"Svetloba","level":2}'::jsonb),
  ('zalik-zena', 'mrak', 33, 'navadna', '{"name":"Žalik žena","type":"bitje","element":"Svetloba","level":3}'::jsonb),
  ('desetnica', 'mrak', 34, 'redka', '{"name":"Desetnica","type":"bitje","element":"Svetloba","level":4}'::jsonb),
  ('pehtra-baba', 'mrak', 35, 'super', '{"name":"Pehtra baba","type":"bitje","element":"Svetloba","level":5}'::jsonb),
  ('bela-kaca', 'mrak', 36, 'super', '{"name":"Bela kača s krono","type":"bitje","element":"Svetloba","level":6}'::jsonb),
  ('krsnik', 'mrak', 37, 'ultra', '{"name":"Krsnik","type":"bitje","element":"Svetloba","level":7}'::jsonb),
  ('blodna-vesca', 'mrak', 38, 'navadna', '{"name":"Blodna vešča","type":"bitje","element":"Senca","level":1}'::jsonb),
  ('krastaca-s-krima', 'mrak', 39, 'navadna', '{"name":"Krastača s Krima","type":"bitje","element":"Senca","level":2}'::jsonb),
  ('coprniska-vajenka', 'mrak', 40, 'navadna', '{"name":"Coprniška vajenka","type":"bitje","element":"Senca","level":2}'::jsonb),
  ('zeliscarka', 'mrak', 41, 'navadna', '{"name":"Zeliščarka z roba Barja","type":"bitje","element":"Senca","level":3}'::jsonb),
  ('mocvirnik', 'mrak', 42, 'navadna', '{"name":"Močvirnik","type":"bitje","element":"Senca","level":4}'::jsonb),
  ('torklja', 'mrak', 43, 'redka', '{"name":"Torklja","type":"bitje","element":"Senca","level":4}'::jsonb),
  ('coprniski-kozel', 'mrak', 44, 'super', '{"name":"Coprniški kozel","type":"bitje","element":"Senca","level":5}'::jsonb),
  ('vrhovna-coprnica', 'mrak', 45, 'ultra', '{"name":"Vrhovna coprnica s Slivnice","type":"bitje","element":"Senca","level":6}'::jsonb),
  ('mrak', 'mrak', 46, 'ultra', '{"name":"Mrak, duh Barja","type":"bitje","element":"Senca","level":8}'::jsonb),
  ('goreca-metla', 'mrak', 47, 'navadna', '{"name":"Goreča metla","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('tleca-sota', 'mrak', 48, 'redka', '{"name":"Tleča šota","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('coprniski-kotel', 'mrak', 49, 'super', '{"name":"Coprniški kotel","type":"urok","element":"Ogenj","level":0}'::jsonb),
  ('presihanje', 'mrak', 50, 'redka', '{"name":"Presihanje jezera","type":"urok","element":"Voda","level":0}'::jsonb),
  ('deblak', 'mrak', 51, 'navadna', '{"name":"Deblak","type":"urok","element":"Voda","level":0}'::jsonb),
  ('barjanska-rosa', 'mrak', 52, 'navadna', '{"name":"Barjanska rosa","type":"urok","element":"Voda","level":0}'::jsonb),
  ('barjansko-kolo', 'mrak', 53, 'redka', '{"name":"Barjansko kolo","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('objem-korenin', 'mrak', 54, 'navadna', '{"name":"Objem korenin","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('cvetenje-barja', 'mrak', 55, 'redka', '{"name":"Cvetenje Barja","type":"urok","element":"Zemlja","level":0}'::jsonb),
  ('let-na-slivnico', 'mrak', 56, 'redka', '{"name":"Let na Slivnico","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('toca', 'mrak', 57, 'super', '{"name":"Toča","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('juzni-veter', 'mrak', 58, 'navadna', '{"name":"Južni veter","type":"urok","element":"Zrak","level":0}'::jsonb),
  ('piscal-iz-jame', 'mrak', 59, 'super', '{"name":"Piščal iz Divjih bab","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('jutro-na-barju', 'mrak', 60, 'navadna', '{"name":"Jutro na Barju","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('mocvirska-logarica', 'mrak', 61, 'navadna', '{"name":"Močvirska logarica","type":"urok","element":"Svetloba","level":0}'::jsonb),
  ('blodne-luci', 'mrak', 62, 'navadna', '{"name":"Blodne luči","type":"urok","element":"Senca","level":0}'::jsonb),
  ('coprniski-ples', 'mrak', 63, 'redka', '{"name":"Coprniški ples","type":"urok","element":"Senca","level":0}'::jsonb),
  ('zli-pogled', 'mrak', 64, 'redka', '{"name":"Zli pogled","type":"urok","element":"Senca","level":0}'::jsonb),
  ('kupcija-na-razpotju', 'mrak', 65, 'redka', '{"name":"Kupčija na razpotju","type":"urok","element":null,"level":0}'::jsonb),
  ('zbor-na-kolih', 'mrak', 66, 'navadna', '{"name":"Zbor na kolih","type":"urok","element":null,"level":0}'::jsonb),
  ('sotni-pozar', 'mrak', 67, 'navadna', '{"name":"Šotni požar","type":"zanka","element":"Ogenj","level":0}'::jsonb),
  ('ognjeni-krog', 'mrak', 68, 'redka', '{"name":"Ognjeni krog","type":"zanka","element":"Ogenj","level":0}'::jsonb),
  ('zivo-blato', 'mrak', 69, 'redka', '{"name":"Živo blato","type":"zanka","element":"Voda","level":0}'::jsonb),
  ('skrita-struga', 'mrak', 70, 'navadna', '{"name":"Skrita struga","type":"zanka","element":"Voda","level":0}'::jsonb),
  ('past-v-trsju', 'mrak', 71, 'navadna', '{"name":"Past v trsju","type":"zanka","element":"Zemlja","level":0}'::jsonb),
  ('gozd-se-zapre', 'mrak', 72, 'redka', '{"name":"Gozd se zapre","type":"zanka","element":"Zemlja","level":0}'::jsonb),
  ('jata-vran', 'mrak', 73, 'navadna', '{"name":"Jata vran","type":"zanka","element":"Zrak","level":0}'::jsonb),
  ('vihar-divje-jage', 'mrak', 74, 'super', '{"name":"Vihar divje jage","type":"zanka","element":"Zrak","level":0}'::jsonb),
  ('jutranji-zvon', 'mrak', 75, 'redka', '{"name":"Jutranji zvon","type":"zanka","element":"Svetloba","level":0}'::jsonb),
  ('sentjanzevke', 'mrak', 76, 'navadna', '{"name":"Šentjanževke na vratih","type":"zanka","element":"Svetloba","level":0}'::jsonb),
  ('coprniski-krog', 'mrak', 77, 'redka', '{"name":"Coprniški krog","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('mocvirje-vzame', 'mrak', 78, 'super', '{"name":"Močvirje vzame","type":"zanka","element":"Senca","level":0}'::jsonb),
  ('lazni-mejnik', 'mrak', 79, 'redka', '{"name":"Lažni mejnik","type":"zanka","element":null,"level":0}'::jsonb),
  ('trhla-brv', 'mrak', 80, 'super', '{"name":"Trhla brv","type":"zanka","element":null,"level":0}'::jsonb)
on conflict (id) do update set set = excluded.set, num = excluded.num, rarity = excluded.rarity, data = excluded.data;
insert into public.arkana_config (id, config) values
  ('zora', '{"id":"zora","name":"Zora arkan","price":100,"v":1,"slots":[{"n":7,"w":{"navadna":10000}},{"n":1,"w":{"redka":7500,"super":2000,"ultra":500}},{"n":1,"w":{"redka":5000,"super":3200,"ultra":1800},"gold":true}],"pity":10,"finish":{"duh":{"w":44,"rarities":["super","ultra"]},"ultimativna":{"w":28,"rarities":["navadna","redka","super","ultra"]}},"pools":{"navadna":["iskrica","ognjeni-lisjak","plamenski-skrat","kurentov-plesalec","ognjeni-petelin","rakec-iz-potoka","vodna-vila","vidra-s-krke","vodomec","jazbec-varuh","rudarski-skrat","skrat-z-lucko","kamniti-moz","medved-s-sneznika","lastovka","sraka-tatica","duh-burje","veternica","orel-s-triglava","soncni-sokol","svetlobna-vila","danica","beli-konj","vitez-svetle-sulice","nocna-vesca","nocni-skrat","crni-macek","volkodlak","ognjeni-dih","jutranja-megla","skratov-zaklad","kamnita-koza","vrtinec-misli","krila-vetra","studenec-zivljenja","svetli-scit","temni-obred","carobni-napoj","iskre-v-slami","kamniti-zid","vetrna-past","blescava","pajkova-mreza","vstajenje-iz-megle","verige","prazen-sod"],"redka":["kresna-vila","bistriski-povodnjak","duh-jezera","perkmandeljc","vila-z-nanosa","bela-zena","grobni-duh","kurentov-ples","plima","burja","triglavska-roza","klic-iz-pozabe","prekletstvo","zlatorogov-rog","potres","ognjeni-zid","vrtinec","poplava","medvedja-jama","protiveter","scit-svetlobe","senca-zanka","zrcalo-resnice"],"super":["lintvern","kacja-kraljica","ledeni-velikan","peter-klepec","gorski-velikan","vedomec","zlati-ptic","rojenice","zarja","mora","pesoglavec","hudi-duh-ursljegore","kresna-noc","zemeljski-plaz"],"ultra":["kresnik","zmaj-smarne-gore","povodni-moz","speci-kralj","vetrni-zmaj","zlatorog","trot"]}}'::jsonb),
  ('mrak', '{"id":"mrak","name":"Mrak nad Barjem","price":100,"v":1,"slots":[{"n":7,"w":{"navadna":10000}},{"n":1,"w":{"redka":7500,"super":2000,"ultra":500}},{"n":1,"w":{"redka":5000,"super":3200,"ultra":1800},"gold":true}],"pity":10,"finish":{"duh":{"w":44,"rarities":["super","ultra"]},"ultimativna":{"w":28,"rarities":["navadna","redka","super","ultra"]}},"pools":{"navadna":["kresnicka","skopnik","oglar","coprnica-z-metlo","mocvirska-sklednica","zaba-regarica","kacji-pastir","mostiscar","povodna-deklica","sotni-mah","polh","rosika","hrast-starosta","lesnik","kosec","mali-podkovnjak","roj-komarjev","crna-storklja","beli-lokvanj","kranjska-cebela","zalik-zena","blodna-vesca","krastaca-s-krima","coprniska-vajenka","zeliscarka","mocvirnik","goreca-metla","deblak","barjanska-rosa","objem-korenin","juzni-veter","jutro-na-barju","mocvirska-logarica","blodne-luci","zbor-na-kolih","sotni-pozar","skrita-struga","past-v-trsju","jata-vran","sentjanzevke"],"redka":["sotni-duh","cloveska-ribica","malik","coprnica-tocarica","desetnica","torklja","tleca-sota","presihanje","barjansko-kolo","cvetenje-barja","let-na-slivnico","coprniski-ples","zli-pogled","kupcija-na-razpotju","ognjeni-krog","zivo-blato","gozd-se-zapre","jutranji-zvon","coprniski-krog","lazni-mejnik"],"super":["zmajcek-iz-sote","som-iz-ljubljanice","jamski-medved","velika-uharica","pehtra-baba","bela-kaca","coprniski-kozel","coprniski-kotel","toca","piscal-iz-jame","vihar-divje-jage","mocvirje-vzame","trhla-brv"],"ultra":["ognjeni-mejas","gospodar-jezera","ajd","vodja-divje-jage","krsnik","vrhovna-coprnica","mrak"]}}'::jsonb),
  ('economy', '{"start":300,"daily":50,"training":{"vajenec":10,"vesc":15,"mojster":25},"trainingPerDay":5,"trainingGapSec":45,"starterPacks":3,"duel":30,"duelPerDay":5,"duelPerOpp":2,"dust":{"value":{"navadna":5,"redka":20,"super":80,"ultra":300},"finishMult":{"osnovna":1,"ultimativna":4,"duh":20},"craft":{"navadna":50,"redka":200},"keep":3,"craftMax":3}}'::jsonb),
  ('starters', '{"kresni-ogenj":{"iskrica":3,"ognjeni-lisjak":3,"plamenski-skrat":2,"kurentov-plesalec":3,"kresna-vila":2,"ognjeni-petelin":3,"kresnik":1,"lintvern":1,"zmaj-smarne-gore":1,"ognjeni-dih":2,"kurentov-ples":2,"kresna-noc":1,"zlatorogov-rog":1,"ognjeni-zid":2,"iskre-v-slami":2,"zrcalo-resnice":1},"globine-ljubljanice":{"rakec-iz-potoka":2,"vodna-vila":1,"vidra-s-krke":3,"vodomec":3,"bistriski-povodnjak":2,"duh-jezera":2,"kacja-kraljica":2,"povodni-moz":1,"ledeni-velikan":1,"plima":3,"jutranja-megla":1,"zlatorogov-rog":1,"carobni-napoj":1,"vrtinec":2,"poplava":2,"kamniti-zid":1,"zrcalo-resnice":1,"verige":1},"pohorski-skrati":{"jazbec-varuh":2,"rudarski-skrat":3,"skrat-z-lucko":3,"perkmandeljc":3,"kamniti-moz":2,"medved-s-sneznika":3,"peter-klepec":1,"gorski-velikan":1,"speci-kralj":1,"zemeljski-plaz":2,"zlatorogov-rog":2,"kamnita-koza":1,"medvedja-jama":2,"kamniti-zid":2,"verige":2},"vetrovi-nanosa":{"lastovka":3,"sraka-tatica":2,"vila-z-nanosa":3,"duh-burje":3,"veternica":2,"orel-s-triglava":3,"vedomec":1,"zlati-ptic":1,"vetrni-zmaj":1,"burja":2,"vrtinec-misli":2,"krila-vetra":2,"protiveter":2,"vetrna-past":2,"prazen-sod":1},"straza-svita":{"soncni-sokol":2,"svetlobna-vila":3,"danica":2,"beli-konj":3,"bela-zena":2,"vitez-svetle-sulice":3,"rojenice":1,"zarja":1,"zlatorog":1,"studenec-zivljenja":1,"triglavska-roza":2,"svetli-scit":1,"zlatorogov-rog":1,"blescava":2,"scit-svetlobe":2,"zrcalo-resnice":2,"verige":1},"nocna-mora":{"nocna-vesca":3,"nocni-skrat":3,"crni-macek":3,"grobni-duh":2,"mora":2,"volkodlak":3,"pesoglavec":1,"hudi-duh-ursljegore":1,"trot":1,"klic-iz-pozabe":2,"temni-obred":2,"prekletstvo":2,"senca-zanka":2,"pajkova-mreza":1,"vstajenje-iz-megle":2}}'::jsonb),
  ('presets', '{"kresni-ogenj":{"iskrica":3,"ognjeni-lisjak":3,"plamenski-skrat":2,"kurentov-plesalec":3,"kresna-vila":2,"ognjeni-petelin":3,"kresnik":1,"lintvern":1,"zmaj-smarne-gore":1,"ognjeni-dih":2,"kurentov-ples":2,"kresna-noc":1,"zlatorogov-rog":1,"ognjeni-zid":2,"iskre-v-slami":2,"zrcalo-resnice":1},"globine-ljubljanice":{"rakec-iz-potoka":2,"vodna-vila":1,"vidra-s-krke":3,"vodomec":3,"bistriski-povodnjak":2,"duh-jezera":2,"kacja-kraljica":2,"povodni-moz":1,"ledeni-velikan":1,"plima":3,"jutranja-megla":1,"zlatorogov-rog":1,"carobni-napoj":1,"vrtinec":2,"poplava":2,"kamniti-zid":1,"zrcalo-resnice":1,"verige":1},"pohorski-skrati":{"jazbec-varuh":2,"rudarski-skrat":3,"skrat-z-lucko":3,"perkmandeljc":3,"kamniti-moz":2,"medved-s-sneznika":3,"peter-klepec":1,"gorski-velikan":1,"speci-kralj":1,"zemeljski-plaz":2,"zlatorogov-rog":2,"kamnita-koza":1,"medvedja-jama":2,"kamniti-zid":2,"verige":2},"vetrovi-nanosa":{"lastovka":3,"sraka-tatica":2,"vila-z-nanosa":3,"duh-burje":3,"veternica":2,"orel-s-triglava":3,"vedomec":1,"zlati-ptic":1,"vetrni-zmaj":1,"burja":2,"vrtinec-misli":2,"krila-vetra":2,"protiveter":2,"vetrna-past":2,"prazen-sod":1},"straza-svita":{"soncni-sokol":2,"svetlobna-vila":3,"danica":2,"beli-konj":3,"bela-zena":2,"vitez-svetle-sulice":3,"rojenice":1,"zarja":1,"zlatorog":1,"studenec-zivljenja":1,"triglavska-roza":2,"svetli-scit":1,"zlatorogov-rog":1,"blescava":2,"scit-svetlobe":2,"zrcalo-resnice":2,"verige":1},"nocna-mora":{"nocna-vesca":3,"nocni-skrat":3,"crni-macek":3,"grobni-duh":2,"mora":2,"volkodlak":3,"pesoglavec":1,"hudi-duh-ursljegore":1,"trot":1,"klic-iz-pozabe":2,"temni-obred":2,"prekletstvo":2,"senca-zanka":2,"pajkova-mreza":1,"vstajenje-iz-megle":2},"coprniski-zbor":{"coprniska-vajenka":3,"coprnica-z-metlo":3,"zeliscarka":3,"torklja":2,"coprnica-tocarica":2,"crni-macek":2,"volkodlak":1,"krastaca-s-krima":1,"blodna-vesca":1,"coprniski-kozel":1,"vrhovna-coprnica":1,"let-na-slivnico":2,"blodne-luci":1,"klic-iz-pozabe":1,"prekletstvo":1,"coprniski-krog":1,"senca-zanka":2,"vstajenje-iz-megle":2},"zivo-barje":{"sotni-mah":2,"rosika":3,"hrast-starosta":3,"lesnik":3,"polh":2,"medved-s-sneznika":2,"perkmandeljc":1,"rudarski-skrat":2,"jazbec-varuh":1,"jamski-medved":1,"ajd":1,"cvetenje-barja":1,"zemeljski-plaz":1,"objem-korenin":1,"mocvirska-logarica":1,"gozd-se-zapre":2,"kamniti-zid":1,"verige":1,"medvedja-jama":1}}'::jsonb),
  ('campaign', '{"v":1,"replayPerDay":10,"replayGapSec":45,"merchantPrice":{"redka":150,"super":450},"regions":["pohorje","barje","kras","triglav","morin","slivnica"],"duels":["pohorje-1","pohorje-2","pohorje-3","pohorje-4","pohorje-sef","barje-1","barje-2","barje-3","barje-4","barje-sef","barje-izziv","kras-1","kras-2","kras-3","kras-4","kras-sef","kras-izziv","triglav-1","triglav-2","triglav-3","triglav-4","triglav-sef","triglav-izziv","morin-1","morin-2","morin-3","morin-4","morin-sef","slivnica-1","slivnica-2","slivnica-3","slivnica-sef"],"nodes":{"pohorje-1":{"kind":"duel","region":"pohorje","req":{"nodes":[]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":[]},"starReward":4,"replay":3},"pohorje-2":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-1"]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":[]},"starReward":4,"replay":3},"pohorje-3":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-2"]},"boss":false,"reward":{"iskre":20,"packs":0,"cards":["gorski-velikan"]},"starReward":4,"replay":3},"pohorje-4":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-3"]},"boss":false,"reward":{"iskre":20,"packs":1,"cards":[]},"starReward":4,"replay":3},"pohorje-sef":{"kind":"duel","region":"pohorje","req":{"nodes":["pohorje-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["pohorska-krona"]},"starReward":4,"replay":5},"pohorje-trgovec":{"kind":"merchant","region":"pohorje","req":{"nodes":["pohorje-1"]},"pool":["perkmandeljc","peter-klepec","gorski-velikan","zemeljski-plaz","zlatorogov-rog","potres","medvedja-jama","zrcalo-resnice"]},"pohorje-skrinja":{"kind":"chest","region":"pohorje","req":{"nodes":[],"stars":{"region":"pohorje","n":8}},"reward":{"iskre":30,"packs":1,"prah":0}},"barje-1":{"kind":"duel","region":"barje","req":{"nodes":["pohorje-sef"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-2":{"kind":"duel","region":"barje","req":{"nodes":["barje-1"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":["klic-iz-pozabe"]},"starReward":5,"replay":4},"barje-3":{"kind":"duel","region":"barje","req":{"nodes":["barje-2"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-4":{"kind":"duel","region":"barje","req":{"nodes":["barje-3"]},"boss":false,"reward":{"iskre":25,"packs":0,"cards":[]},"starReward":5,"replay":4},"barje-sef":{"kind":"duel","region":"barje","req":{"nodes":["barje-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["barjanski-zmaj","kolisce"]},"starReward":5,"replay":6},"barje-izziv":{"kind":"izziv","region":"barje","req":{"nodes":["barje-2"],"stars":{"region":"barje","n":4}},"boss":false,"reward":{"iskre":40,"packs":1,"cards":[]},"starReward":5,"replay":4},"barje-skrinja":{"kind":"chest","region":"barje","req":{"nodes":[],"stars":{"region":"barje","n":8}},"reward":{"iskre":30,"packs":0,"prah":300}},"kras-1":{"kind":"duel","region":"kras","req":{"nodes":["barje-sef"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-2":{"kind":"duel","region":"kras","req":{"nodes":["kras-1"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":["zlati-ptic"]},"starReward":6,"replay":5},"kras-3":{"kind":"duel","region":"kras","req":{"nodes":["kras-2"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-4":{"kind":"duel","region":"kras","req":{"nodes":["kras-3"]},"boss":false,"reward":{"iskre":30,"packs":0,"cards":[]},"starReward":6,"replay":5},"kras-sef":{"kind":"duel","region":"kras","req":{"nodes":["kras-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["predjamski-grad"]},"starReward":6,"replay":7},"kras-trgovec":{"kind":"merchant","region":"kras","req":{"nodes":["kras-1"]},"pool":["vila-z-nanosa","vedomec","zlati-ptic","burja","zlatorogov-rog","potres","protiveter","zrcalo-resnice"]},"kras-izziv":{"kind":"izziv","region":"kras","req":{"nodes":["kras-2"],"stars":{"region":"kras","n":4}},"boss":false,"reward":{"iskre":50,"packs":1,"cards":[]},"starReward":6,"replay":5},"kras-skrinja":{"kind":"chest","region":"kras","req":{"nodes":[],"stars":{"region":"kras","n":8}},"reward":{"iskre":30,"packs":1,"prah":0}},"triglav-1":{"kind":"duel","region":"triglav","req":{"nodes":["kras-sef"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-2":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-1"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":["zarja"]},"starReward":7,"replay":6},"triglav-3":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-2"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-4":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-3"]},"boss":false,"reward":{"iskre":35,"packs":0,"cards":[]},"starReward":7,"replay":6},"triglav-sef":{"kind":"duel","region":"triglav","req":{"nodes":["triglav-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["zeleni-lovec"]},"starReward":7,"replay":8},"triglav-izziv":{"kind":"izziv","region":"triglav","req":{"nodes":["triglav-2"],"stars":{"region":"triglav","n":4}},"boss":false,"reward":{"iskre":60,"packs":1,"cards":[]},"starReward":7,"replay":6},"triglav-skrinja":{"kind":"chest","region":"triglav","req":{"nodes":[],"stars":{"region":"triglav","n":9}},"reward":{"iskre":40,"packs":1,"prah":0}},"morin-1":{"kind":"duel","region":"morin","req":{"nodes":["triglav-sef"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-2":{"kind":"duel","region":"morin","req":{"nodes":["morin-1"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-3":{"kind":"duel","region":"morin","req":{"nodes":["morin-2"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":["pesoglavec"]},"starReward":8,"replay":7},"morin-4":{"kind":"duel","region":"morin","req":{"nodes":["morin-3"]},"boss":false,"reward":{"iskre":40,"packs":0,"cards":[]},"starReward":8,"replay":7},"morin-sef":{"kind":"duel","region":"morin","req":{"nodes":["morin-4"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["morana","ledeni-dih"]},"starReward":8,"replay":9},"morin-skrinja":{"kind":"chest","region":"morin","req":{"nodes":[],"stars":{"region":"morin","n":9}},"reward":{"iskre":0,"packs":1,"prah":400}},"slivnica-1":{"kind":"duel","region":"slivnica","req":{"nodes":["morin-sef"]},"boss":false,"reward":{"iskre":45,"packs":0,"cards":[],"set":"mrak"},"starReward":9,"replay":8},"slivnica-2":{"kind":"duel","region":"slivnica","req":{"nodes":["slivnica-1"]},"boss":false,"reward":{"iskre":45,"packs":0,"cards":["hrast-starosta"],"set":"mrak"},"starReward":9,"replay":8},"slivnica-3":{"kind":"duel","region":"slivnica","req":{"nodes":["slivnica-2"]},"boss":false,"reward":{"iskre":45,"packs":0,"cards":[],"set":"mrak"},"starReward":9,"replay":8},"slivnica-sef":{"kind":"duel","region":"slivnica","req":{"nodes":["slivnica-3"]},"boss":true,"reward":{"iskre":80,"packs":2,"cards":["coprniska-jama"],"set":"mrak"},"starReward":9,"replay":10},"slivnica-trgovec":{"kind":"merchant","region":"slivnica","req":{"nodes":["slivnica-1"]},"pool":["torklja","coprniski-kozel","coprniski-ples","zli-pogled","kupcija-na-razpotju","coprniski-krog","mocvirje-vzame","lazni-mejnik","trhla-brv"]},"slivnica-skrinja":{"kind":"chest","region":"slivnica","req":{"nodes":[],"stars":{"region":"slivnica","n":8}},"reward":{"iskre":40,"packs":2,"prah":0,"set":"mrak"}}}}'::jsonb),
  ('sealed', '{"entry":300,"packs":6,"rewards":[0,100,300,600],"perWeek":2,"maxMatches":3,"maxLosses":2,"resultGapSec":30,"buildSec":600,"welcomeTickets":1,"deckMin":20,"deckMax":40,"osnova":["ognjeni-lisjak","ognjeni-petelin","rakec-iz-potoka","vodna-vila","rudarski-skrat","medved-s-sneznika","lastovka","duh-burje","soncni-sokol","vitez-svetle-sulice","nocna-vesca","volkodlak"]}'::jsonb),
  ('draft', '{"packs":3,"size":10,"slots":[{"n":8,"w":{"navadna":10000}},{"n":1,"w":{"redka":7500,"super":2000,"ultra":500}},{"n":1,"w":{"redka":5000,"super":3200,"ultra":1800},"gold":true}],"time":[0,0,20,20,20,30,30,30,40,40,40],"levels":{"vajenec":{"el":6,"off":40,"from":12,"big":0,"spell":0,"noise":220},"vesc":{"el":18,"off":150,"from":8,"big":60,"spell":60,"noise":60},"mojster":{"el":26,"off":260,"from":6,"big":110,"spell":90,"noise":0}},"maxBig":5,"maxSpell":9,"auto":"vesc","cards":{"iskrica":[327,0,0,0],"ognjeni-lisjak":[430,0,0,0],"plamenski-skrat":[405,0,0,0],"kurentov-plesalec":[488,0,0,0],"kresna-vila":[476,0,0,0],"ognjeni-petelin":[400,0,0,0],"kresnik":[930,0,1,0],"lintvern":[693,0,1,0],"zmaj-smarne-gore":[840,0,1,0],"rakec-iz-potoka":[380,1,0,0],"vodna-vila":[500,1,0,0],"vidra-s-krke":[500,1,0,0],"vodomec":[508,1,0,0],"bistriski-povodnjak":[603,1,0,0],"duh-jezera":[580,1,0,0],"kacja-kraljica":[854,1,1,0],"povodni-moz":[983,1,1,0],"ledeni-velikan":[699,1,1,0],"jazbec-varuh":[407,2,0,0],"rudarski-skrat":[450,2,0,0],"skrat-z-lucko":[465,2,0,0],"perkmandeljc":[560,2,0,0],"kamniti-moz":[387,2,0,0],"medved-s-sneznika":[420,2,0,0],"peter-klepec":[842,2,1,0],"gorski-velikan":[883,2,1,0],"speci-kralj":[850,2,1,0],"lastovka":[280,3,0,0],"sraka-tatica":[395,3,0,0],"vila-z-nanosa":[480,3,0,0],"duh-burje":[450,3,0,0],"veternica":[480,3,0,0],"orel-s-triglava":[453,3,0,0],"vedomec":[790,3,1,0],"zlati-ptic":[753,3,1,0],"vetrni-zmaj":[834,3,1,0],"soncni-sokol":[353,4,0,0],"svetlobna-vila":[420,4,0,0],"danica":[472,4,0,0],"beli-konj":[476,4,0,0],"bela-zena":[557,4,0,0],"vitez-svetle-sulice":[420,4,0,0],"rojenice":[810,4,1,0],"zarja":[793,4,1,0],"zlatorog":[854,4,1,0],"nocna-vesca":[267,5,0,0],"nocni-skrat":[530,5,0,0],"crni-macek":[468,5,0,0],"grobni-duh":[516,5,0,0],"mora":[623,5,0,0],"volkodlak":[447,5,0,0],"pesoglavec":[786,5,1,0],"hudi-duh-ursljegore":[737,5,1,0],"trot":[855,5,1,0],"kresna-noc":[390,0,0,1],"ognjeni-dih":[300,0,0,1],"kurentov-ples":[340,0,0,1],"plima":[340,1,0,1],"jutranja-megla":[300,1,0,1],"zemeljski-plaz":[390,2,0,1],"skratov-zaklad":[300,2,0,1],"kamnita-koza":[300,2,0,1],"burja":[340,3,0,1],"vrtinec-misli":[300,3,0,1],"krila-vetra":[300,3,0,1],"studenec-zivljenja":[300,4,0,1],"triglavska-roza":[340,4,0,1],"svetli-scit":[300,4,0,1],"klic-iz-pozabe":[340,5,0,1],"temni-obred":[300,5,0,1],"prekletstvo":[340,5,0,1],"zlatorogov-rog":[340,-1,0,1],"carobni-napoj":[300,-1,0,1],"potres":[340,-1,0,1],"ognjeni-zid":[370,0,0,1],"iskre-v-slami":[330,0,0,1],"vrtinec":[370,1,0,1],"poplava":[370,1,0,1],"medvedja-jama":[370,2,0,1],"kamniti-zid":[330,2,0,1],"protiveter":[370,3,0,1],"vetrna-past":[330,3,0,1],"blescava":[330,4,0,1],"scit-svetlobe":[370,4,0,1],"senca-zanka":[370,5,0,1],"pajkova-mreza":[330,5,0,1],"vstajenje-iz-megle":[330,5,0,1],"zrcalo-resnice":[370,-1,0,1],"verige":[330,-1,0,1],"prazen-sod":[330,-1,0,1]}}'::jsonb),
  ('market', '{"fee":5,"price":{"navadna":[5,200],"redka":[10,600],"super":[30,2000],"ultra":[100,8000]},"finishMult":{"osnovna":1,"ultimativna":3,"duh":5},"listingDays":7,"listingsMax":20,"offerDays":3,"offerMaxCards":10,"offerMaxIskre":2000,"offersOpenMax":20,"actionsPerMin":30,"buysPerDay":50,"sets":["zora","mrak"],"messages":{"pozdrav":"Živjo! Kaj praviš na tole?","posteno":"Mislim, da je pošteno.","album":"Ta karta mi manjka v albumu.","deck":"Potrebujem jo za svoj deck.","zadnja":"To je moja zadnja ponudba.","hvala":"Hvala!"}}'::jsonb),
  ('deckrules', '{"min":30,"max":40,"copies":3,"unique":["kresnik","zmaj-smarne-gore","povodni-moz","speci-kralj","vetrni-zmaj","zlatorog","trot","pohorska-krona","barjanski-zmaj","predjamski-grad","zeleni-lovec","morana","coprniska-jama","ognjeni-mejas","gospodar-jezera","ajd","vodja-divje-jage","krsnik","vrhovna-coprnica","mrak","piscal-iz-jame"]}'::jsonb)
on conflict (id) do update set config = excluded.config;
-- ARKANA_DATA:END
