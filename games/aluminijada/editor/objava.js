/* ALUMINIJADA — editor/objava.js: pogoj za objavo karte — brez napak, 30 postavitev z največ kovinarji in tekma dveh botov, ki se konča v 25 krogih (ena od treh). Teče po kosih (generator), v delavcu ali na strani. Brez DOM. */
import { besediloNapake, KOVINARJEV, preveriZapis } from '../engine/lastna.js';
import { createGame } from '../engine/state.js';
import { odigrajPotezo } from '../engine/bots.js';
import { OBRATI } from '../data/obrati.js';

export const POSTAVITEV = 30, NAJ_KROGOV = 25, POSKUSOV = 3;
/** Gladina se med to tekmo ne dviga: sicer bi voda končala tudi tekmo ekip, ki se ne dosežeta. */
const TEKMA = { units: 2, hp: 100, tTurn: 45, zaboji: 35, mine: 1, voda: 0 };
const ekipe = n => OBRATI.slice(0, n).map((o, i) => ({ obrat: o.id, imena: o.imena, stran: i }));
/** Ekipe in kovinarji za največjo postavitev te velikosti. */
export const NAJVEC = { s: [2, 4], m: [3, 4], l: [5, 4] };

/** Oddaja { delez 0–1, faza }, vrne { ok, razlog, devMs, krogov }. */
export function* pogoj(zapis, { najKrogov = NAJ_KROGOV, seme = 'objava' } = {}) {
  const { karta, q, napake } = preveriZapis(zapis);
  if (!karta) return { ok: false, razlog: besediloNapake(napake[0], { W: q ? q.size[0] * 20 : 1600, talina: q?.talina }) };
  yield { delez: 0.02, faza: 'Preverjam postavitve' };
  // brez oznake lastna se kovinarji ne smejo postaviti bliže skupaj, kot velja na drugih kartah
  const stroga = { ...karta, lastna: 0 }, [n, units] = NAJVEC[q.vel];
  for (let i = 0; i < POSTAVITEV; i++) {
    try { createGame(stroga, { seed: `${seme}/${i}`, teams: ekipe(n), units, mine: 1 }); } catch { return { ok: false, razlog: `Na karti ni prostora za ${KOVINARJEV[q.vel]} kovinarjev. Dodaj ravna tla ali začetna mesta.` }; }
    if (i % 5 === 4) yield { delez: 0.02 + 0.08 * (i + 1) / POSTAVITEV, faza: 'Preverjam postavitve' };
  }
  // ena sama tekma lahko obtiči po naključju, zato zadošča, da se konča ena od treh
  for (let k = 0; k < POSKUSOV; k++) {
    const s = createGame(karta, { seed: `${seme}/${k}`, teams: ekipe(2), ...TEKMA }), spomin = [{}, {}], bot = { t: 'kovinar', z: 'napadalen' };
    while (s.stage !== 'konec' && s.round <= najKrogov) {
      odigrajPotezo(s, bot, spomin[s.units.find(u => u.id === s.active)?.team ?? 0]);
      yield { delez: 0.1 + 0.9 * Math.min(1, (k + s.round / najKrogov) / POSKUSOV), faza: `Tekma botov, ${s.round}. krog${k ? ` (${k + 1}. poskus)` : ''}` };
    }
    if (s.stage === 'konec') return { ok: true, devMs: Math.max(1, Math.min(599999, Math.round(s.t * 1000 / 60))), krogov: s.round, poskus: k + 1 };
  }
  return { ok: false, razlog: 'Ekipi se ne dosežeta. Dodaj prehod ali zmanjšaj razdaljo.' };
}

/** Napake objave s strežnika ali offline shrambe. */
const NAPAKE = {
  invalid_level: 'Strežnik karte ni sprejel. Preveri ime (2 do 40 znakov) in napake na karti.', level_too_big: 'Karta je prevelika za objavo. Odstrani nekaj oblik.', too_many_levels: 'Objavljenih imaš že 20 kart. Najprej umakni eno od starejših.',
  no_profile: 'Za objavo izberi vzdevek.', not_authenticated: 'Za objavo se prijavi.', device_forbidden: 'Naprava, ki je samo zaslon, kart ne objavlja.', guest: 'Za objavo izberi vzdevek.',
};
export const besediloObjave = e => NAPAKE[e?.code] || Object.entries(NAPAKE).find(([k]) => String(e?.message || '').includes(k))?.[1] || 'Skupnost trenutno ni dosegljiva. Osnutek je shranjen, objavi ga pozneje.';
