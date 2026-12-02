-- =====================================================================
--  KAZINO — žetoni, avtomati, izid na strežniku (prompt 46), bonus, skupni jackpot, lestvica (prompt 47)
--
--  Idempotentno. Zahteva supabase/schema.sql (private.mg_today, private.mg_imul, profiles).
--  Klient ničesar ne piše in izida ne računa: samo RPC kazino_state(), kazino_spin(avtomat, vložek),
--  kazino_bonus_reveal(avtomat, kamen), kazino_jackpot() in kazino_leaderboard().
--  Menjava kovanci -> žetoni: kazino_exchange(). Nakup kozmetike za žetone: buy_item (schema.sql) prek private.kazino_spend.
--  Žetoni -> kovanci NE OBSTAJA in ne sme obstajati (niti posredno).
--  Motor: private.kazino_eval = games/kazino/engine/core.js (enakost: tests/kazino-golden.json).
--  Zneski motorja so v desetinah vložka (units).
-- =====================================================================

-- ---------------------------------------------------------------------
--  Tabele
-- ---------------------------------------------------------------------
create table if not exists public.kazino_wallets (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  chips       bigint not null default 0 check (chips >= 0),
  refill_day  date,
  stats       jsonb not null default '{}'::jsonb,   -- ključi: private.kazino_stats
  sec_at      timestamptz,                          -- omejitev hitrosti: začetek okna 1 s
  sec_n       int not null default 0,
  day_at      date,                                 -- dnevna meja vrtljajev
  day_n       int not null default 0,
  updated_at  timestamptz not null default now()
);

-- menjava kovanci -> žetoni: števec za dan ex_day
alter table public.kazino_wallets add column if not exists ex_day date;
alter table public.kazino_wallets add column if not exists ex_n int not null default 0;

create table if not exists public.kazino_machines (
  id      text primary key check (id ~ '^[a-z0-9-]{1,32}$'),
  config  jsonb not null,
  active  boolean not null default true
);

create table if not exists public.kazino_machine_state (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  machine     text not null references public.kazino_machines(id) on delete cascade,
  state       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (user_id, machine)
);
create index if not exists kazino_machine_state_machine on public.kazino_machine_state (machine);

create table if not exists public.kazino_log (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  machine     text not null,
  seed        bigint not null,
  v           int not null,
  mode        text not null,
  bet         int not null,
  win         bigint not null,
  chips       bigint not null,
  created_at  timestamptz not null default now()
);
create index if not exists kazino_log_user_time on public.kazino_log (user_id, created_at);

-- Dnevnik žetonov zunaj avtomatov (menjave +, nakupi -). Za razliko od kazino_log se ne briše.
create table if not exists public.kazino_ledger (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  day         date not null,
  amount      bigint not null check (amount <> 0),
  reason      text not null check (reason in ('exchange', 'buy')),
  ref         text check (ref is null or char_length(ref) <= 80),
  chips       bigint not null,
  created_at  timestamptz not null default now()
);
create index if not exists kazino_ledger_user_day on public.kazino_ledger (user_id, day);

-- Skupni bazen: ena vrstica, v stotinkah žetona (1 % vložka 10 je 0,1 žetona). Zaklepanje: najprej denarnica, nato bazen.
create table if not exists public.kazino_jackpot (
  id          int primary key default 1 check (id = 1),
  pool_c      bigint not null check (pool_c >= 0),
  updated_at  timestamptz not null default now()
);
insert into public.kazino_jackpot (id, pool_c) values (1, 1000000) on conflict (id) do nothing;

create table if not exists public.kazino_jackpot_wins (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  machine     text not null,
  bet         int not null,
  amount      bigint not null,
  created_at  timestamptz not null default now()
);
create index if not exists kazino_jackpot_wins_user on public.kazino_jackpot_wins (user_id);
create index if not exists kazino_jackpot_wins_time on public.kazino_jackpot_wins (created_at desc);

alter table public.kazino_jackpot       enable row level security;
alter table public.kazino_jackpot_wins  enable row level security;
alter table public.kazino_wallets       enable row level security;
alter table public.kazino_machines      enable row level security;
alter table public.kazino_machine_state enable row level security;
alter table public.kazino_log           enable row level security;
alter table public.kazino_ledger        enable row level security;

drop policy if exists kazino_wallets_select on public.kazino_wallets;
create policy kazino_wallets_select on public.kazino_wallets for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists kazino_machines_select on public.kazino_machines;
create policy kazino_machines_select on public.kazino_machines for select to authenticated
  using (active);
drop policy if exists kazino_machine_state_select on public.kazino_machine_state;
create policy kazino_machine_state_select on public.kazino_machine_state for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists kazino_log_select on public.kazino_log;
create policy kazino_log_select on public.kazino_log for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists kazino_ledger_select on public.kazino_ledger;
create policy kazino_ledger_select on public.kazino_ledger for select to authenticated
  using (user_id = (select auth.uid()));

-- bazen in zmagovalci so javni (prijavljenim)
drop policy if exists kazino_jackpot_select on public.kazino_jackpot;
create policy kazino_jackpot_select on public.kazino_jackpot for select to authenticated using (true);
drop policy if exists kazino_jackpot_wins_select on public.kazino_jackpot_wins;
create policy kazino_jackpot_wins_select on public.kazino_jackpot_wins for select to authenticated using (true);

-- samo branje; pišejo le private.* funkcije
revoke all on table public.kazino_wallets, public.kazino_machines, public.kazino_machine_state, public.kazino_log,
  public.kazino_jackpot, public.kazino_jackpot_wins, public.kazino_ledger
  from public, anon, authenticated;
grant select on table public.kazino_wallets, public.kazino_machines, public.kazino_machine_state, public.kazino_log,
  public.kazino_jackpot, public.kazino_jackpot_wins, public.kazino_ledger
  to authenticated;

-- Obvestilo o jackpotu vsem v kazinu: postgres_changes (INSERT) — vrstico zapiše le strežnik, klient je ne more ponarediti.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'kazino_jackpot_wins') then
    alter publication supabase_realtime add table public.kazino_jackpot_wins;
  end if;
end $$;

