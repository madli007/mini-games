/* ALUMINIJADA — nagrade.js: nagrade huba (XP, oddaja igre, dogodki nalog, dosežki) in lastna statistika iz končane tekme; vsaka tekma natanko enkrat.
   Kliče ga game.js (ena naprava) in prek njega net/soba.js, nikoli prikaz. TV, gledalec, vadba in zapuščena tekma ne oddajo ničesar; enako igra, dokler v games.json ni "live". */
import { WEAPONS } from '../data/weapons.js';
import { OBRAT, OBRATI } from '../data/obrati.js';
import { oceni, veljavne } from './nastavitve.js';

const IGRA = 'aluminijada', NAJ = 30;
export const XP = { tekma: 40, ljudje: 60, boti: 20 };
/** Dosežek vsa-orozja: s temi devetimi je treba izločiti nasprotnika. Seznam ne raste z novimi orožji. */
export const NAPADALNA = ['kovicnik', 'sodcek', 'zebljalnik', 'kladivo', 'rondela', 'malica', 'kolut', 'ostruzki', 'hrosc'];
/** Dosežek polna-omarica: toliko različnih orožij, tudi redkih in poznejših. */
export const OMARICA = 15;
/** Dosežek dalec: vodoravna razdalja zadetka. */
export const DALEC = 900;
/** Oddane tekme (s koraki, ki še čakajo), statistika in dnevnik potez tekoče tekme; ključi so vezani na igralca. */
export const kljucOddaje = uid => `${IGRA}:nagrade:${uid}`, kljucStat = uid => `${IGRA}:statistika:${uid}`, kljucUvoda = uid => `${IGRA}:uvod:${uid}`, kljucDnevnika = uid => `${IGRA}:dnevnik:${uid}`;
const KLICI = ['awardXp', 'reportGame', 'reportEvent', 'unlock', 'levelPlayed', 'submitScore'];
/** Tolikokrat poskusi oddati rezultat na lestvico, če povezave ni; vmes počaka na naslednji obisk menija. */
const POSKUSOV = 12;

/** Je tekma vsaj za desetino krajša od privzete za iste ekipe (»Krajša tekma« ali ročno enako)? bot[i] = mesto od začetka vodi bot. */
export function jeKratka(s, bot) {
  const strani = new Set(s.teams.map(t => t.stran)).size, n = s.teams.length, c = veljavne({ v: 5, postavitev: strani === n ? 'vsi' : 'meri', ekipe: s.teams.map((t, i) => ({ obrat: OBRAT[t.obrat] ? t.obrat : OBRATI[i].id, stran: t.stran, bot: bot[i] ? 'kovinar' : '' })) });
  return oceni({ ekip: n, boti: c.boti, units: s.cfg.units, skupno: s.units.length, hp: s.cfg.hp, tTurn: s.cfg.tTurn, voda: s.cfg.voda }).min < 0.9 * c.ocena.min;
}
export const xpZa = ({ zmaga, protiLjudem, kratka }) => (XP.tekma + (zmaga ? (protiLjudem ? XP.ljudje : XP.boti) : 0)) / (kratka ? 2 : 1);

/* ---------- statistika ---------- */
/** En sam objekt števil: tekme, zmage, izloceni, naj (največ škode v potezi), r-<orožje> uporab, o-<orožje> izločenih. Neveljavno zavrže, neznana orožja ohrani (starejša naprava jih ne izbriše). */
export function preveriStat(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = {};
  for (const k of Object.keys(v).slice(0, 90)) if ((['tekme', 'zmage', 'izloceni', 'naj'].includes(k) || /^[ro]-[a-z]{2,14}$/.test(k)) && Number.isInteger(v[k]) && v[k] > 0) out[k] = v[k];
  return out;
}
export function dodajStat(stara, s, jaz, d) {
  const t = s.teams[jaz], out = { ...(preveriStat(stara) || {}) }, plus = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
  plus('tekme', 1); plus('zmage', s.winner === t.stran ? 1 : 0); plus('izloceni', t.st.out); if (t.st.naj > (out.naj || 0)) out.naj = t.st.naj;
  for (const [w, n] of Object.entries(d.raba)) plus('r-' + w, n);
  for (const [w, n] of Object.entries(d.izlocil)) plus('o-' + w, n);
  return out;
}
/** Najpogosteje uporabljeno orožje: { w, n } ali null. */
export function najljubse(stat) { const l = WEAPONS.map(w => ({ w, n: stat?.['r-' + w.id] || 0 })).sort((a, b) => b.n - a.n)[0]; return l.n ? l : null; }

