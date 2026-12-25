/* Aluminijada: glasba — zapis skladb, izris brez šiva in kdaj mora biti tišina. */
import { akordi, compose, disonance, melodija, SKLADBE, VRSTNI_RED } from '../games/aluminijada/data/skladbe.js';
import { RATE, sestavi, ton } from '../games/aluminijada/view/sinteza.js';
import { Glasba, jakost, jeNapeto, jeRja, PRIVZETO, skladbaZa } from '../games/aluminijada/view/glasba.js';

export function aluminijadaGlasbaTests(test, { eq: equal, ok: assert }) {
  test('aluminijada glasba: šest skladb, celi takti, veljavne note, 45–75 s, 90–120 udarcev', () => {
    equal(VRSTNI_RED.join(), 'meni,tovarna,narava,alcad,rjavci,podelitev');
    for (const id of VRSTNI_RED) {
      const s = SKLADBE[id], m = melodija(s), c = compose(id);
      equal(m.length, akordi(s).length, id + ': toliko taktov melodije kot akordov'); m.forEach((t, i) => equal(t.reduce((a, q) => a + q.n, 0), 8, `${id}: ${i + 1}. takt`));
      assert(c.trajanje >= 45 && c.trajanje <= 75 && s.bpm >= 90 && s.bpm <= 120, id + ': dolžina ali tempo');
      for (const t of m) for (const q of t) assert(q.m === null || q.m >= 55 && q.m <= 86, `${id}: nota ${q.m} izven obsega`);
      for (const q of [...c.osnova, ...c.napetost]) assert(q.t >= 0 && q.t < c.trajanje && q.d > 0 && q.d < 6 && q.v > 0 && q.v <= 0.6 && q.m >= 28 && q.m <= 90, `${id}: ${JSON.stringify(q)}`);
      equal(disonance(id).join(), '', id + ': dolga nota se tepe z akordom');
    }
    equal(compose('neznana'), null);
  });
  test('aluminijada glasba: izris je enak vsakič, enako glasen, brez šiva in brez rezanja vrhov', async () => {
    const g = [];
    for (const id of ['meni', 'rjavci']) for (const del of ['osnova', 'napetost']) {
      const s = compose(id), a = await sestavi(s[del], s.trajanje, s.odmev, { rms: 0.05 }), d = a.d;
      equal(d.length, Math.round(s.trajanje * RATE), id + ': natančna dolžina zanke'); let naj = 0; for (let i = 1; i < d.length; i++) naj = Math.max(naj, Math.abs(d[i] - d[i - 1]));
      assert(Number.isFinite(a.rms) && a.vrh <= 0.5001, id + ': vrh ' + a.vrh); assert(Math.abs(d[0] - d[d.length - 1]) <= naj, id + ': skok na stiku'); if (del === 'osnova') g.push(a.rms);
      if (id === 'rjavci') { const b = await sestavi(s[del], s.trajanje, s.odmev, { rms: 0.05 }); assert(b.d.every((x, i) => x === d[i]), 'drug izris'); }
    }
    assert(Math.max(...g) / Math.min(...g) < 1.3, 'podlage niso enako glasne ' + g);
    for (const i of ['harmonika', 'trobenta', 'zvizg', 'pisk', 'meh', 'bas', 'utrip', 'arp', 'boben', 'cin', 'plocevina', 'kljuc']) assert(ton(i, 60, 0.3).every(x => Number.isFinite(x) && Math.abs(x) < 3), i);
  });
  test('aluminijada glasba: tišina pri izklopu, v premoru, v skritem zavihku in na telefonu ob TV-ju', () => {
    const o = { zvok: true, glasnost: 100, glasba: PRIVZETO, premor: false, skrit: false, krmilnik: false }; equal(PRIVZETO, 40); equal(jakost(o), 0.4);
    for (const k of [{ zvok: false }, { glasnost: 0 }, { glasba: 0 }, { premor: true }, { skrit: true }, { krmilnik: true }]) equal(jakost({ ...o, ...k }), 0, JSON.stringify(k));
    const g = new Glasba(); g.scena('meni'); g.nastavi({ glasba: 10 }); g.napetost(true); g.umakni(true); g.odpri(); equal(g.stanje.igra, null, 'brez WebAudio ne igra in ne pade');
  });
  test('aluminijada glasba: skladba po karti, rjavci in napetost ob koncu', () => {
    equal(['livarna', 'k:pec', 'o:jama:m:x1', 'alcad', 'k:tema', 'pohorje', 'o:grici:m:x1', 'c:abc'].map(m => skladbaZa(m)).join(), 'tovarna,tovarna,tovarna,alcad,alcad,narava,narava,narava'); equal(skladbaZa('livarna', true), 'rjavci');
    const s = (ziv, vec = {}) => ({ round: 3, cfg: { voda: 8 }, teams: [{ stran: 0 }, { stran: 1 }], units: [0, 0, 0, 1, 1, 1].map((team, i) => ({ team, m: ziv.includes(i) ? 'tla' : 'ven' })), ...vec });
    equal(jeNapeto(s([0, 1, 3, 4])), false); equal(jeNapeto(s([0, 3, 4])), true, 'zadnji kovinar'); equal(jeNapeto(s([0, 1, 3, 4], { round: 9 })), true, 'voda narašča'); equal(jeNapeto(s([0], { cfg: { vadba: true } })), false);
    equal(jeRja({ units: [{ vr: 'mali' }] }), false, 'zunaj misije'); equal(jeRja({ misija: {}, units: [{}, { vr: 'mali' }] }), true); equal(jeRja({ misija: {}, units: [{}, { vr: 'tarca' }] }), false);
  });
}
