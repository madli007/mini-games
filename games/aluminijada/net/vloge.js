/* ALUMINIJADA — vloge.js: kaj kaže zaslon naprave (TV, krmilnik ali oboje), kdo odloča, kadar je host TV, medpomnilnik predvajanja in oznake za soigralce. Čista logika. */

/** tv = ta naprava je TV, tvTu = v sobi je kakšen TV, sedez = imam sedež v tekmi → 'tv' | 'krmilnik' | 'oboje'. */
export const zaslon = ({ tv = false, tvTu = false, sedez = true }) => (tv ? 'tv' : tvTu && sedez ? 'krmilnik' : 'oboje');

/** Kdo začne tekmo in izbere preskok: host, če je igralec, sicer (host je TV ali gledalec) prvi igralec. igralci = room.seatPlayers(). */
export const odloca = (hostId, igralci) => (!igralci.length || igralci.some(p => p.id === hostId) ? hostId : igralci[0].id);

/** Koliko korakov (1/60 s) za vodjo poteze predvaja naprava: običajno 300 ms, TV začne pri 150 ms in se ob zastojih približa 300. */
export const ZAMIK = { oboje: 18, krmilnik: 18, tv: 9, naj: 18, dodaj: 3 };

/** Oznake, ki jih med čakanjem pošlje soigralec; vidi jih samo njegova stran, največ dve na igralca, do konca poteze. */
export const OZNAKE = [{ ikona: '🎯', ime: 'Ciljaj sem' }, { ikona: '⚠️', ime: 'Pazi' }, { ikona: '👣', ime: 'Pojdi sem' }];
export const NAJ_OZNAK = 2;
/** Doda oznako in vrne nov seznam; od istega igralca ostaneta zadnji dve. */
export function dodajOznako(list, q) {
  const moje = list.filter(o => o.sedez === q.sedez && o.poteza === q.poteza), odvec = new Set(moje.slice(0, Math.max(0, moje.length + 1 - NAJ_OZNAK)));
  return [...list.filter(o => !odvec.has(o)), q];
}
/** Sme naprava na sedežu `moj` videti oznako s sedeža `od`? TV in gledalci (moj < 0) nikoli. */
export const vidiOznako = (sedezi, moj, od) => moj >= 0 && od >= 0 && !!sedezi[moj] && !!sedezi[od] && sedezi[moj].stran === sedezi[od].stran;
