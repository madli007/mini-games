/* ALUMINIJADA — net/karte.js: pošiljanje kart igralcev po sobi. Karto pozna samo tisti, ki jo je izbral; druge naprave jo zahtevajo po oznaki in jo dobijo od kogar koli, ki jo ima.
     karta    { id, z: zapis kot besedilo JSON, o: id objave | null, a: uid avtorja | null }   host ob izbiri, potem vsak na zahtevo
     dajkarto { id }                                                                         naprava, ki karte nima
   Prejeta karta gre skozi preveriZapis in mora dati isto oznako, sicer se zavrže. Brez DOM; čas in pošiljanje dobi od zunaj. */
import { besediloNapake, jeOznakaLastne, MEJE } from '../engine/lastna.js';

/** ms: ponovitev prošnje, zamik odgovora naslednje naprave, premor med odgovoroma iste naprave, čas do obupa. */
export const CAS_KARTE = { prosnja: 900, vrsta: 250, odgovor: 400, obup: 9000 };
const jeId = v => (typeof v === 'string' && /^[\w-]{4,64}$/.test(v) ? v : null);

/**
 * register = createRegister(); poslji(vrsta, vsebina) vsem; uid; hostId(), present() kot v protokolu.
 * prisla(id) ob novi karti, zavrnjena(besedilo) ob neveljavni, ni(id) ko je v času obupa ne pošlje nihče.
 */
export function createKarte({ register, poslji, uid, hostId, present, now = Date.now, prisla = () => {}, zavrnjena = () => {}, ni = () => {} }) {
  const zelim = new Map(), odgovori = new Map(), slisane = new Map(), stevec = { poslano: 0, bajtov: 0, zavrnjenih: 0 };
  const posljiKarto = id => {
    const z = register.zapis(id); if (!z) return false;
    const m = register.meta(id), q = { id, z, o: m.objava || null, a: m.avtor || null }; slisane.set(id, now()); stevec.poslano++; stevec.bajtov = z.length; poslji('karta', q); return true;
  };
  return {
    stevec, karta: id => register.karta(id), ima: id => register.ima(id),
    /** Host ob izbiri pošlje karto vsem, še preden pošlje izbiro. */
    objavi: posljiKarto,
    zahtevaj(id) { if (jeOznakaLastne(id) && !register.ima(id) && !zelim.has(id)) { if (zelim.size > 3) zelim.clear(); zelim.set(id, { od: now(), prosil: -1e9, javil: false }); this.tick(); } },
    caka: id => zelim.has(id), obupal: id => !!zelim.get(id)?.javil, pozabi(id) { zelim.delete(id); },
    onMessage(t, q, od) {
      if (!q || od === uid || !jeOznakaLastne(q.id)) return;
      if (t === 'dajkarto') {
        if (!register.ima(q.id) || odgovori.has(q.id)) return;
        // najprej odgovori host, drugi po vrsti in samo, če karte medtem ne pošlje nihče
        const k = uid === hostId() ? 0 : 1 + Math.max(0, present().filter(x => x !== hostId() && x !== od).indexOf(uid));
        odgovori.set(q.id, now() + k * CAS_KARTE.vrsta); this.tick(); return;
      }
      if (t !== 'karta') return;
      if (register.ima(q.id)) { slisane.set(q.id, now()); odgovori.delete(q.id); zelim.delete(q.id); return; }
      if (!zelim.has(q.id) && od !== hostId()) return;
      const slabo = b => { stevec.zavrnjenih++; zavrnjena(b, q.id, od); };
      if (typeof q.z !== 'string' || q.z.length > MEJE.znakov) return slabo('Prejeta karta je prevelika ali pokvarjena.');
      let z; try { z = JSON.parse(q.z); } catch { return slabo('Prejete karte ni mogoče prebrati.'); }
      const r = register.dodaj(z, { objava: jeId(q.o), avtor: jeId(q.a) });
      if (!r.karta) return slabo('Prejeta karta ni veljavna. ' + besediloNapake(r.napake[0], { talina: z?.talina }));
      if (r.karta.id !== q.id) return slabo('Prejeta karta se ne ujema s svojo oznako.');
      zelim.delete(q.id); slisane.set(q.id, now()); prisla(q.id);
    },
    tick() {
      const T = now();
      for (const [id, ob] of odgovori) if (T >= ob) { odgovori.delete(id); if (T - (slisane.get(id) ?? -1e9) >= CAS_KARTE.odgovor) posljiKarto(id); }
      for (const [id, v] of zelim) {
        if (register.ima(id)) { zelim.delete(id); prisla(id); continue; }
        if (T - v.prosil >= CAS_KARTE.prosnja) { v.prosil = T; poslji('dajkarto', { id }); }
        if (!v.javil && T - v.od >= CAS_KARTE.obup) { v.javil = true; ni(id); }
      }
    },
  };
}
