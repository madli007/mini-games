-- =====================================================================
--  KAZINO — žetoni, avtomati, izid na strežniku (prompt 46)
--
--  Idempotentno. Zahteva supabase/schema.sql (private.mg_today, private.mg_imul, profiles).
--  Klient ničesar ne piše in izida ne računa: samo RPC kazino_state() in kazino_spin(avtomat, vložek).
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
  stats       jsonb not null default '{}'::jsonb,   -- spins, free_spins, wagered, won, biggest_win, biggest_mult, biggest_free
  sec_at      timestamptz,                          -- omejitev hitrosti: začetek okna 1 s
  sec_n       int not null default 0,
  day_at      date,                                 -- dnevna meja vrtljajev
  day_n       int not null default 0,
  updated_at  timestamptz not null default now()
);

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

alter table public.kazino_wallets       enable row level security;
alter table public.kazino_machines      enable row level security;
alter table public.kazino_machine_state enable row level security;
alter table public.kazino_log           enable row level security;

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

-- samo branje; pišejo le private.* funkcije
revoke all on table public.kazino_wallets, public.kazino_machines, public.kazino_machine_state, public.kazino_log
  from public, anon, authenticated;
grant select on table public.kazino_wallets, public.kazino_machines, public.kazino_machine_state, public.kazino_log
  to authenticated;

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
    'chips', w.chips, 'refill', add, 'stats', w.stats,
    'machines', (select coalesce(jsonb_object_agg(m.id, (m.config ->> 'v')::int), '{}'::jsonb)
                   from public.kazino_machines m where m.active),
    'states', (select coalesce(jsonb_object_agg(s.machine, s.state), '{}'::jsonb)
                 from public.kazino_machine_state s where s.user_id = uid and s.state <> '{}'::jsonb));
end $$;