/* ---------- dosežki ---------- */
/** bot[i] = bot, ki je bil na mestu od začetka, sicer null; d = povzetek dnevnika; stat = statistika, v kateri je ta tekma že upoštevana. */
export function dosezki(s, jaz, { bot = [], d, stat = {} }) {
  const t = s.teams[jaz], zmaga = s.winner === t.stran, zivi = s.units.filter(u => u.m !== 'ven' && s.teams[u.team].stran === t.stran);
  return {
    'prva-zmaga': zmaga,
    vodja: zmaga && s.teams.some((q, i) => q.stran !== t.stran && bot[i]?.t === 'vodja'),
    'dva-na-mah': d.hkrati >= 2,
    'v-hladilno': d.kladivoVoda,
    'na-nitki': zmaga && zivi.length === 1 && zivi[0].team === jaz && zivi[0].hp < 10,
    dalec: d.dalec > DALEC,
    'vsa-orozja': NAPADALNA.every(w => stat['o-' + w] > 0),
    'polna-omarica': WEAPONS.filter(w => stat['o-' + w.id] > 0).length >= OMARICA,
    'polno-igrisce': zmaga && s.teams.length === 10,
    'sam-v-vodo': d.sam,
    'vsi-na-malici': s.winner < 0,
  };
}

/**
 * Kaj odda ta naprava za končano tekmo; null = nič. s = končno stanje, d = povzetek dnevnika (play/dnevnik.js).
 * jaz = moja ekipa ali −1 (več ljudi na eni napravi: igra ne ve, čigav je profil); tu[i] = ekipo ob koncu vodi človek; bot[i] = bot, ki je bil na mestu od začetka, sicer null.
 * lastna = karta igralca { objava: id | null, moja } ali null: na neobjavljeni ni dosežkov, igranje objavljene se šteje.
 * Vrne korake [ime klica huba, …argumenti]; vsak se izvede enkrat.
 */
export function nagradaZa({ s, jaz, tu, bot, d, stat = {}, lastna = null }) {
  const ljudi = tu.filter(Boolean).length;
  if (s.stage !== 'konec' || s.cfg.vadba || !ljudi || !d?.strelov) return null;
  const kratka = jeKratka(s, bot), igrana = lastna?.objava ? [['levelPlayed', lastna.objava]] : [];
  if (jaz < 0) return ljudi < 2 ? null : [['awardXp', xpZa({ zmaga: false, kratka }), 'tekma'], ['reportGame', { won: false, players: ljudi }], ...igrana];
  if (!tu[jaz]) return null;                                              // ob koncu je zame igral bot
  const t = s.teams[jaz], zmaga = s.winner === t.stran, protiLjudem = s.teams.some((q, i) => q.stran !== t.stran && tu[i]);
  const out = [['awardXp', xpZa({ zmaga, protiLjudem, kratka }), zmaga ? 'zmaga' : 'tekma'], ['reportGame', { won: zmaga, players: ljudi, score: t.st.out }]];
  if (t.st.out) out.push(['reportEvent', `${IGRA}:izlocen`, 1, { times: t.st.out }]);
  if (t.st.naj) out.push(['reportEvent', `${IGRA}:poteza`, t.st.naj]);
  if (zmaga) out.push(['reportEvent', `${IGRA}:zmaga`]);
  if (!lastna || lastna.objava) for (const [k, da] of Object.entries(dosezki(s, jaz, { bot, d, stat }))) if (da) out.push(['unlock', k]);
  if (lastna?.objava && lastna.moja && ljudi > 1) out.push(['unlock', 'domaci-teren']);
  return [...out, ...igrana];
}

/** Dosežki kampanje: zadnja misija poglavja → ključ. */
export const DOSEZKI_KAMPANJE = { '1-6': 'prvi-siht', '2-6': 'ogenj-v-peci', '3-6': 'prek-luze', '4-6': 'sistem-spet-dela', '5-6': 'velika-rja' };
/** Zadnja misija (vrhunec) da ob prvi zmagi več. */
const XP_SEF = 60, XP_KONEC = 100, ZADNJA = '5-6';
export const VSE_ZVEZDICE = 'devetdeset-zvezdic';
/**
 * Koraki za misijo kampanje: XP samo ob uspehu, brez točk, dogodkov, statistike in dosežkov tekem (orožja in nasprotniki so prirejeni). Neuspeh šteje kot odigrana igra šele od 3 potez naprej.
 * d = zapis misije; prva = prvič opravljena; novih = novih zvezdic; vse = zdaj so osvojene vse zvezdice kampanje.
 */
export function nagradaMisije({ d, uspeh, potez, prva = false, novih = 0, vse = false }) {
  if (!uspeh) return potez >= 3 ? [['reportGame', { won: false, players: 1 }]] : null;
  const xp = 15 + (prva ? (d.id === ZADNJA ? XP_KONEC : d.vrsta === 'sef' ? XP_SEF : 25) : 0) + 10 * novih, dosezek = DOSEZKI_KAMPANJE[d.id];
  return [['awardXp', xp, 'misija ' + d.id], ['reportGame', { won: true, players: 1 }], ...(dosezek ? [['unlock', dosezek]] : []), ...(vse ? [['unlock', VSE_ZVEZDICE]] : [])];
}

