/* Testi kozmetike Arkane (prompts/77 §4): katalog, valuta iskre (samo strežnik, nikoli v ponudbi), SQL, risbe hrbtišč. */
import * as K from '../shared/cosmetics.js';
import { gameItemsSql } from '../tools/shop-sql.mjs';
import { backHTML } from '../games/arkana/ui/card.js';
import { LocalBackend } from '../shared/adapters/local.js';

export function arkanaKozmetikaTests(test, { eq, ok }) {
  const A = K.GAME_ITEMS.filter(i => i.game === 'arkana');
  test('arkana kozmetika: 8–12 predmetov, trije sloti, cene, iskre in dosežki', () => {
    eq(K.GAME_SLOTS.arkana, ['back', 'mat', 'sleeve']);
    ok(K.GAME_NAMES.arkana && K.GAME_ICONS.arkana && A.length >= 8 && A.length <= 12, 'število ' + A.length);
    const RANGE = { common: [0, 150], rare: [0, 450], epic: [0, 1200] };
    for (const it of A) {
      ok(it.id === `arkana-${it.slot}-${it.value.key}` && K.GAME_SLOTS.arkana.includes(it.slot), it.id);
      ok(it.value.icon && it.value.swatch && K.GAME_SLOT_LABEL[it.slot] && K.GAME_SLOT_ONE[it.slot], 'predogled ' + it.id);
      ok(it.price > 0 || it.unlock?.achievement?.startsWith('arkana:'), 'pogoj ' + it.id);
      if (K.currencyOf(it) === 'coins') ok(it.price >= RANGE[it.rarity][0] && it.price <= RANGE[it.rarity][1], 'cena ' + it.id);
    }
    const iskre = A.filter(i => K.currencyOf(i) === 'iskre');
    ok(iskre.length >= 2 && iskre.length <= 3 && iskre.every(i => i.price >= 500 && i.price <= 1500));
    ok(K.GAME_ITEMS.concat(K.CATALOG).filter(i => i.currency === 'iskre').every(i => i.game === 'arkana'), 'iskre samo za Arkano');
    ok(A.filter(i => i.unlock?.achievement).length >= 2);
  });
  test('arkana kozmetika: iskre nikoli v dnevni ponudbi, SQL blok in buy_item', ctx => {
    const all = [...K.CATALOG, ...K.GAME_ITEMS];
    ok(!K.offerPool(all).some(id => K.currencyOf(K.item(id)) !== 'coins'));
    const s = ctx.schemaSql.replace(/\r/g, '');
    eq(s.match(/-- GAME_ITEMS:BEGIN[\s\S]*?-- GAME_ITEMS:END/)[0], gameItemsSql());
    for (const it of A) ok(s.includes(`'arkana', '${it.slot}', '${K.currencyOf(it)}')`), it.id);
    ok(/check \(currency in \('coins', 'chips', 'iskre'\)\)/.test(s));
    ok(/mg_daily_offer[\s\S]*?s\.currency = 'coins'/.test(s), 'ponudba v SQL samo za kovance');
    const buy = s.match(/function private\.buy_item[\s\S]*?end \$\$;/)[0];
    ok(/arkana_wallets[\s\S]*for update[\s\S]*profiles p where p\.id = uid for update/.test(buy), 'zaklep: denarnica pred profilom');
    const branch = buy.match(/if it\.currency = 'iskre' then[\s\S]*?end if;/)[0];
    ok(/arkana_add\(uid, 'iskre', -it\.price, 'cosmetic'/.test(branch) && !/coins/.test(branch), 'kovanci se ne spremenijo');
    ok(buy.indexOf("raise exception 'locked'") < buy.indexOf("if it.currency = 'iskre'"), 'pogoj velja tudi za iskre');
  });
  test('arkana kozmetika: lokalni adapter predmetov za iskre ne proda', async () => {
    const a = new LocalBackend({ userId: 'test-ak-kozm' });
    await a.init();
    await a.saveProfile({ nickname: 'T_ak' + Math.random().toString(36).slice(2, 7), avatar: { emoji: '🙂', color: '#fff' } });
    for (const it of A.filter(i => K.currencyOf(i) === 'iskre')) {
      let code = null;
      try { await a.buyItem(it.id); } catch (e) { code = e.code; }
      ok(code === 'online_only', it.id + ': ' + code);
    }
    eq(await a.arkanaIskre(), null);
  });
  test('arkana kozmetika: vsako hrbtišče ima svojo risbo, neznan ključ → privzeto', () => {
    const def = backHTML({ size: 's' });
    const seen = new Set([def]);
    for (const it of A.filter(i => i.slot === 'back')) {
      const h = backHTML({ size: 's', back: it.value.key });
      ok(!seen.has(h) && !/undefined|NaN/.test(h), it.id); seen.add(h);
    }
    eq(backHTML({ size: 's', back: 'ni-ga' }), def);
  });
}
