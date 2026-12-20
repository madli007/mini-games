/* =====================================================================
   ALU OBRAMBA — render/view.js: preslikava simulacija ↔ zaslon (čista logika, testi).
   Ležeče/namizje: x → desno, vrstice navzdol. Portret na telefonu: mreža obrnjena,
   5 stolpcev × 9 vrstic, rjavci pridejo od zgoraj, tovarna in viličarji spodaj.
   ===================================================================== */
export const COLS = 9;

/**
 * @param {number} w širina platna (CSS px)  @param {number} h višina
 * @param {{top:number, bottom:number, left:number, right:number}} pad prostor, ki ga zasede HUD
 * @param {number} [tilt] naklon strehe: za toliko višine polja se vsak stolpec dvigne (ležeče)
 */
export function makeView(w, h, pad, tilt = 0, ROWS = 5) {
  const portrait = h > w * 1.05;
  const aw = w - pad.left - pad.right, ah = h - pad.top - pad.bottom;
  let cw, ch, ox, oy;
  const rise = portrait ? 0 : tilt * (COLS - 1);             // skupni dvig v višinah polja
  if (portrait) {
    cw = Math.min(aw / (ROWS + 0.12), 112);
    ch = Math.min(ah / (COLS + 1.15), cw * 1.02);        // +1.15: viličarji spodaj in prihod zgoraj
    ox = pad.left + (aw - cw * ROWS) / 2;
    oy = pad.top + ch * 0.25 + Math.max(0, (ah - ch * (COLS + 1.15)) / 2);
  } else {
    cw = aw / (COLS + 1.45);                              // +1.45: viličarji levo, prihod desno
    ch = Math.min(ah / (ROWS + rise), cw * 1.12);
    cw = Math.min(cw, ch * 1.4);
    ox = pad.left + (aw - cw * (COLS + 1.45)) / 2 + cw * 1.05;
    oy = pad.top + (ah - ch * (ROWS + rise)) * 0.55 + ch * rise;
  }
  const up = portrait ? 0 : tilt * ch;                     // dvig na stolpec v točkah
  const size = Math.min(cw, ch) * (portrait ? 1.12 : 1.08);
  return {
    w, h, portrait, cw, ch, ox, oy, size, up, rows: ROWS,
    /** Točka (x po stezi v poljih, r vrstica) → zaslon; r je lahko decimalen (sredina vrstice = r). */
    pos: (x, r) => (portrait ? { x: ox + (r + 0.5) * cw, y: oy + (COLS - x) * ch } : { x: ox + x * cw, y: oy + (r + 0.5) * ch - (x - 0.5) * up }),
    /** Pravokotnik polja (r, c). */
    cell: (r, c) => (portrait ? { x: ox + r * cw, y: oy + (COLS - 1 - c) * ch, w: cw, h: ch } : { x: ox + c * cw, y: oy + r * ch - c * up, w: cw, h: ch }),
    /** Zaslon → polje ali null. */
    pick(px, py) {
      const a = Math.floor((px - ox) / cw), b = Math.floor((py - oy + (portrait ? 0 : a * up)) / ch);
      const r = portrait ? a : b, c = portrait ? COLS - 1 - b : a;
      return r >= 0 && r < ROWS && c >= 0 && c < COLS ? { r, c } : null;
    },
  };
}
