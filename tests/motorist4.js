/* Motorist, 4. del: generator naključnih prog (games/motorist/generate.js, gen-verify.js, search.js).
   ctx.motoristDaily: tracks/daily.json · ctx.planck: knjižnica ali null (brez interneta se bot preskoči). */
import * as G from '../games/motorist/generate.js';
import * as V from '../games/motorist/gen-verify.js';
import * as DY from '../games/motorist/daily.js';
import * as M from '../games/motorist/editor/model.js';
import { THEMES } from '../games/motorist/track.js';
import { RULES } from '../games/motorist/cloud.js';
import { ACH } from '../games/motorist/rules.js';
import { search, lcg } from '../games/motorist/search.js';

const SKIP = 'preskočeno (Planck ni na voljo)';

export function motoristGenTests(test, { eq, ok }) {
  test('motorist naključne: isto seme in nastavitve → ista proga; drugo seme ali težavnost → druga', () => {
    const a = G.generateTrack({ diff: 3, len: 'srednja', seed: '7F3K' }), b = G.generateTrack({ diff: 3, len: 'srednja', seed: '7f3k' });
    eq(JSON.stringify(a.T), JSON.stringify(b.T), 'seme ni občutljivo na velike in male črke');
    eq(a.T.name, 'Naključna 7F3K'); ok(/Seme 7F3K/.test(a.T.desc) && /Težka/.test(a.T.desc) && /v1/.test(a.T.desc), a.T.desc);
    ok(JSON.stringify(G.generateTrack({ diff: 3, len: 'srednja', seed: '7F3L' }).T) !== JSON.stringify(a.T));
    ok(JSON.stringify(G.generateTrack({ diff: 4, len: 'srednja', seed: '7F3K' }).T.terrain) !== JSON.stringify(a.T.terrain));
    eq(G.generateTrack({ diff: 2, seed: 'AB', theme: 'zima' }).T.theme, 'zima');
    const s = G.nextSeed('7F3K', 1);
    eq(s, G.nextSeed('7F3K', 1)); ok(s !== G.nextSeed('7F3K', 2)); ok(/^[2-9A-Z]{4}$/.test(s));
    ok(/^[2-9A-HJ-NP-Z]{4}$/.test(G.randomSeed()));
  });

  test('motorist naključne: vse težavnosti, dolžine in teme dajo veljavno progo v mejah urejevalnika', () => {
    let n = 0;
    for (const diff of [1, 2, 3, 4, 5]) for (const len of Object.keys(G.LENGTHS)) for (const theme of ['nakljucno', ...THEMES]) for (const seed of ['A', 'B2', 'XYZ9']) {
      const g = G.generateTrack({ diff, len, theme, seed }), T = g.T, tag = `${diff}/${len}/${theme}/${seed}`;
      eq(V.trackErrors(T).join('; '), '', tag);
      const L = M.trackLen(T);
      ok(L >= 30 && L <= 800 && Math.abs(L - G.LENGTHS[len]) <= 60, tag + ': dolžina ' + L);
      ok(T.checkpoints.length >= 1 && T.checkpoints.length <= 30, tag + ': kontrolne točke');
      ok(M.sanitizeTrack(T).terrain.length === T.terrain.length, tag);
      for (const p of g.layout) ok(p.d <= diff, tag + ': odsek nad težavnostjo');
      n++;
    }
    ok(n >= 300);
    // meje nastavitev
    const o = G.normOpts({ diff: 9, len: 'x', theme: 'mars', seed: 'ab-c d!', parts: ['hribi', 'ni-ga', 'hribi'], cps: '?', focus: 'zrak' });
    eq(JSON.stringify(o), JSON.stringify({ ...G.DEFAULT_OPTS, seed: 'ABCD', parts: ['hribi'] }));
    eq(G.normOpts({ parts: G.GPARTS.map(p => p.id) }).parts, null, 'vsi odseki = null');
    eq(G.normOpts({ diff: 0 }).diff, G.DEFAULT_OPTS.diff); eq(G.cleanSeed('x'.repeat(30)).length, 12);
    // samo dovoljeni odseki; prazen nabor → rezerva
    const only = G.generateTrack({ diff: 5, seed: 'Q', parts: ['hlod', 'skok'] });
    ok(only.parts.every(id => id === 'hlod' || id === 'skok'), only.parts.join());
    eq(V.trackErrors(G.generateTrack({ diff: 3, seed: 'Q', theme: 'gozd', parts: ['led'] }).T).join(), '');
  });

  test('motorist naključne: pravila sestave (lažji začetek, brez ponavljanja, zalet, kontrolne točke, vrh na koncu)', () => {
    for (const diff of [1, 2, 3, 4, 5]) for (let i = 0; i < 40; i++) {
      const len = ['kratka', 'srednja', 'dolga'][i % 3], g = G.generateTrack({ diff, len, seed: 'P' + i }), T = g.T, L = G.LENGTHS[len], tag = `${diff}/${len}/P${i}`;
      const top = Math.max(...g.layout.map(p => p.d));
      ok(g.layout[0].d <= Math.max(1, diff - 2), tag + ': začne se lažje');
      for (let k = 1; k < g.layout.length; k++) ok(g.layout[k].id !== g.layout[k - 1].id, tag + ': isti odsek zapored');
      for (const p of g.layout) if (p.d === top && top > 1 && top === diff) ok(p.x0 >= L * 0.6, tag + ': najtežji odsek je v zadnji tretjini');
      if (diff >= 3) ok(g.layout.some(p => p.d === top && p.x0 >= L * 0.6), tag + ': najtežji odsek manjka na koncu');
      for (let k = 0; k < g.layout.length; k++) {
        const p = g.layout[k];
        if (p.d < G.HARD) continue;
        const prev = g.layout[k - 1], gap = p.x0 - (prev ? prev.x1 : 0);
        ok(gap >= 6, tag + `: pred težkim odsekom ${p.id} ni zaleta (${gap.toFixed(1)} m)`);
        // kontrolna točka med prejšnjim odsekom in tem ali pa je že blizu
        const cp = T.checkpoints.filter(c => c.x <= p.x0).pop();
        ok(p.x0 - (cp ? cp.x : T.start.x) <= G.CPS.obicajno.max + 12, tag + ': kontrolna točka predaleč');
      }
      for (const c of T.checkpoints) ok(g.layout.every(p => !(c.x > p.x0 + 0.01 && c.x < p.x1 - 0.01)), tag + ': kontrolna točka sredi odseka');
    }
    // poudarek: več skokov / plezanja
    const cnt = (focus, tag) => { let n = 0; for (let i = 0; i < 30; i++) n += G.generateTrack({ diff: 4, len: 'dolga', seed: 'F' + i, focus }).layout.filter(p => G.GPARTS.find(q => q.id === p.id).tag === tag).length; return n; };
    ok(cnt('skoki', 'skok') > cnt('mesano', 'skok') * 1.3, 'več skokov');
    ok(cnt('plezanje', 'plezanje') > cnt('mesano', 'plezanje') * 1.3, 'več plezanja');
    // gostota kontrolnih točk
    const cps = c => G.generateTrack({ diff: 3, len: 'dolga', seed: 'C', cps: c }).T.checkpoints.length;
    ok(cps('pogosto') > cps('obicajno') && cps('obicajno') > cps('redko'), 'razmik kontrolnih točk');
  });

  test('motorist naključne: povezava ?seme= tja in nazaj, stara različica', () => {
    const o = G.normOpts({ diff: 5, len: 'dolga', theme: 'neon', seed: 'K9TT', cps: 'redko', focus: 'skoki', parts: G.GPARTS.map(p => p.id).filter(id => id !== 'stena') });
    const q = G.linkParams(o, 61234), back = G.parseLink(new URLSearchParams(q.toString()));
    eq(JSON.stringify(back.opts), JSON.stringify(o)); eq(back.dev, 61234);
    eq(JSON.stringify(G.generateTrack(back.opts).T), JSON.stringify(G.generateTrack(o).T), 'prijatelj dobi isto progo');
    const d = G.parseLink(G.linkParams(G.normOpts({ seed: 'AB' }), 0));
    eq(JSON.stringify(d.opts), JSON.stringify(G.normOpts({ seed: 'AB' }))); eq(d.dev, 0);
    ok(!G.linkParams(G.normOpts({ seed: 'AB' })).has('brez'), 'privzete nastavitve so kratke');
    const old = new URLSearchParams(q); old.set('gv', '0');
    let msg = ''; try { G.parseLink(old); } catch (e) { msg = e.message; }
    ok(/starejše različice/.test(msg), msg);
    const nw = new URLSearchParams(q); nw.set('gv', String(G.GEN_VERSION + 1));
    msg = ''; try { G.parseLink(nw); } catch (e) { msg = e.message; } ok(/novejše/.test(msg), msg);
    msg = ''; try { G.parseLink(new URLSearchParams('gv=1')); } catch (e) { msg = e.message; } ok(/semena/.test(msg), msg);
    const bad = new URLSearchParams(q); bad.set('bot', '-5'); eq(G.parseLink(bad).dev, 0);
  });

  test('motorist naključne: odseki, dnevne proge nespremenjene, dosežka, oblak', ctx => {
    const ids = new Set();
    for (const p of G.GPARTS) {
      ok(!ids.has(p.id), 'podvojen id ' + p.id); ids.add(p.id);
      ok(p.d >= 1 && p.d <= 5 && p.len > 5 && p.name.length > 2, p.id);
      ok(!p.themes || p.themes.every(t => THEMES.includes(t)), p.id);
      ok(!p.tag || p.tag === 'skok' || p.tag === 'plezanje', p.id);
    }
    for (const d of [1, 2, 3, 4, 5]) ok(G.GPARTS.filter(p => p.d === d && !p.themes).length >= 3, 'težavnost ' + d + ' v vsaki temi');
    for (const p of ctx.motoristDaily) eq(DY.trackSum(DY.buildFromSeed(p.n).T), p.sum, 'dnevna proga ' + p.n);
    ok(ACH.some(a => a.key === 'kockar') && ACH.some(a => a.key === 'nemogoce'));
    const r = RULES.find(q => q.name === 'rnd');
    eq(JSON.stringify(r.check(['abc', 5, 'ABC', 'x'.repeat(20), 'z9'])), '["abc","z9"]');
    eq(JSON.stringify(r.merge(['b', 'a'], ['c', 'a'])), '["a","b","c"]');
    eq(r.check({}), undefined);
    ok(/^[a-z0-9]+$/.test(G.randomKey(G.generateTrack({ seed: 'A' }).T)));
    // odseki proge za preverjanje: start → točke → cilj
    const T = G.generateTrack({ diff: 3, len: 'srednja', seed: 'S' }).T, S = V.segments(T);
    eq(S.length, T.checkpoints.length + 1); eq(S[0].start.x, T.start.x); eq(S[S.length - 1].finish.x, T.finish.x);
    ok(S.every(s => !s.checkpoints.length && s.finish.x > s.start.x));
  });

  test('motorist naključne: bot prevozi progo (tudi v slabši fiziki), medalje iz časa bota', ctx => {
    if (!ctx.planck) return SKIP;
    const r = V.generateChecked({ diff: 2, len: 'kratka', seed: 'TEST' }, ctx.planck);
    ok(r.ok, 'bot ni našel poti'); ok(r.attempts >= 1 && r.attempts <= V.MAX_TRIES);
    ok(r.dev > 8000 && r.dev < 90000, 'čas bota ' + r.dev);
    eq(JSON.stringify(r.T.medals), JSON.stringify({ gold: Math.ceil(r.dev * 1.2 / 100) * 100, silver: Math.ceil(r.dev * 1.6 / 100) * 100, bronze: Math.ceil(r.dev * 2.4 / 100) * 100 }));
    eq(r.T.name, 'Naključna ' + r.seed); eq(r.opts.seed, r.seed);
    eq(JSON.stringify(G.generateTrack(r.opts).T.terrain), JSON.stringify(r.T.terrain), 'seme rezultata da isto progo');
    // nemogoča proga (pregloboka jama, ki je ni mogoče preskočiti): 2 poskusa, oba neuspešna
    const W = { id: 'x', name: 'Zid', theme: 'kamnolom', terrain: [{ points: [[-8, 0], [20, 0], [20, 12], [60, 12]] }], objects: [], start: { x: 0 }, checkpoints: [], finish: { x: 50 } };
    const it = V.verifySteps(W, [], ctx.planck, { segTries: { normal: 3, weak: 1 } });
    let s; do { s = it.next(); } while (!s.done);
    ok(!s.value.ok, 'zid 12 m ni prevozen');
    // iskanje je ponovljivo
    const a = search(W, [], ctx.planck, { max: 2, polish: 0, rnd: lcg(5) }), b = search(W, [], ctx.planck, { max: 2, polish: 0, rnd: lcg(5) });
    eq(a.best.x, b.best.x);
  });
}
