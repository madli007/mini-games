/* =====================================================================
   SMUČARSKI SKOKI — tv-napisi.js: napisi v slogu TV prenosa (po zgledu DSJ 4), ki se pojavijo in izginejo.
   start: ime, cilj (osebni rekord / za vodstvo) in zaletno mesto · let: hitrost na mizi · sodniki: pet ocen, veter in mesto, daljava.
   V tekmi ime kaže match.js (#mthird, enak slog), ocene pa njegova kartica; #play[data-napis] pove, kaj je na vrsti.
   ===================================================================== */
const $ = id => document.getElementById(id);
const stevilka = v => v.toFixed(1).replace('.', ',');
const predznak = v => (v > 0 ? '+' : v < 0 ? '−' : '') + stevilka(Math.abs(v));

/** Kateri napis je viden: 'start' | 'let' | 'sodniki' | '' (nobeden). */
export function napis(faza) { const p = $('play'); if (p && p.dataset.napis !== faza) p.dataset.napis = faza; }

/**
 * Napis pred skokom. cilj: { oznaka, dist (besedilo) } ali null; mesto: številka, tocke: kompenzacija mesta (0 = brez).
 */
export function napisStart({ who, cilj, mesto, tocke = 0, rekord = null }) {
  $('barWho').innerHTML = who;
  $('tvCilj').classList.toggle('mg-hidden', !cilj);
  if (cilj) { $('tvCiljLbl').textContent = cilj.oznaka; $('tvCiljVal').textContent = cilj.dist; }
  $('tvLuc').classList.remove('on');
  $('tvPod').innerHTML = `Zaletno mesto <b>${mesto}</b>${tocke ? ` <i class="${tocke > 0 ? 'plus' : 'minus'}">${predznak(tocke)}</i>` : ''}${rekord ? ` · rekord skakalnice <b>${rekord}</b>` : ''}`;
  napis('start');
}

/** Zelena lučka ob cilju (semafor je prost). */
export function lucka(on) { const l = $('tvLuc'); if (l && l.classList.contains('on') !== on) l.classList.toggle('on', on); }

/** Hitrost na mizi, vidna med letom. */
export function napisHitrost(kmh) { $('tvHitrost').textContent = stevilka(kmh); napis('let'); }

/** Ocene sodnikov (A–E, črtani sta najvišja in najnižja), veter + mesto in daljava s točkami. */
export function napisSodniki(res, who, daljava) {
  const komp = Math.round((res.windPts + res.gatePts) * 10) / 10;
  $('tvSodniki').innerHTML = res.judges.map((o, i) => `<div class="tv-ocena${res.dropped.includes(i) ? ' x' : ''}" style="--i:${i}"><span>${'ABCDE'[i]}</span><b>${stevilka(o)}</b></div>`).join('')
    + `<div class="tv-komp ${komp < 0 ? 'minus' : 'plus'}" style="--i:5"><span>Veter in mesto</span><b>${predznak(komp)}</b></div>`
    + `<div class="tv-izid" style="--i:6"><div class="tv-ime">${who}</div><b>${daljava}</b><em>${stevilka(res.total)}</em></div>`;
  napis('sodniki');
}