/* ---------- izzivi ---------- */
export const XP_DNEVNI = 40, XP_NALOGA = 15, XP_ZVEZDICA = 5;
/** Oddan dnevni izziv: seme lestvice je natanko dan (hub.dailySeed()), ker ga tako bere nadzorna plošča. Točk v reportGame ni: naloga score-3 šteje izločene nasprotnike. vse = podrtih vseh pet tarč, niz = dni zapored. */
export function nagradaDnevnega({ dan, tock, v, strel, vse = false, niz = 1 }) {
  return [['submitScore', tock, { seed: dan, meta: { v, strel } }], ['awardXp', XP_DNEVNI, 'dnevni izziv'], ['reportGame', { won: true, players: 1, daily: true }], ...(vse ? [['unlock', 'pet-od-petih']] : []), ...(niz >= 7 ? [['unlock', 'teden-v-hali']] : [])];
}
/** Rešena naloga z enim strelom; danes = prva rešitev te naloge danes. Brez novega ni nič. */
export function nagradaNaloge({ id, prva = false, novih = 0, danes = false, vse = false }) {
  const xp = (prva ? XP_NALOGA : 0) + XP_ZVEZDICA * (novih - (prva ? 1 : 0));
  return [...(xp > 0 ? [['awardXp', xp, 'naloga ' + id]] : []), ...(danes ? [['reportGame', { won: true, players: 1 }]] : []), ...(vse ? [['unlock', 'ena-in-konec']] : [])];
}

/**
 * Oddaja. zapisi() korake takoj shrani (preživijo osvežitev), placaj() jih pokliče, ko igralec izid že vidi. Vsak se odčrta tik pred klicem, zato se nobeden ne ponovi.
 * shramba = shared/storage.js · lastna(oznaka) → { objava, moja } za karto igralca, sicer null · objavljena() → ali igra že oddaja v hub
 */
export function createNagrade({ hub, shramba, objavljena, lastna = () => null }) {
  const uid = () => hub.userId, sme = () => !!uid() && objavljena() && !hub.device;
  const beri = () => { const v = shramba.load(kljucOddaje(uid()), null); return Array.isArray(v) ? v.filter(x => x && typeof x.k === 'string' && Array.isArray(x.t)) : []; };
  const pisi = v => shramba.save(kljucOddaje(uid()), v.slice(-NAJ));
  let vrsta = Promise.resolve();
  async function izprazni() {
    const cakajo = new Set();                                                // rezultati, ki jih zdaj ni bilo mogoče oddati
    while (sme()) {
      const vse = beri(), q = vse.find(x => x.t.length && !cakajo.has(x.k));
      if (!q) return;
      const korak = q.t.shift(), [ime, ...arg] = korak;
      pisi(vse);
      if (KLICI.includes(ime)) try { const r = await hub[ime](...arg); if (ime === 'submitScore' && !r) { const l = beri(), x = l.find(y => y.k === q.k); if (x && (x.n = (x.n || 0) + 1) < POSKUSOV) x.t.unshift(korak); pisi(l); cakajo.add(q.k); } } catch (e) { console.warn(`${ime}:`, e); }
    }
  }
  return {
    sme, stat: () => preveriStat(shramba.load(kljucStat(uid()), null)) || {},
    /** Zapiše končano tekmo pod njenim ključem; vrne XP zanjo ali 0, če je že zapisana ali ne šteje. */
    zapisi({ kljuc, s, jaz, tu, bot, d }) {
      if (!sme() || beri().some(x => x.k === kljuc)) return 0;
      const stat = jaz >= 0 && s.stage === 'konec' ? dodajStat(shramba.load(kljucStat(uid()), null), s, jaz, d) : null, t = nagradaZa({ s, jaz, tu, bot, d, stat: stat || {}, lastna: lastna(s.map) });
      if (!t) return 0;
      const xp = t[0][1];
      pisi([...beri(), { k: kljuc, t }]);
      if (stat) shramba.save(kljucStat(uid()), stat);
      return xp;
    },
    /** Zapiše končano misijo pod njenim ključem; vrne XP zanjo ali 0. */
    zapisiMisijo(kljuc, o) {
      const t = nagradaMisije(o); if (!t || !sme() || beri().some(x => x.k === kljuc)) return 0;
      pisi([...beri(), { k: kljuc, t }]); return t[0][0] === 'awardXp' ? t[0][1] : 0;
    },
    /** Že pripravljeni koraki (dnevni izziv, naloge) pod svojim ključem; vrne XP ali 0. */
    zapisiKorake(kljuc, t) { if (!t?.length || !sme() || beri().some(x => x.k === kljuc)) return 0; pisi([...beri(), { k: kljuc, t }]); return t.find(x => x[0] === 'awardXp')?.[1] || 0; },
    /** Vse zvezdice so lahko skupaj šele, ko se združita dve napravi: dosežek se odda enkrat na napravo (hub ga podeli največ enkrat). */
    vseZvezdice() { const k = 'vse-zvezdice'; if (!sme() || shramba.load(`${kljucOddaje(uid())}:${k}`, false)) return; shramba.save(`${kljucOddaje(uid())}:${k}`, true); pisi([...beri(), { k, t: [['unlock', VSE_ZVEZDICE]] }]); this.placaj(); },
    placaj() { vrsta = vrsta.then(izprazni).catch(e => console.warn('nagrade:', e)); return vrsta; },
  };
}
