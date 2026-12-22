/* =====================================================================
   Testi zvoka Arkane: skladbe (music/score.js), stopnjevanje, nastavitve in zvoki dogodkov (sound.js), vzkliki (bot/vzkliki.js).
   Registrira jih tests/tests.js (brez node: modulov — teče tudi v tests.html).
   ===================================================================== */
import { TRACKS, TABLE_TRACKS, compose, composeJingle, parseMelody, scaleOf, isTense } from '../games/arkana/music/score.js';
import { cleanPrefs, defaultMusic, isPhone, eventSounds, syllables, isSl } from '../games/arkana/sound.js';
import { QUIPS, QUIP_EVENTS, QUIP_BY_NAME, QUIP_GAP, quipPicker } from '../games/arkana/bot/vzkliki.js';
import * as MUS from '../games/arkana/music.js';
import { BOTS } from '../games/arkana/art/dvoboj.js';
import { NODES } from '../games/arkana/campaign/data.js';
import { ELEMENTS } from '../games/arkana/engine/vocab.js';

export function arkanaZvokTests(test, { eq, ok }) {
  test('arkana zvok: podlaga za vsak element, meni in kampanjo; takti in dolžina se ujemajo', () => {
    eq(TABLE_TRACKS.slice().sort().join(), Object.values(ELEMENTS).slice().sort().join(), 'elementi');
    for (const [k, T] of Object.entries(TRACKS)) {
      const bars = parseMelody(T.melody);
      eq(bars.length, T.chords.length, k + ': taktov');
      bars.forEach((b, i) => ok(Math.abs(b.reduce((a, n) => a + n.len, 0) - T.beats) < 1e-9, `${k}, takt ${i + 1}`));
      const S = compose(k);
      ok(S.dur > 20 && S.dur < 45, `${k}: ${S.dur.toFixed(1)} s`);
      ok(S.base.length < 400 && S.tense.length < 500, k + ': število not');
    }
    ok(TRACKS.meni && TRACKS.kampanja && compose('neznano') === null);
  });
  test('arkana zvok: note so deterministične, v lestvici, v zanki in v slišnem razponu', () => {
    for (const k of [...Object.keys(TRACKS), 'zmaga', 'poraz']) {
      const mk = () => (TRACKS[k] ? compose(k) : composeJingle(k)), S = mk(), sc = scaleOf(k);
      eq(JSON.stringify(S), JSON.stringify(mk()), k);
      for (const n of [...S.base, ...S.tense]) {
        ok(n.t >= 0 && n.t < S.dur && n.d > 0 && n.v > 0 && n.v <= 1, `${k}: čas in glasnost`);
        if (n.m != null) ok(sc.includes(n.m % 12) && n.m >= 31 && n.m <= 98, `${k}: ton ${n.m}`);
      }
    }
  });
  test('arkana zvok: melodija na prvi dobi se ujema z akordom', () => {
    for (const [k, T] of Object.entries(TRACKS)) {
      const first = parseMelody(T.melody).map((b, i) => [b[0].deg, T.chords[i]]).filter(x => x[0] != null);
      const good = first.filter(([d, c]) => [0, 2, 4].includes((((d - c) % 7) + 7) % 7)).length;
      ok(good / first.length >= 0.75, `${k}: ${good}/${first.length}`);
    }
  });
  test('arkana zvok: napetost ob vitalnosti pod 1000 ali odkritem bitju ravni 7+', () => {
    const s = (a, b, field = [], more = {}) => ({ winner: null, phase: 'glavna', players: [{ vit: a, field: [] }, { vit: b, field }], ...more });
    const lv = u => ({ v: 7, m: 6 }[u] | 0);
    ok(!isTense(s(4000, 4000), 0, lv));
    ok(isTense(s(999, 4000), 0, lv) && !isTense(s(1000, 4000), 0, lv));
    ok(!isTense(s(4000, 500), 0, lv), 'nasprotnikova vitalnost ne šteje');
    ok(isTense(s(4000, 500), null, lv), 'TV: katerikoli igralec');
    ok(isTense(s(4000, 4000, [null, { uid: 'v' }]), 0, lv) && !isTense(s(4000, 4000, [{ uid: 'm' }]), 0, lv));
    ok(!isTense(s(4000, 4000, [{ uid: 'v', down: true }]), 0, lv), 'obrnjenega ne izda');
    ok(!isTense(s(0, 4000, [], { winner: 1 }), 0, lv), 'po koncu ne');
  });
  test('arkana zvok: privzeto brez glasbe na telefonu in ob TV-ju, neveljavne nastavitve', () => {
    ok(defaultMusic({}) > 0 && defaultMusic({ tv: true, phone: true }) > 0);
    eq(defaultMusic({ phone: true }), 0);
    eq(defaultMusic({ nearTv: true }), 0);
    ok(isPhone({ navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile' } }) && !isPhone({ navigator: { userAgent: 'Windows NT 10.0' }, matchMedia: () => ({ matches: false }) }));
    eq(JSON.stringify(cleanPrefs(null)), JSON.stringify({ sfx: 100, music: null, speech: false }));
    eq(JSON.stringify(cleanPrefs({ sfx: -5, music: 900, speech: 'da' })), JSON.stringify({ sfx: 0, music: 100, speech: false }));
  });
  test('arkana zvok: brez WebAudio predvajalnik ne naredi ničesar', () => {
    MUS.scene('Ogenj', 'miza'); MUS.tense(true, 'miza');
    eq(MUS.finish(true, 'miza'), false, 'igra navaden zvok');
    MUS.release('miza');
    const i = MUS.info();
    eq(i.live, 0); eq(i.playing, null); eq(i.want, null);
  });
  test('arkana zvok: manjkajoči dogodki imajo zvok, vsak enkrat; moja vleka in uničenje se ne podvojita', () => {
    const o = { mine: p => p === 0 }, names = (ev, st, x = o) => eventSounds(ev, st, x).map(a => a[0]).join();
    eq(names([{ t: 'draw', p: 1 }, { t: 'draw', p: 1 }], 'po'), 'draw');
    eq(names([{ t: 'draw', p: 0 }], 'po'), '');
    eq(names([{ t: 'draw', p: 0 }], 'po', { tv: true }), 'draw');
    eq(names([{ t: 'tribute', from: 'field' }, { t: 'bounce', from: 'field' }, { t: 'exile', from: 'spells' }, { t: 'destroy', from: 'field' }], 'polje'), 'grave,bounce,exile');
    eq(names([{ t: 'discard' }, { t: 'stun' }, { t: 'negate' }, { t: 'buff', atk: -200 }, { t: 'turn', p: 0, turn: 3 }], 'po'), 'grave,stun,negate,debuff,turn');
  });
  test('arkana zvok: slovenski glas — zapis jezika na računalniku in Androidu', () => {
    for (const l of ['sl', 'sl-SI', 'sl_SI', 'SL-si', 'slv_SVN']) ok(isSl(l), l);
    for (const l of ['sk-SK', 'hr_HR', 'slo', '', undefined]) ok(!isSl(l), String(l));
  });
  test('arkana vzkliki: vsak bot in šef ima vrstice za vse dogodke', () => {
    const ids = [...BOTS.map(b => b.id), ...NODES.filter(n => n.boss).map(n => n.id), ...Object.values(QUIP_BY_NAME)];
    ok(ids.length >= 14);
    for (const id of ids) {
      ok(QUIPS[id], id);
      for (const e of QUIP_EVENTS) ok(QUIPS[id][e]?.length >= 1 && QUIPS[id][e].every(t => t.length > 3 && t.length <= 60), `${id}/${e}`);
      ok(QUIPS[id].voice.f >= 60 && syllables(QUIPS[id].start[0], QUIPS[id].voice.f).length >= 2, id + ': glas');
    }
    for (const id of Object.keys(QUIPS)) ok(ids.includes(id), 'odvečen ' + id);
  });
  test('arkana vzkliki: največ eden na 8 s, konec dvoboja pride vedno', () => {
    const q = quipPicker('nocna-mora');
    ok(q.next('start', 0) && !q.next('big', QUIP_GAP - 1));
    ok(!q.take(100) && q.next('big', QUIP_GAP) && q.next('win', QUIP_GAP + 1));
    eq(quipPicker('ni-ga').next('start', 0), null);
  });
}
