-- =====================================================================
--  Arkana — SQL scenariji menjave in tržnice (prompt 76). Ponovi prek MCP execute_sql ali psql.
--  Vse teče v eni transakciji in se na koncu VEDNO povrne (zadnji raise exception 'ARKANA_MARKET_OK …').
--  Uspeh: napaka s sporočilom, ki se začne z ARKANA_MARKET_OK. Vsaka druga napaka = padel scenarij.
--  Igralca A in B: prva dva igralca z izbranim začetnim deckom (starter), ki imata vsak vsaj eno navadno karto ×2.
--  Pokrije: ponudba, zaklep, dvojna ponudba iste karte, protiponudba, zavrnitev, preklic, sprejem, sprejem brez kart,
--  potek (premik expires_at), oglas, meje cen, nakup brez isker, nakup svojega, dvojni nakup, provizija, omejitve,
--  ohranitev vsote kart in isker (pred = po + provizija).
--  Neposredni insert/update kot authenticated preveri drugi blok (spodaj).
-- =====================================================================
create or replace function pg_temp.su(u uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  update public.arkana_wallets set sec_at = null, mk_at = null where user_id = u;   -- omejitve hitrosti testiramo posebej
end $f$;

-- izvede SQL in pričakuje napako s kodo p_code (sporočilo); vrne true, če se ujema
create or replace function pg_temp.expect(p_sql text, p_code text) returns void language plpgsql as $f$
begin
  execute p_sql;
  raise exception 'PRIČAKOVANA NAPAKA % pri: %', p_code, p_sql;
exception when others then
  if sqlerrm like 'PRIČAKOVANA NAPAKA%' then raise; end if;
  if sqlerrm <> p_code then raise exception 'napaka % namesto % pri: %', sqlerrm, p_code, p_sql; end if;
end $f$;

create or replace function pg_temp.totals(a uuid, b uuid) returns bigint[] language sql as $f$
  select array[
    coalesce((select sum(qty) from public.arkana_collection where user_id in (a, b)), 0)
      + coalesce((select sum(qty) from public.arkana_escrow where user_id in (a, b)), 0),
    coalesce((select sum(iskre) from public.arkana_wallets where user_id in (a, b)), 0)
      + coalesce((select sum(iskre) from public.arkana_escrow where user_id in (a, b)), 0)]::bigint[];
$f$;

do $t$
declare
  A uuid; B uuid; ca text; cb text;
  r jsonb; o1 bigint; o2 bigint; o3 bigint; l1 bigint; l2 bigint;
  t0 bigint[]; t1 bigint[]; fees bigint; qa int; qb int; ia bigint; ib bigint;
  i int;
begin
  select w.user_id into A from public.arkana_wallets w where w.starter is not null
     and exists (select 1 from public.arkana_collection c join public.arkana_cards k on k.id = c.card_id where c.user_id = w.user_id and k.set = 'zora' and k.rarity = 'navadna' and c.finish = 'osnovna' and c.qty >= 2)
   order by w.user_id limit 1;
  select w.user_id into B from public.arkana_wallets w where w.starter is not null and w.user_id <> A
     and exists (select 1 from public.arkana_collection c join public.arkana_cards k on k.id = c.card_id where c.user_id = w.user_id and k.set = 'zora' and k.rarity = 'navadna' and c.finish = 'osnovna' and c.qty >= 2)
   order by w.user_id limit 1;
  if A is null or B is null then raise exception 'potrebna sta dva igralca z zbirko'; end if;
  select c.card_id into ca from public.arkana_collection c join public.arkana_cards k on k.id = c.card_id
   where c.user_id = A and k.set = 'zora' and k.rarity = 'navadna' and c.finish = 'osnovna' and c.qty >= 2 order by c.card_id limit 1;
  select c.card_id into cb from public.arkana_collection c join public.arkana_cards k on k.id = c.card_id
   where c.user_id = B and k.set = 'zora' and k.rarity = 'navadna' and c.finish = 'osnovna' and c.qty >= 2 and c.card_id <> ca order by c.card_id limit 1;
  update public.arkana_wallets set iskre = 1000, daily_day = private.mg_today() where user_id in (A, B);   -- znano izhodišče, brez dnevne nagrade (povrne se)
  perform set_config('t.a', A::text, true); perform set_config('t.b', B::text, true);
  t0 := pg_temp.totals(A, B);

  -- 1. ponudba A → B: ca + 50 ✦ za cb; zaklep
  perform pg_temp.su(A);
  qa := (select qty from public.arkana_collection where user_id = A and card_id = ca and finish = 'osnovna');
  r := public.arkana_trade_offer(B, jsonb_build_array(jsonb_build_object('card', ca, 'finish', 'osnovna', 'qty', 1)), 50,
         jsonb_build_array(jsonb_build_object('card', cb, 'finish', 'osnovna', 'qty', 1)), 0, 'pozdrav', null);
  o1 := (r #>> '{offer,id}')::bigint;
  if (select qty from public.arkana_collection where user_id = A and card_id = ca and finish = 'osnovna') <> qa - 1 then raise exception 'zaklep karte'; end if;
  if (select iskre from public.arkana_wallets where user_id = A) <> 950 then raise exception 'zaklep isker'; end if;
  if (select count(*) from public.arkana_escrow where offer_id = o1) <> 2 then raise exception 'escrow vrstici'; end if;
  -- goljufije pri ponudbi
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"%s","finish":"osnovna","qty":%s}]', 0, '[]', 0)$q$, B, ca, qa), 'not_owned');   -- že zaklenjena karta
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"morana","finish":"osnovna","qty":1}]', 0, '[]', 0)$q$, B), 'not_tradable');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[]', 0, '[{"card":"%s","finish":"duh","qty":1}]', 0)$q$, B, cb), 'target_missing');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"%s","finish":"osnovna","qty":1.5}]', 0, '[]', 0)$q$, B, ca), 'bad_items');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"%s","finish":"osnovna","qty":-1}]', 0, '[]', 0)$q$, B, ca), 'bad_items');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[]', 5000, '[]', 0)$q$, B), 'bad_iskre');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[]', 0, '[]', 0)$q$, B), 'empty_offer');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"%s","finish":"osnovna","qty":1}]', 0, '[]', 0, 'kupi bitcoin')$q$, B, ca), 'bad_msg');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[]', 10, '[]', 0)$q$, A), 'bad_target');
  -- tuje ponudbe ni mogoče sprejeti ali preklicati
  perform pg_temp.su(A);
  perform pg_temp.expect(format('select public.arkana_trade_accept(%s)', o1), 'unknown_offer');
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_trade_cancel(%s)', o1), 'unknown_offer');

  -- 2. protiponudba B → A (stara se zapre, zaklep A se vrne)
  perform pg_temp.su(B);
  r := public.arkana_trade_offer(A, jsonb_build_array(jsonb_build_object('card', cb, 'finish', 'osnovna', 'qty', 1)), 0,
         jsonb_build_array(jsonb_build_object('card', ca, 'finish', 'osnovna', 'qty', 1)), 100, 'zadnja', o1);
  o2 := (r #>> '{offer,id}')::bigint;
  if (select status from public.arkana_offers where id = o1) <> 'countered' then raise exception 'protiponudba ne zapre stare'; end if;
  if (select iskre from public.arkana_wallets where user_id = A) <> 1000 then raise exception 'vrnitev isker ob protiponudbi'; end if;
  if (select qty from public.arkana_collection where user_id = A and card_id = ca and finish = 'osnovna') <> qa then raise exception 'vrnitev karte ob protiponudbi'; end if;
  perform pg_temp.su(B);
  perform pg_temp.expect(format($q$select public.arkana_trade_offer(%L, '[{"card":"%s","finish":"osnovna","qty":1}]', 0, '[]', 0, null, %s)$q$, A, cb, o1), 'not_open');   -- dvojna protiponudba

  -- 3. sprejem, ko prejemnik karte nima več → napaka, ponudba ostane odprta
  ia := (select qty from public.arkana_collection where user_id = A and card_id = ca and finish = 'osnovna');
  update public.arkana_collection set qty = 1 where user_id = A and card_id = ca and finish = 'osnovna';
  delete from public.arkana_collection where user_id = A and card_id = ca and finish = 'osnovna';   -- A je karto »razstavil«
  perform pg_temp.su(A);
  perform pg_temp.expect(format('select public.arkana_trade_accept(%s)', o2), 'not_owned');
  if (select status from public.arkana_offers where id = o2) <> 'open' then raise exception 'ponudba bi morala ostati odprta'; end if;
  insert into public.arkana_collection (user_id, card_id, finish, qty) values (A, ca, 'osnovna', ia);   -- nazaj
  -- 4. sprejem: A da ca + 100 ✦, dobi cb
  perform pg_temp.su(A);
  qb := (select qty from public.arkana_collection where user_id = A and card_id = cb and finish = 'osnovna');
  r := public.arkana_trade_accept(o2);
  if (select status from public.arkana_offers where id = o2) <> 'accepted' then raise exception 'sprejem'; end if;
  if (select iskre from public.arkana_wallets where user_id = A) <> 900 or (select iskre from public.arkana_wallets where user_id = B) <> 1100 then raise exception 'iskre menjave'; end if;
  if coalesce((select qty from public.arkana_collection where user_id = A and card_id = cb and finish = 'osnovna'), 0) <> coalesce(qb, 0) + 1 then raise exception 'karta menjave A'; end if;
  if (select count(*) from public.arkana_trades where offer_id = o2) <> 1 then raise exception 'dnevnik menjav'; end if;
  perform pg_temp.su(A);
  perform pg_temp.expect(format('select public.arkana_trade_accept(%s)', o2), 'not_open');   -- dvojni sprejem

  -- 5. zavrnitev in preklic vrneta zaklep
  perform pg_temp.su(A);
  o3 := (public.arkana_trade_offer(B, '[]', 200, jsonb_build_array(jsonb_build_object('card', cb, 'finish', 'osnovna', 'qty', 1)), 0) #>> '{offer,id}')::bigint;
  if (select iskre from public.arkana_wallets where user_id = A) <> 700 then raise exception 'zaklep 200'; end if;
  perform pg_temp.su(B);
  perform public.arkana_trade_decline(o3);
  if (select iskre from public.arkana_wallets where user_id = A) <> 900 then raise exception 'zavrnitev vrne'; end if;
  perform pg_temp.su(A);
  o3 := (public.arkana_trade_offer(B, '[]', 200, jsonb_build_array(jsonb_build_object('card', cb, 'finish', 'osnovna', 'qty', 1)), 0) #>> '{offer,id}')::bigint;
  perform pg_temp.su(A);
  perform public.arkana_trade_cancel(o3);
  if (select iskre from public.arkana_wallets where user_id = A) <> 900 then raise exception 'preklic vrne'; end if;
  -- 6. potek ponudbe (leno ob branju)
  perform pg_temp.su(A);
  o3 := (public.arkana_trade_offer(B, '[]', 300, jsonb_build_array(jsonb_build_object('card', cb, 'finish', 'osnovna', 'qty', 1)), 0) #>> '{offer,id}')::bigint;
  update public.arkana_offers set expires_at = now() - interval '1 minute' where id = o3;
  perform pg_temp.su(B);
  perform public.arkana_trade_state();
  if (select status from public.arkana_offers where id = o3) <> 'expired' then raise exception 'potek ponudbe'; end if;
  if (select iskre from public.arkana_wallets where user_id = A) <> 900 then raise exception 'potek vrne iskre'; end if;
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_trade_accept(%s)', o3), 'not_open');

  -- 7. tržnica: meje cen, oglas, nakup svojega, brez isker, nakup, dvojni nakup
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_market_list(%L, 'osnovna', 4)$q$, ca), 'bad_price');
  perform pg_temp.su(A);
  perform pg_temp.expect(format($q$select public.arkana_market_list(%L, 'osnovna', 201)$q$, ca), 'bad_price');
  perform pg_temp.su(A);
  perform pg_temp.expect($q$select public.arkana_market_list('morana', 'osnovna', 500)$q$, 'not_tradable');
  perform pg_temp.su(A);
  perform pg_temp.expect($q$select public.arkana_market_list('kresnik', 'duh', 500)$q$, 'not_owned');
  perform pg_temp.su(A);
  l1 := (public.arkana_market_list(ca, 'osnovna', 150) #>> '{listing,id}')::bigint;
  perform pg_temp.su(A);
  perform pg_temp.expect(format('select public.arkana_market_buy(%s)', l1), 'own_listing');
  update public.arkana_wallets set iskre = 100 where user_id = B;
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_market_buy(%s)', l1), 'not_enough_iskre');
  update public.arkana_wallets set iskre = 1100 where user_id = B;
  perform pg_temp.su(B);
  r := public.arkana_market_buy(l1);
  if (r ->> 'fee')::int <> 8 then raise exception 'provizija 5 %% od 150 = 8, je %', r ->> 'fee'; end if;
  if (select iskre from public.arkana_wallets where user_id = B) <> 950 then raise exception 'kupec plača'; end if;
  if (select iskre from public.arkana_wallets where user_id = A) <> 900 + 142 then raise exception 'prodajalec dobi ceno − provizija'; end if;
  if (select status from public.arkana_listings where id = l1) <> 'sold' then raise exception 'oglas prodan'; end if;
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_market_buy(%s)', l1), 'not_available');   -- drugi zavihek / drugi kupec
  -- umik oglasa in potek oglasa vrneta karto
  perform pg_temp.su(A);
  l2 := (public.arkana_market_list(ca, 'osnovna', 20) #>> '{listing,id}')::bigint;
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_market_cancel(%s)', l2), 'unknown_listing');
  perform pg_temp.su(A);
  perform public.arkana_market_cancel(l2);
  if exists (select 1 from public.arkana_escrow where listing_id = l2) then raise exception 'umik vrne karto'; end if;
  perform pg_temp.su(A);
  l2 := (public.arkana_market_list(ca, 'osnovna', 20) #>> '{listing,id}')::bigint;
  update public.arkana_listings set expires_at = now() - interval '1 second' where id = l2;
  perform pg_temp.su(B);
  perform public.arkana_market();
  if (select status from public.arkana_listings where id = l2) <> 'expired' or exists (select 1 from public.arkana_escrow where listing_id = l2) then raise exception 'potek oglasa'; end if;
  perform pg_temp.su(B);
  perform pg_temp.expect(format('select public.arkana_market_buy(%s)', l2), 'not_available');
  -- pošta
  perform pg_temp.su(A);
  if (select count(*) from jsonb_array_elements(public.arkana_trade_state() -> 'listings') x where not (x ->> 'seen')::boolean) < 2 then raise exception 'pošta: prodan + potekel oglas'; end if;
  perform public.arkana_mail_seen();
  if (select count(*) from jsonb_array_elements(public.arkana_trade_state() -> 'listings') x where not (x ->> 'seen')::boolean) <> 0 then raise exception 'pošta prebrana'; end if;

  -- 8. omejitve: 30 dejanj na minuto (brez ponastavitve okna; okno 1 s ponastavljamo, ker v transakciji čas stoji)
  perform pg_temp.su(A);
  update public.arkana_wallets set mk_at = clock_timestamp(), mk_n = 29 where user_id = A;
  l2 := (public.arkana_market_list(ca, 'osnovna', 20) #>> '{listing,id}')::bigint;   -- 30.
  update public.arkana_wallets set sec_at = null where user_id = A;
  perform pg_temp.expect(format('select public.arkana_market_cancel(%s)', l2), 'rate_limit');
  -- 50 nakupov na dan
  perform pg_temp.su(B);
  update public.arkana_wallets set buy_day = private.mg_today(), buy_n = 50 where user_id = B;
  perform pg_temp.expect(format('select public.arkana_market_buy(%s)', l2), 'daily_limit');
  update public.arkana_wallets set buy_n = 0 where user_id = B;

  -- 9. ohranitev: karte enake, iskre = pred + vir (nastavljeno ročno) − provizija
  fees := (select coalesce(sum(fee), 0) from public.arkana_market_history where seller_id in (A, B) and created_at >= now() - interval '1 minute');
  t1 := pg_temp.totals(A, B);
  if t1[1] <> t0[1] then raise exception 'vsota kart % → %', t0[1], t1[1]; end if;
  if t1[2] + fees <> t0[2] then raise exception 'vsota isker % → % (provizija %)', t0[2], t1[2], fees; end if;

  raise exception 'ARKANA_MARKET_OK karte %, iskre % → % (provizija %)', t1[1], t0[2], t1[2], fees;
end $t$;

-- ---------------------------------------------------------------------
--  Drugi blok (ločen klic): neposredno pisanje kot authenticated mora pasti (RLS + brez pravic).
--  begin; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"<uid>","role":"authenticated"}', true);
--  update public.arkana_escrow set qty = 99;                 → permission denied
--  update public.arkana_listings set price = 1;              → permission denied
--  insert into public.arkana_offers (from_id, to_id, expires_at) values (…) → permission denied
--  select private.arkana_take(…) / private.arkana_unescrow(…) → permission denied
--  select count(*) from public.arkana_offers;               → samo lastne (RLS)
--  rollback;
-- ---------------------------------------------------------------------
