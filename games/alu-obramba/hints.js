/* =====================================================================
   ALU OBRAMBA — hints.js: enkratni namigi med igro (čista logika).
   Namig se pokaže, ko je prvič uporaben, in se zapiše v napredek (progress.js: tips),
   zato se na drugi napravi ne ponovi. on: dogodek simulacije ali 'start' (začetek nivoja kampanje).
   ===================================================================== */
export const HINTS = [
  { id: 'celica', on: 'celica', text: 'Celica je skuhala ingot. Poberi ga, preden zbledi.' },
  { id: 'vilicar', on: 'vilicar', text: 'Viličar reši svojo vrsto samo enkrat. Zdaj je ta vrsta brez varovalke.' },
  { id: 'velikval', on: 'velikval', text: 'Velik val: naenkrat pride več rjavcev. Porabi ingote za obrambo.' },
  { id: 'zbledel', on: 'zbledel', text: 'Ingoti čez nekaj časa zbledijo. Pobiraj jih sproti, lahko kar s potegom.' },
  { id: 'unicen', on: 'unicen', text: 'Ob stroj si. Če ne izgubiš nobenega, dobiš dodatno zvezdico.' },
  { id: 'voda', on: 'start', at: 20, text: 'Na vodo najprej postavi plavajočo paleto, nato nanjo stroj.' },
  { id: 'megla', on: 'start', at: 30, text: 'Dim skriva desni del hale. Reflektor ga osvetli, odsesovalnik ga za nekaj časa razkadi.' },
  { id: 'streha', on: 'start', at: 40, text: 'Na strehi vsak stroj potrebuje nosilec. Metalci streljajo čez naklon.' },
  { id: 'potapljac', on: 'prihod', k: 'potapljac', text: 'Potapljač se prvemu stroju potopi pod palete. Pusti nekaj obrambe tudi za njim.' },
  { id: 'balon', on: 'prihod', k: 'balon', text: 'Balon leti čez stroje. Poči ga hladen zrak, iskra ali kovica.' },
  { id: 'deznik', on: 'prihod', k: 'deznik', text: 'Pod dežnikom so na varnem tudi sosedje: kar prileti v loku, se odbije. Magnet ga sname.' },
  { id: 'kolos', on: 'preobremenjen', text: 'Ko se kolos preobremeni, mu vsak zadetek naredi dvojno škodo.' },
  { id: 'zvezdice', on: 'start', from: 1, text: 'Tri zvezdice: zmagaj, obdrži vse viličarje in ne izgubi nobenega stroja.' },
  { id: 'odstrani', on: 'start', from: 2, text: 'Stroj stoji narobe? Odstrani ga z gumbom 🦾 zgoraj. Ingotov ne dobiš nazaj.' },
  { id: 'hitrost', on: 'start', from: 3, text: 'Se ti mudi? Gumb ×1 zgoraj pospeši igro.' },
];
export const HINT_IDS = HINTS.map(h => h.id);

/**
 * Kateri namig sproži dogodek (ali null).
 * @param {{t:string, kind?:string, k?:string}} e  @param {string[]} seen že pokazani
 * @param {number} level zaporedna številka nivoja kampanje (od 0; -1 drugod)
 */
export function hintFor(e, seen, level = -1) {
  if (e.t === 'zbledel' && e.kind === 'vijak') return null;
  return HINTS.find(h => h.on === e.t && !seen.includes(h.id) && (h.from == null || level >= h.from) && (h.at == null || level === h.at) && (!h.k || h.k === e.k)) || null;
}