-- ---------------------------------------------------------------------
--  RPC: kazino_spin (en vrtljaj; vse v eni transakciji pod zaklepom denarnice)
--  napake: not_authenticated · no_profile · unknown_machine · bad_bet · not_enough_chips · too_fast · daily_limit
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
  nstats jsonb;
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
  res := jsonb_set(res, '{state}', nst);
  select coalesce(max((e ->> 'won')::bigint), 0) * bet / 10 into fwin
    from jsonb_array_elements(res -> 'events') e where e ->> 'type' = 'freeEnd';

  insert into public.kazino_machine_state (user_id, machine, state) values (uid, p_machine, nst)
  on conflict (user_id, machine) do update set state = excluded.state, updated_at = now();

  nstats := w.stats || jsonb_build_object(
    'spins',        coalesce((w.stats ->> 'spins')::bigint, 0) + case when free then 0 else 1 end,
    'free_spins',   coalesce((w.stats ->> 'free_spins')::bigint, 0) + case when free then 1 else 0 end,
    'wagered',      coalesce((w.stats ->> 'wagered')::bigint, 0) + cost,
    'won',          coalesce((w.stats ->> 'won')::bigint, 0) + win,
    'biggest_win',  greatest(coalesce((w.stats ->> 'biggest_win')::bigint, 0), win),
    'biggest_mult', greatest(coalesce((w.stats ->> 'biggest_mult')::numeric, 0), round((res ->> 'units')::numeric / 10, 1)),
    'biggest_free', greatest(coalesce((w.stats ->> 'biggest_free')::bigint, 0), fwin));
  update public.kazino_wallets k
     set chips = k.chips - cost + win, stats = nstats, sec_at = w.sec_at, sec_n = w.sec_n,
         day_at = w.day_at, day_n = w.day_n, updated_at = now()
   where k.user_id = uid returning * into w;
  insert into public.kazino_log (user_id, machine, seed, v, mode, bet, win, chips)
    values (uid, p_machine, seed, (cfg ->> 'v')::int, res ->> 'mode', bet, win, w.chips);

  return res || jsonb_build_object('seed', seed, 'v', cfg -> 'v', 'bet', bet, 'cost', cost, 'win', win,
    'chips', w.chips, 'refill', add, 'stats', w.stats);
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
  ('zlatorog', '{"id":"zlatorog","v":1,"cols":5,"rows":3,"bets":[10,20,50,100,200,500],"symbols":["planika","srce","potica","klobasa","kozolec","triglav","zlatnik","zlatorog","rog","skrinja"],"wild":7,"scatter":8,"lines":[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],[1,2,1,2,1],[0,1,0,1,0],[2,1,2,1,2],[0,1,1,1,0],[2,1,1,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,0,1,2,2],[2,2,1,0,0],[0,2,0,2,0]],"pays":[[0,0,0,4,8,24],[0,0,0,4,8,24],[0,0,0,4,10,30],[0,0,0,4,10,30],[0,0,0,6,20,70],[0,0,0,8,30,120],[0,0,0,16,54,250],[],[],[]],"strips":{"base":[[4,8,0,1,3,1,6,4,0,1,3,1,0,2,0,4,5,0,6,2,0,4,0,1,4,1,0,1,5,0,1,0,1],[3,7,6,2,3,2,3,5,2,3,2,3,1,4,6,0,2,6,8,3,2,5,2,1,2,3,5,3,2,3,2,3,2],[0,7,1,0,5,0,5,0,1,4,1,4,0,6,1,0,6,1,8,2,4,5,1,0,1,4,3,4,5,4,6,3,2],[0,7,5,3,4,2,3,4,5,2,6,0,1,2,4,5,2,1,8,0,1,0,3,6,3,2,3,1,2,4,0,6,1],[2,8,4,0,6,1,3,0,1,5,3,0,1,4,0,2,5,3,1,0,2,5,6,5,0,2,1,3,2,3,4,6,4]],"free":[[0,8,2,1,3,2,3,6,0,5,6,1,2,0,4,3,0,4,2,0,5,1,0,2,1,0,4,6,1,3,2,1,0,6,0,1,4,0,1,0,5,2,1,3,5,2,0,4,1,2,5,4,1,3,0,3,1,4,3,4,2,0,3,2,3,1],[3,7,1,0,3,1,2,3,5,0,6,4,3,0,4,3,4,3,2,0,4,1,2,1,4,3,2,0,3,4,1,5,2,3,2,4,2,5,4,5,6,2,6,4,0,2,3,0,2,4,2,5,2,0,1,4,0,1,8,2,0,5,2,1,2,0,2,6,5,6,0,2,0,6,5,1,4,0,3,5,0,1,3,4,1,3,0,5,6,5,4,0,3,1,3,2,0,1,3,1,4,1,5,6,3,4,1,0,1,4,1,2,1],[5,7,1,4,3,0,1,2,0,1,4,2,3,0,3,2,4,5,0,3,2,0,1,4,2,6,1,2,4,1,0,1,4,1,2,5,1,0,3,4,0,3,5,4,5,2,1,4,0,3,4,1,4,5,2,3,0,1,5,4,1,5,4,1,2,6,0,4,2,3,4,2,0,2,1,4,0,4,5,1,0,5,0,2,6,0,8,2,0,3,0,2,3,4,1,0,4,6,2,6,0,5,2,4,6,4,0,1,0,3,1,3,5,3,5,2,6,3,5,0,3,0,2,0,1,3,0,1,2,3,6,3,5,6,1,3,2,3,2,6,4,1,2,4,3,1,2,6,0,3,0,1,5,6,2,1,3,2,3,1,0,1,3,2,1,2,3,1,2,0],[0,7,2,5,2,0,1,0,1,4,2,1,3,0,4,0,5,1,3,2,3,1,3,2,5,2,6,2,1,4,1,2,3,1,4,2,3,4,6,4,1,5,3,6,1,0,1,2,0,3,2,0,5,2,4,0,1,2,8,1,2,0,3,2,0,4,1,6,0,1,2,5,3,4,3,5,3,6,4,0,3,6,3,4,1,0,5,0,4,0,2,4,3,0,5,1,6,4,0,1,6,4,5,4,5,2,3,5,3,2,0,1,4],[4,8,0,1,4,5,1,0,1,0,1,0,3,0,1,2,3,4,2,0,3,4,0,3,4,5,2,6,2,1,0,3,0,2,0,5,0,3,1,6,1,5,1,5,2,0,2,4,1,6,2,3,1,3,2,4,0,1,4,1,3,6,2,0,2,3]]},"features":[{"type":"freeSpins","min":3,"awards":[0,0,0,10,15,20],"pays":[0,0,0,20,100,500],"retrigger":5,"step":1,"maxMult":10,"maxWin":50000},{"type":"stickyWilds"},{"type":"expandingWild","reels":[1,2,3]}]}'::jsonb, true)
on conflict (id) do update set config = excluded.config, active = excluded.active;
update public.kazino_machines set active = false where id not in ('zlatorog');
-- KAZINO_MACHINES:END