-- ---------------------------------------------------------------------
--  Motor: PRNG (mulberry32) — vrne [novo stanje, 32-bitno število]
-- ---------------------------------------------------------------------
create or replace function private.kazino_next(p_a bigint)
returns bigint[] language plpgsql immutable set search_path = '' as $$
declare
  a bigint := (p_a + 1831565813) & 4294967295;      -- 0x6d2b79f5
  t bigint := a;
begin
  t := private.mg_imul(t # (t >> 15), t | 1);
  t := t # ((t + private.mg_imul(t # (t >> 7), t | 61)) & 4294967295);
  return array[a, t # (t >> 14)];
end $$;

-- Vrednost tabele po številu simbolov; nad koncem velja zadnja (features.js: at).
create or replace function private.kazino_at(p_arr jsonb, p_n int)
returns int language sql immutable set search_path = '' as $$
  select coalesce((p_arr ->> least(p_n, jsonb_array_length(p_arr) - 1))::int, 0);
$$;

-- Celice s simbolom (kolut × vrstice + vrstica).
create or replace function private.kazino_cells(p_grid jsonb, p_sym int, p_rows int)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(((c.i - 1) * p_rows + (x.i - 1))::int order by c.i, x.i), '[]'::jsonb)
    from jsonb_array_elements(p_grid) with ordinality c(col, i)
    cross join lateral jsonb_array_elements_text(c.col) with ordinality x(s, i)
   where x.s::int = p_sym;
$$;

-- ---------------------------------------------------------------------
--  Vtičniki (features.js): kazino_f_<tip z malimi črkami>(kavelj, ctx, feat, cfg) -> ctx
--  Kavlji: before · afterGrid · evaluate · afterSpin. Naključje: ctx.a prek private.kazino_next.
-- ---------------------------------------------------------------------
create or replace function private.kazino_f_stickywilds(p_hook text, ctx jsonb, feat jsonb, cfg jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  nrows int := (cfg ->> 'rows')::int;
  cells jsonb;
  i     int;
begin
  if p_hook = 'afterGrid' and ctx ->> 'mode' = 'free' then
    for i in select x::int from jsonb_array_elements_text(coalesce(ctx #> '{state,stickyWilds}', '[]'::jsonb)) x loop
      ctx := jsonb_set(ctx, array['grid', (i / nrows)::text, (i % nrows)::text], cfg -> 'wild');
    end loop;
  elsif p_hook = 'afterSpin' then
    ctx := ctx #- '{state,stickyWilds}';
    if ctx ->> 'mode' = 'free' and ctx -> 'state' ? 'freeSpins' then
      cells := private.kazino_cells(ctx -> 'grid', (cfg ->> 'wild')::int, nrows);
      if jsonb_array_length(cells) > 0 then ctx := jsonb_set(ctx, '{state,stickyWilds}', cells); end if;
    end if;
  end if;
  return ctx;
end $$;

create or replace function private.kazino_f_expandingwild(p_hook text, ctx jsonb, feat jsonb, cfg jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  nrows int := (cfg ->> 'rows')::int;
  c     int;
  from_rows jsonb;
  full_col  jsonb;
begin
  if p_hook = 'afterGrid' then
    for c in select x.v::int from jsonb_array_elements_text(feat -> 'reels') with ordinality x(v, o) order by x.o loop
      select coalesce(jsonb_agg((x.o - 1)::int order by x.o), '[]'::jsonb) into from_rows
        from jsonb_array_elements(ctx #> array['grid', c::text]) with ordinality x(s, o)
       where x.s = cfg -> 'wild';
      if jsonb_array_length(from_rows) not in (0, nrows) then
        select jsonb_agg(cfg -> 'wild') into full_col from generate_series(1, nrows);
        ctx := jsonb_set(ctx, array['grid', c::text], full_col);
        ctx := jsonb_set(ctx, '{events}', (ctx -> 'events') || jsonb_build_array(
          jsonb_build_object('type', 'expand', 'reel', c, 'from', from_rows)));
      end if;
    end loop;
  end if;
  return ctx;
end $$;

create or replace function private.kazino_f_freespins(p_hook text, ctx jsonb, feat jsonb, cfg jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  fs     jsonb := ctx #> '{state,freeSpins}';
  cells  jsonb;
  n      int;
  u      int;
  hit    boolean;
  capped boolean;
  lft    int;
  tot    int;
  mul    int;
  won    int;
  spins  int;
begin
  if p_hook = 'before' then
    if fs is not null then
      ctx := ctx || jsonb_build_object('mode', 'free', 'mult', (fs ->> 'mult')::int);
    end if;

  elsif p_hook = 'evaluate' then
    cells := private.kazino_cells(ctx -> 'grid', (cfg ->> 'scatter')::int, (cfg ->> 'rows')::int);
    n := jsonb_array_length(cells);
    ctx := ctx || jsonb_build_object('scatters', n);
    if n >= (feat ->> 'min')::int then
      u := private.kazino_at(feat -> 'pays', n);
      ctx := ctx || jsonb_build_object(
        'units', (ctx ->> 'units')::int + u,
        'events', (ctx -> 'events') || jsonb_build_array(jsonb_build_object('type', 'scatter', 'n', n, 'cells', cells, 'units', u)));
    end if;

  elsif p_hook = 'afterSpin' then
    n := (ctx ->> 'scatters')::int;
    hit := n >= (feat ->> 'min')::int;
    if ctx ->> 'mode' <> 'free' then
      if hit then
        tot := private.kazino_at(feat -> 'awards', n);
        ctx := jsonb_set(ctx, '{state,freeSpins}', jsonb_build_object('left', tot, 'total', tot, 'mult', 1, 'won', 0, 'spins', 0));
        ctx := jsonb_set(ctx, '{events}', (ctx -> 'events') || jsonb_build_array(
          jsonb_build_object('type', 'freeStart', 'spins', tot, 'n', n)));
      end if;
      return ctx;
    end if;
    u     := (ctx ->> 'units')::int;
    won   := (fs ->> 'won')::int;
    lft   := (fs ->> 'left')::int - 1;
    tot   := (fs ->> 'total')::int;
    mul   := (fs ->> 'mult')::int;
    spins := (fs ->> 'spins')::int + 1;
    capped := u >= (feat ->> 'maxWin')::int - won;
    if capped then u := (feat ->> 'maxWin')::int - won; end if;
    won := won + u;
    if u > 0 then mul := least((feat ->> 'maxMult')::int, mul + (feat ->> 'step')::int); end if;
    ctx := jsonb_set(ctx, '{units}', to_jsonb(u));
    if capped then
      lft := 0;
    elsif hit then
      lft := lft + (feat ->> 'retrigger')::int;
      tot := tot + (feat ->> 'retrigger')::int;
      ctx := jsonb_set(ctx, '{events}', (ctx -> 'events') || jsonb_build_array(
        jsonb_build_object('type', 'retrigger', 'spins', (feat ->> 'retrigger')::int)));
    end if;
    if lft <= 0 then
      ctx := ctx #- '{state,freeSpins}';
      ctx := jsonb_set(ctx, '{events}', (ctx -> 'events') || jsonb_build_array(
        jsonb_build_object('type', 'freeEnd', 'won', won, 'spins', spins, 'capped', capped)));
    else
      ctx := jsonb_set(ctx, '{state,freeSpins}', jsonb_build_object('left', lft, 'total', tot, 'mult', mul, 'won', won, 'spins', spins));
    end if;
  end if;
  return ctx;
end $$;

-- Bonus z izbiro (features.js: pickBonus): premešaj kamne že ob sprožitvi.
create or replace function private.kazino_f_pickbonus(p_hook text, ctx jsonb, feat jsonb, cfg jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  stones int[];
  rnd    bigint[];
  a      bigint;
  j      int;
  t      int;
  c      int;
begin
  if p_hook <> 'afterSpin' or ctx ->> 'mode' <> 'base' then return ctx; end if;
  for c in select x::int from jsonb_array_elements_text(feat -> 'reels') x loop
    if not (ctx #> array['grid', c::text]) @> (cfg -> 'bonus') then return ctx; end if;
  end loop;
  select array_agg(x.v::int order by x.o) into stones from jsonb_array_elements_text(feat -> 'stones') with ordinality x(v, o);
  a := (ctx ->> 'a')::bigint;
  for i in reverse array_length(stones, 1) - 1 .. 1 loop
    rnd := private.kazino_next(a);
    a := rnd[1];
    j := ((rnd[2] * (i + 1)) >> 32)::int;
    t := stones[i + 1]; stones[i + 1] := stones[j + 1]; stones[j + 1] := t;
  end loop;
  ctx := ctx || jsonb_build_object('a', a, 'events', (ctx -> 'events') || jsonb_build_array(jsonb_build_object(
    'type', 'bonusStart', 'cells', private.kazino_cells(ctx -> 'grid', (cfg ->> 'bonus')::int, (cfg ->> 'rows')::int), 'picks', feat -> 'picks')));
  return jsonb_set(ctx, '{state,pickBonus}', jsonb_build_object('order', to_jsonb(stones), 'picks', '[]'::jsonb, 'left', feat -> 'picks', 'won', 0));
end $$;

-- Skupni jackpot (features.js: jackpot): samo žreb; bazen izplača kazino_spin.
create or replace function private.kazino_f_jackpot(p_hook text, ctx jsonb, feat jsonb, cfg jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  rnd bigint[];
begin
  if p_hook <> 'afterSpin' or ctx ->> 'mode' <> 'base' then return ctx; end if;
  rnd := private.kazino_next((ctx ->> 'a')::bigint);
  ctx := ctx || jsonb_build_object('a', rnd[1]);
  if rnd[2] < coalesce((ctx #>> '{state,bet}')::bigint, 0) * (feat ->> 'perChip')::bigint then
    ctx := ctx || jsonb_build_object('events', (ctx -> 'events') || jsonb_build_array(jsonb_build_object('type', 'jackpot')));
  end if;
  return ctx;
end $$;

-- Kliči kavelj na vseh funkcijah avtomata (nova funkcija = nova kazino_f_<tip>, jedro se ne spremeni).
create or replace function private.kazino_hook(p_hook text, ctx jsonb, cfg jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  feat jsonb;
begin
  for feat in select x.f from jsonb_array_elements(cfg -> 'features') with ordinality x(f, o) order by x.o loop
    if feat ->> 'type' !~ '^[a-zA-Z]{1,30}$' then raise exception 'invalid_feature'; end if;
    execute format('select private.%I($1, $2, $3, $4)', 'kazino_f_' || lower(feat ->> 'type'))
      into ctx using p_hook, ctx, feat, cfg;
  end loop;
  return ctx;
end $$;

-- Ocenitev linij (core.js: evalLines).
create or replace function private.kazino_lines(cfg jsonb, grid jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  res   jsonb := '[]'::jsonb;
  ncols int := (cfg ->> 'cols')::int;
  nrows int := (cfg ->> 'rows')::int;
  wild  int := (cfg ->> 'wild')::int;
  pays  jsonb := cfg -> 'pays';
  g     int[];
  paid  boolean[];
  path  jsonb;
  l     int := -1;
  s     int; sym int; n int; wilds int; u int; wu int;
begin
  select array_agg(x.s::int order by c.i, x.i) into g
    from jsonb_array_elements(grid) with ordinality c(col, i)
    cross join lateral jsonb_array_elements_text(c.col) with ordinality x(s, i);
  select array_agg(jsonb_array_length(x.p) > 0 order by x.o) into paid
    from jsonb_array_elements(pays) with ordinality x(p, o);
  for path in select x.p from jsonb_array_elements(cfg -> 'lines') with ordinality x(p, o) order by x.o loop
    l := l + 1; sym := -1; n := 0; wilds := 0;
    for c in 0 .. ncols - 1 loop
      s := g[c * nrows + (path ->> c)::int + 1];
      if s = wild then
        if wilds = n then wilds := wilds + 1; end if;
        n := n + 1;
      elsif sym < 0 and paid[s + 1] then
        sym := s; n := n + 1;
      elsif s = sym then
        n := n + 1;
      else
        exit;
      end if;
    end loop;
    u := 0; wu := 0;
    if sym >= 0 then u := coalesce((pays -> sym ->> n)::int, 0); end if;
    if wilds > 0 then wu := coalesce((pays -> wild ->> wilds)::int, 0); end if;
    if wu > u then u := wu; sym := wild; n := wilds; end if;
    if u > 0 then
      res := res || jsonb_build_array(jsonb_build_object('line', l, 'sym', sym, 'n', n, 'units', u));
    end if;
  end loop;
  return res;
end $$;

-- En vrtljaj (core.js: evalSpin).
create or replace function private.kazino_eval(p_config jsonb, p_seed bigint, p_state jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  ncols  int := (p_config ->> 'cols')::int;
  nrows  int := (p_config ->> 'rows')::int;
  a      bigint := p_seed & 4294967295;
  rnd    bigint[];
  strips jsonb;
  strip  jsonb;
  len    int;
  stop   int;
  col    jsonb;
  stops  jsonb := '[]'::jsonb;
  grid   jsonb := '[]'::jsonb;
  lines  jsonb;
  u      int;
  ctx    jsonb;
begin
  ctx := jsonb_build_object('mode', 'base', 'mult', 1, 'state', coalesce(p_state, '{}'::jsonb),
                            'units', 0, 'events', '[]'::jsonb, 'a', a);
  ctx := private.kazino_hook('before', ctx, p_config);
  a := (ctx ->> 'a')::bigint;
  strips := coalesce(p_config #> array['strips', ctx ->> 'mode'], p_config #> '{strips,base}');
  for c in 0 .. ncols - 1 loop
    strip := strips -> c;
    len := jsonb_array_length(strip);
    rnd := private.kazino_next(a);
    a := rnd[1];
    stop := ((rnd[2] * len) >> 32)::int;
    select jsonb_agg(strip -> ((stop + r) % len) order by r) into col from generate_series(0, nrows - 1) r;
    stops := stops || to_jsonb(stop);
    grid := grid || jsonb_build_array(col);
  end loop;
  ctx := ctx || jsonb_build_object('a', a, 'stops', stops, 'raw', grid, 'grid', grid);
  ctx := private.kazino_hook('afterGrid', ctx, p_config);
  lines := private.kazino_lines(p_config, ctx -> 'grid');
  select coalesce(sum((x ->> 'units')::int), 0)::int into u from jsonb_array_elements(lines) x;
  ctx := ctx || jsonb_build_object('lines', lines, 'units', u);
  ctx := private.kazino_hook('evaluate', ctx, p_config);
  ctx := ctx || jsonb_build_object('units', (ctx ->> 'units')::int * (ctx ->> 'mult')::int);
  ctx := private.kazino_hook('afterSpin', ctx, p_config);
  return jsonb_build_object('mode', ctx -> 'mode', 'stops', ctx -> 'stops', 'raw', ctx -> 'raw', 'grid', ctx -> 'grid',
    'lines', ctx -> 'lines', 'mult', ctx -> 'mult', 'units', ctx -> 'units', 'events', ctx -> 'events', 'state', ctx -> 'state');
end $$;

-- ---------------------------------------------------------------------
--  Denarnica: ustvari, zakleni, dnevni dvig na 1.000. Vrne, koliko žetonov je bilo dodanih.
-- ---------------------------------------------------------------------
create or replace function private.kazino_refill(p_uid uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  d   date := private.mg_today();
  w   public.kazino_wallets;
  add bigint := 0;
begin
  perform 1 from public.profiles p where p.id = p_uid;
  if not found then raise exception 'no_profile'; end if;
  insert into public.kazino_wallets (user_id) values (p_uid) on conflict (user_id) do nothing;
  select * into w from public.kazino_wallets k where k.user_id = p_uid for update;
  if w.refill_day is null or w.refill_day < d then
    add := greatest(0, 1000 - w.chips);
    update public.kazino_wallets k set chips = k.chips + add, refill_day = d, updated_at = now() where k.user_id = p_uid;
  end if;
  return add;
end $$;

-- Menjava: 20 kovancev -> 1.000 žetonov, 3-krat na dan (enako v shared/economy.js: EXCHANGE). p_n: menjave na dan p_day.
create or replace function private.kazino_exchange_info(p_day date, p_n int)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('coins', 20, 'chips', 1000, 'per_day', 3,
    'left', greatest(0, 3 - case when p_day = private.mg_today() then p_n else 0 end));
$$;

-- ---------------------------------------------------------------------
--  RPC: kazino_exchange (samo kovanci -> žetoni; vse v eni transakciji)
--  napake: not_authenticated · no_profile · exchange_limit · not_enough_coins
-- ---------------------------------------------------------------------
create or replace function private.kazino_exchange()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  d     date := private.mg_today();
  add   bigint;
  w     public.kazino_wallets;
  x     jsonb;
  c     int;
  v_bal int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  add := private.kazino_refill(uid);                          -- zaklene denarnico (najprej denarnica, nato profil)
  select * into w from public.kazino_wallets k where k.user_id = uid for update;
  x := private.kazino_exchange_info(w.ex_day, w.ex_n);
  if (x ->> 'left')::int <= 0 then raise exception 'exchange_limit'; end if;
  c := (x ->> 'coins')::int;
  update public.profiles p set coins = p.coins - c where p.id = uid and p.coins >= c returning p.coins into v_bal;
  if not found then raise exception 'not_enough_coins'; end if;
  insert into public.coin_ledger (user_id, day, amount, reason, ref) values (uid, d, -c, 'kazino', 'exchange');
  update public.kazino_wallets k
     set chips = k.chips + (x ->> 'chips')::bigint, ex_n = case when k.ex_day = d then k.ex_n else 0 end + 1, ex_day = d, updated_at = now()
   where k.user_id = uid returning * into w;
  insert into public.kazino_ledger (user_id, day, amount, reason, chips) values (uid, d, (x ->> 'chips')::bigint, 'exchange', w.chips);
  return jsonb_build_object('coins', v_bal, 'chips', w.chips, 'refill', add, 'exchange', private.kazino_exchange_info(w.ex_day, w.ex_n));
end $$;

-- Nakup za žetone: kliče ga le private.buy_item (schema.sql). Vrne preostale žetone. Napaka: not_enough_chips.
create or replace function private.kazino_spend(p_uid uuid, p_price bigint, p_item text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_bal bigint;
begin
  if p_price is null or p_price <= 0 then raise exception 'invalid'; end if;
  perform private.kazino_refill(p_uid);
  update public.kazino_wallets k set chips = k.chips - p_price, updated_at = now()
   where k.user_id = p_uid and k.chips >= p_price returning k.chips into v_bal;
  if not found then raise exception 'not_enough_chips'; end if;
  insert into public.kazino_ledger (user_id, day, amount, reason, ref, chips)
    values (p_uid, private.mg_today(), -p_price, 'buy', p_item, v_bal);
  return v_bal;
end $$;

-- Stanje avtomata za klienta: pri čakajočem bonusu brez še nerazkritih kamnov.
create or replace function private.kazino_public_state(p_state jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select case when p_state ? 'pickBonus' then jsonb_set(p_state, '{pickBonus}', jsonb_build_object(
    'stones', jsonb_array_length(p_state #> '{pickBonus,order}'), 'left', p_state #> '{pickBonus,left}', 'won', p_state #> '{pickBonus,won}',
    'picks', (select coalesce(jsonb_agg(jsonb_build_object('i', x.i::int, 'units', p_state #> array['pickBonus', 'order', (x.o - 1)::text]) order by x.o), '[]'::jsonb)
                from jsonb_array_elements_text(p_state #> '{pickBonus,picks}') with ordinality x(i, o))))
  else p_state end;
$$;

-- Statistika igralca (tudi za lestvico). Teden = ponedeljek po ljubljanskem času. Množitelj je brez jackpota.
-- spins, free_spins, wagered, won, biggest_win, biggest_mult, biggest_free, bonuses, jackpots, max_chips,
-- week, week_win, week_mult, week_chips
create or replace function private.kazino_stats(s jsonb, p_kind text, p_cost bigint, p_win bigint, p_units bigint, p_free_win bigint, p_jackpot bigint, p_chips bigint)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  wk text := date_trunc('week', private.mg_today()::timestamp)::date::text;
  m  numeric := round(p_units::numeric / 10, 1);
begin
  if s ->> 'week' is distinct from wk then
    s := s || jsonb_build_object('week', wk, 'week_win', 0, 'week_mult', 0, 'week_chips', 0);
  end if;
  return s || jsonb_build_object(
    'spins',        coalesce((s ->> 'spins')::bigint, 0) + (p_kind = 'base')::int,
    'free_spins',   coalesce((s ->> 'free_spins')::bigint, 0) + (p_kind = 'free')::int,
    'bonuses',      coalesce((s ->> 'bonuses')::bigint, 0) + (p_kind = 'bonus')::int,
    'jackpots',     coalesce((s ->> 'jackpots')::bigint, 0) + (p_jackpot > 0)::int,
    'wagered',      coalesce((s ->> 'wagered')::bigint, 0) + p_cost,
    'won',          coalesce((s ->> 'won')::bigint, 0) + p_win,
    'biggest_win',  greatest(coalesce((s ->> 'biggest_win')::bigint, 0), p_win),
    'biggest_mult', greatest(coalesce((s ->> 'biggest_mult')::numeric, 0), m),
    'biggest_free', greatest(coalesce((s ->> 'biggest_free')::bigint, 0), p_free_win),
    'max_chips',    greatest(coalesce((s ->> 'max_chips')::bigint, 0), p_chips),
    'week_win',     greatest((s ->> 'week_win')::bigint, p_win),
    'week_mult',    greatest((s ->> 'week_mult')::numeric, m),
    'week_chips',   greatest((s ->> 'week_chips')::bigint, p_chips));
end $$;

-- Bazen in zadnji zadetek (z javnimi polji profila).
create or replace function private.kazino_jackpot()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return jsonb_build_object(
    'pool', (select j.pool_c / 100 from public.kazino_jackpot j where j.id = 1),
    'last', (select jsonb_build_object('id', w.id, 'user_id', w.user_id, 'amount', w.amount, 'bet', w.bet, 'machine', w.machine, 'created_at', w.created_at,
                      'nickname', p.nickname, 'avatar', p.avatar, 'equipped', p.equipped)
               from public.kazino_jackpot_wins w join public.profiles p on p.id = w.user_id
              order by w.created_at desc, w.id desc limit 1));
end $$;

-- Lestvica: samo javna polja (profil in sedem števil), brez dnevnika in vložkov.
create or replace function private.kazino_leaderboard()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  wk text := date_trunc('week', private.mg_today()::timestamp)::date::text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(r) order by r.chips desc, r.user_id), '[]'::jsonb) from (
    select k.user_id, p.nickname, p.avatar, p.equipped, k.chips,
           coalesce((k.stats ->> 'biggest_win')::bigint, 0) as win, coalesce((k.stats ->> 'biggest_mult')::numeric, 0) as mult,
           greatest(coalesce((k.stats ->> 'max_chips')::bigint, 0), k.chips) as max_chips,
           case when k.stats ->> 'week' = wk then (k.stats ->> 'week_win')::bigint else 0 end as week_win,
           case when k.stats ->> 'week' = wk then (k.stats ->> 'week_mult')::numeric else 0 end as week_mult,
           case when k.stats ->> 'week' = wk then (k.stats ->> 'week_chips')::bigint else 0 end as week_chips
      from public.kazino_wallets k join public.profiles p on p.id = k.user_id
     where coalesce((k.stats ->> 'spins')::bigint, 0) > 0
     order by k.chips desc limit 200) r);
end $$;

-- ---------------------------------------------------------------------
--  RPC: kazino_state (stanje žetonov, dnevni dvig, statistika, funkcije v teku)
-- ---------------------------------------------------------------------
create or replace function private.kazino_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  add bigint;
  w   public.kazino_wallets;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  add := private.kazino_refill(uid);
  select * into w from public.kazino_wallets k where k.user_id = uid;
  return jsonb_build_object(
    'chips', w.chips, 'refill', add, 'stats', w.stats, 'jackpot', private.kazino_jackpot(),
    'exchange', private.kazino_exchange_info(w.ex_day, w.ex_n),
    'machines', (select coalesce(jsonb_object_agg(m.id, (m.config ->> 'v')::int), '{}'::jsonb)
                   from public.kazino_machines m where m.active),
    'states', (select coalesce(jsonb_object_agg(s.machine, private.kazino_public_state(s.state)), '{}'::jsonb)
                 from public.kazino_machine_state s where s.user_id = uid and s.state <> '{}'::jsonb));
end $$;

-- ---------------------------------------------------------------------
--  RPC: kazino_spin (en vrtljaj; vse v eni transakciji pod zaklepom denarnice)
--  napake: not_authenticated · no_profile · unknown_machine · bad_bet · not_enough_chips · too_fast · daily_limit · bonus_pending
--  Omejitvi: 5 vrtljajev na sekundo, 5000 na dan. Brezplačni vrtljaji: vložek je zaklenjen v stanju.
-- ---------------------------------------------------------------------
create or replace function private.kazino_spin(p_machine text, p_bet int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  d     date := private.mg_today();
  add   bigint;
  w     public.kazino_wallets;
  cfg   jsonb;
  st    jsonb;
  free  boolean;
  bet   int := p_bet;
  cost  int;
  seed  bigint;
  res   jsonb;
  nst   jsonb;
  win   bigint;
  fwin  bigint := 0;
  b     bytea;
  jf    jsonb;
  jpool bigint;
  jp    bigint := 0;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select m.config into cfg from public.kazino_machines m where m.id = p_machine and m.active;
  if not found then raise exception 'unknown_machine'; end if;
  add := private.kazino_refill(uid);                          -- zaklene vrstico denarnice
  select * into w from public.kazino_wallets k where k.user_id = uid for update;

  -- hitrost
  if w.sec_at is not null and clock_timestamp() - w.sec_at < interval '1 second' then
    if w.sec_n >= 5 then raise exception 'too_fast'; end if;
    w.sec_n := w.sec_n + 1;
  else
    w.sec_at := clock_timestamp();
    w.sec_n := 1;
  end if;
  if w.day_at is distinct from d then w.day_at := d; w.day_n := 0; end if;
  if w.day_n >= 5000 then raise exception 'daily_limit'; end if;
  w.day_n := w.day_n + 1;

  -- vložek
  select s.state into st from public.kazino_machine_state s where s.user_id = uid and s.machine = p_machine;
  st := coalesce(st, '{}'::jsonb);
  if st ? 'pickBonus' then raise exception 'bonus_pending'; end if;
  free := st ? 'freeSpins';
  if free then
    bet := (st ->> 'bet')::int;
    if p_bet is distinct from bet then raise exception 'bad_bet'; end if;
    cost := 0;
  else
    if bet is null or not (cfg -> 'bets') @> to_jsonb(bet) then raise exception 'bad_bet'; end if;
    cost := bet;
    if w.chips < cost then raise exception 'not_enough_chips'; end if;
    st := jsonb_build_object('bet', bet);
  end if;

  -- izid
  b := extensions.gen_random_bytes(4);
  seed := (get_byte(b, 0)::bigint << 24) | (get_byte(b, 1)::bigint << 16) | (get_byte(b, 2)::bigint << 8) | get_byte(b, 3)::bigint;
  res := private.kazino_eval(cfg, seed, st);
  win := (res ->> 'units')::bigint * bet / 10;
  nst := res -> 'state';
  if nst - 'bet' = '{}'::jsonb then nst := '{}'::jsonb; end if;   -- nobena funkcija ni v teku
  if nst ? 'pickBonus' then nst := jsonb_set(nst, '{pickBonus,seed}', to_jsonb(seed)); end if;   -- za dnevnik
  res := jsonb_set(res, '{state}', private.kazino_public_state(nst));
  select coalesce(max((e ->> 'won')::bigint), 0) * bet / 10 into fwin
    from jsonb_array_elements(res -> 'events') e where e ->> 'type' = 'freeEnd';

  insert into public.kazino_machine_state (user_id, machine, state) values (uid, p_machine, nst)
  on conflict (user_id, machine) do update set state = excluded.state, updated_at = now();

  -- skupni jackpot: bazen zaklenemo v isti transakciji, zato ga dva zadetka hkrati ne izplačata dvakrat
  select x.f into jf from jsonb_array_elements(cfg -> 'features') x(f) where x.f ->> 'type' = 'jackpot';
  if cost > 0 and jf is not null then
    select j.pool_c + cost::bigint * (jf ->> 'rate')::int into jpool from public.kazino_jackpot j where j.id = 1 for update;
    if (res -> 'events') @> '[{"type":"jackpot"}]'::jsonb then
      jp := jpool / 100;
      jpool := (jf ->> 'start')::bigint * 100 + jpool % 100;
      insert into public.kazino_jackpot_wins (user_id, machine, bet, amount) values (uid, p_machine, bet, jp);
      win := win + jp;
    end if;
    update public.kazino_jackpot j set pool_c = jpool, updated_at = now() where j.id = 1;
  end if;

  update public.kazino_wallets k
     set chips = k.chips - cost + win, sec_at = w.sec_at, sec_n = w.sec_n, day_at = w.day_at, day_n = w.day_n, updated_at = now(),
         stats = private.kazino_stats(w.stats, case when free then 'free' else 'base' end, cost, win, (res ->> 'units')::bigint, fwin, jp, k.chips - cost + win)
   where k.user_id = uid returning * into w;
  insert into public.kazino_log (user_id, machine, seed, v, mode, bet, win, chips)
    values (uid, p_machine, seed, (cfg ->> 'v')::int, res ->> 'mode', bet, win, w.chips);

  return res || jsonb_build_object('seed', seed, 'v', cfg -> 'v', 'bet', bet, 'cost', cost, 'win', win, 'jackpot', jp,
    'pool', jpool / 100, 'chips', w.chips, 'refill', add, 'stats', w.stats);
end $$;

-- ---------------------------------------------------------------------
--  RPC: kazino_bonus_reveal (razkrij kamen; features.js: revealStone). Ob zadnji izbiri izplača.
--  Vrstni red nagrad je določen ob sprožitvi: k-ta izbira razkrije k-to nagrado, kamen je kozmetičen.
--  napake: not_authenticated · no_profile · unknown_machine · no_bonus · bad_pick
-- ---------------------------------------------------------------------
create or replace function private.kazino_bonus_reveal(p_machine text, p_pick int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  add   bigint;
  w     public.kazino_wallets;
  st    jsonb;
  pb    jsonb;
  total int;
  k     int;
  u     int;
  lft   int;
  won   bigint;
  bet   int;
  win   bigint := 0;
  done  boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.kazino_machines m where m.id = p_machine and m.active;
  if not found then raise exception 'unknown_machine'; end if;
  add := private.kazino_refill(uid);                          -- zaklene vrstico denarnice
  select * into w from public.kazino_wallets x where x.user_id = uid for update;
  select s.state into st from public.kazino_machine_state s where s.user_id = uid and s.machine = p_machine;
  pb := st -> 'pickBonus';
  if pb is null then raise exception 'no_bonus'; end if;
  total := jsonb_array_length(pb -> 'order');
  if p_pick is null or p_pick < 0 or p_pick >= total or (pb -> 'picks') @> to_jsonb(p_pick) then raise exception 'bad_pick'; end if;
  k    := jsonb_array_length(pb -> 'picks');
  u    := (pb -> 'order' ->> k)::int;
  lft  := (pb ->> 'left')::int + case when u = 0 then 1 else -1 end;
  won  := (pb ->> 'won')::bigint + u;
  bet  := (st ->> 'bet')::int;
  done := lft <= 0;
  pb   := pb || jsonb_build_object('picks', (pb -> 'picks') || to_jsonb(p_pick), 'left', lft, 'won', won);
  st   := jsonb_set(st, '{pickBonus}', pb);
  if done then
    win := won * bet / 10;
    st := st - 'pickBonus';
    if st - 'bet' = '{}'::jsonb then st := '{}'::jsonb; end if;
    update public.kazino_wallets x
       set chips = x.chips + win, stats = private.kazino_stats(x.stats, 'bonus', 0, win, won, 0, 0, x.chips + win), updated_at = now()
     where x.user_id = uid returning * into w;
    insert into public.kazino_log (user_id, machine, seed, v, mode, bet, win, chips)
      select uid, p_machine, (pb ->> 'seed')::bigint, (m.config ->> 'v')::int, 'bonus', bet, win, w.chips
        from public.kazino_machines m where m.id = p_machine;
  end if;
  update public.kazino_machine_state s set state = st, updated_at = now() where s.user_id = uid and s.machine = p_machine;

  return jsonb_build_object('pick', p_pick, 'units', u, 'left', lft, 'won', won, 'bet', bet, 'done', done, 'win', win,
    'best', u = (select max(x::int) from jsonb_array_elements_text(pb -> 'order') x),
    'rest', case when done then (
      select jsonb_agg(jsonb_build_object('i', f.i, 'units', pb -> 'order' -> (k + f.o::int)) order by f.o)
        from (select g.i, row_number() over (order by g.i) as o
                from generate_series(0, total - 1) g(i) where not (pb -> 'picks') @> to_jsonb(g.i)) f) end,
    'state', private.kazino_public_state(st), 'chips', w.chips, 'refill', add, 'stats', w.stats);
end $$;

-- ---------------------------------------------------------------------
--  Pravice in javne ovojnice
-- ---------------------------------------------------------------------
revoke all on function private.kazino_next(bigint) from public, anon, authenticated;
revoke all on function private.kazino_at(jsonb, int) from public, anon, authenticated;
revoke all on function private.kazino_cells(jsonb, int, int) from public, anon, authenticated;
revoke all on function private.kazino_f_stickywilds(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_f_expandingwild(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_f_freespins(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_hook(text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_lines(jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_eval(jsonb, bigint, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_refill(uuid) from public, anon, authenticated;
revoke all on function private.kazino_f_pickbonus(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_f_jackpot(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.kazino_public_state(jsonb) from public, anon, authenticated;
revoke all on function private.kazino_stats(jsonb, text, bigint, bigint, bigint, bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function private.kazino_exchange_info(date, int) from public, anon, authenticated;
revoke all on function private.kazino_spend(uuid, bigint, text) from public, anon, authenticated;
revoke all on function private.kazino_exchange() from public, anon;
grant execute on function private.kazino_exchange() to authenticated;
revoke all on function private.kazino_jackpot() from public, anon;
revoke all on function private.kazino_leaderboard() from public, anon;
revoke all on function private.kazino_bonus_reveal(text, int) from public, anon;
grant execute on function private.kazino_jackpot() to authenticated;
grant execute on function private.kazino_leaderboard() to authenticated;
grant execute on function private.kazino_bonus_reveal(text, int) to authenticated;
revoke all on function private.kazino_state() from public, anon;
revoke all on function private.kazino_spin(text, int) from public, anon;
grant execute on function private.kazino_state() to authenticated;
grant execute on function private.kazino_spin(text, int) to authenticated;

create or replace function public.kazino_state()
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_state();
$$;
revoke all on function public.kazino_state() from public, anon;
grant execute on function public.kazino_state() to authenticated;

create or replace function public.kazino_spin(p_machine text, p_bet int)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_spin(p_machine, p_bet);
$$;
revoke all on function public.kazino_spin(text, int) from public, anon;
grant execute on function public.kazino_spin(text, int) to authenticated;

create or replace function public.kazino_bonus_reveal(p_machine text, p_pick int)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_bonus_reveal(p_machine, p_pick);
$$;
revoke all on function public.kazino_bonus_reveal(text, int) from public, anon;
grant execute on function public.kazino_bonus_reveal(text, int) to authenticated;

create or replace function public.kazino_exchange()
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_exchange();
$$;
revoke all on function public.kazino_exchange() from public, anon;
grant execute on function public.kazino_exchange() to authenticated;

create or replace function public.kazino_jackpot()
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_jackpot();
$$;
revoke all on function public.kazino_jackpot() from public, anon;
grant execute on function public.kazino_jackpot() to authenticated;

create or replace function public.kazino_leaderboard()
returns jsonb language sql security invoker set search_path = '' as $$
  select private.kazino_leaderboard();
$$;
revoke all on function public.kazino_leaderboard() from public, anon;
grant execute on function public.kazino_leaderboard() to authenticated;

-- ---------------------------------------------------------------------
--  Dnevnik vrtljajev hranimo 7 dni (pg_cron; brez njega ročno: select private.kazino_cleanup();)
-- ---------------------------------------------------------------------
create or replace function private.kazino_cleanup()
returns void language sql security definer set search_path = '' as $$
  delete from public.kazino_log where created_at < now() - interval '7 days';
$$;
revoke all on function private.kazino_cleanup() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('kazino_cleanup', '41 3 * * *', 'select private.kazino_cleanup()');
  end if;
end $$;

-- KAZINO_MACHINES:BEGIN (ustvari: node tools/kazino-sql.mjs --write)
insert into public.kazino_machines (id, config, active) values
  ('zlatorog', '{"id":"zlatorog","v":2,"cols":5,"rows":3,"bets":[10,20,50,100,200,500],"symbols":["planika","srce","potica","klobasa","kozolec","triglav","zlatnik","zlatorog","rog","skrinja"],"wild":7,"scatter":8,"bonus":9,"lines":[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],[1,2,1,2,1],[0,1,0,1,0],[2,1,2,1,2],[0,1,1,1,0],[2,1,1,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,0,1,2,2],[2,2,1,0,0],[0,2,0,2,0]],"pays":[[0,0,0,4,8,24],[0,0,0,4,8,24],[0,0,0,4,10,30],[0,0,0,4,10,30],[0,0,0,6,20,70],[0,0,0,8,30,120],[0,0,0,16,54,250],[],[],[]],"strips":{"base":[[4,8,0,1,3,1,6,4,0,1,3,1,9,0,2,0,4,5,0,6,2,0,4,0,1,9,4,1,0,1,5,0,1,0,1],[3,7,6,2,3,2,3,5,2,3,3,1,4,0,2,6,8,3,2,5,2,1,2,3,5,3,2,3,3,2],[0,7,1,0,5,0,5,9,0,1,4,1,4,0,6,1,0,6,1,8,2,4,5,1,0,1,4,3,4,9,5,4,6,3,2],[0,7,5,3,4,2,3,4,2,6,0,1,2,5,2,1,8,0,1,0,3,6,3,2,3,1,2,4,6,1],[2,8,4,0,6,1,3,0,1,5,3,0,9,1,4,0,2,5,3,1,0,2,5,6,5,9,0,2,1,3,2,3,4,6,4]],"free":[[0,8,2,1,3,2,3,6,0,5,6,1,2,0,4,3,0,4,2,0,5,1,0,2,1,0,4,6,1,3,2,1,0,6,0,1,4,0,1,0,5,2,1,3,5,2,0,4,1,2,5,4,1,3,0,3,1,4,3,4,2,0,3,2,3,1],[3,7,1,0,3,1,2,3,5,0,6,4,3,0,4,3,4,3,2,0,4,1,2,1,4,3,2,0,3,4,1,5,2,3,2,4,2,5,4,5,6,2,6,4,0,2,3,0,2,4,2,5,2,0,1,4,0,1,8,2,0,5,2,1,2,0,2,6,5,6,0,2,0,6,5,1,4,0,3,5,0,1,3,4,1,3,0,5,6,5,4,0,3,1,3,2,0,1,3,1,4,1,5,6,3,4,1,0,1,4,1,2,1],[5,7,1,4,3,0,1,2,0,1,4,2,3,0,3,2,4,5,0,3,2,0,1,4,2,6,1,2,4,1,0,1,4,1,2,5,1,0,3,4,0,3,5,4,5,2,1,4,0,3,4,1,4,5,2,3,0,1,5,4,1,5,4,1,2,6,0,4,2,3,4,2,0,2,1,4,0,4,5,1,0,5,0,2,6,0,8,2,0,3,0,2,3,4,1,0,4,6,2,6,0,5,2,4,6,4,0,1,0,3,1,3,5,3,5,2,6,3,5,0,3,0,2,0,1,3,0,1,2,3,6,3,5,6,1,3,2,3,2,6,4,1,2,4,3,1,2,6,0,3,0,1,5,6,2,1,3,2,3,1,0,1,3,2,1,2,3,1,2,0],[0,7,2,5,2,0,1,0,1,4,2,1,3,0,4,0,5,1,3,2,3,1,3,2,5,2,6,2,1,4,1,2,3,1,4,2,3,4,6,4,1,5,3,6,1,0,1,2,0,3,2,0,5,2,4,0,1,2,8,1,2,0,3,2,0,4,1,6,0,1,2,5,3,4,3,5,3,6,4,0,3,6,3,4,1,0,5,0,4,0,2,4,3,0,5,1,6,4,0,1,6,4,5,4,5,2,3,5,3,2,0,1,4],[4,8,0,1,4,5,1,0,1,0,1,0,3,0,1,2,3,4,2,0,3,4,0,3,4,5,2,6,2,1,0,3,0,2,0,5,0,3,1,6,1,5,1,5,2,0,2,4,1,6,2,3,1,3,2,4,0,1,4,1,3,6,2,0,2,3]]},"features":[{"type":"freeSpins","min":3,"awards":[0,0,0,10,15,20],"pays":[0,0,0,20,100,500],"retrigger":5,"step":1,"maxMult":10,"maxWin":50000},{"type":"stickyWilds"},{"type":"expandingWild","reels":[1,2,3]},{"type":"pickBonus","reels":[0,2,4],"picks":3,"stones":[5,5,5,5,5,5,10,10,15,15,100,0]},{"type":"jackpot","rate":1,"start":10000,"perChip":429}]}'::jsonb, true)
on conflict (id) do update set config = excluded.config, active = excluded.active;
update public.kazino_machines set active = false where id not in ('zlatorog');
-- KAZINO_MACHINES:END
