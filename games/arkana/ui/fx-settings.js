/* =====================================================================
   ARKANA — nastavitev »Učinki« (Samodejno / Polni / Manj / Izklopljeni) za plast ui/fx.js in 3D paketek: shranjena lokalno na napravo
   (arkana:fx, nikoli v oblak), okno za izbiro in čista logika samodejnega znižanja (test tests/arkana-fx.js).
   Zapis { mode, low }: low = znižanje, ki si ga je zapomnil način Samodejno ('manj' ali 'off'); vsaka ročna izbira ga pobriše.
   ===================================================================== */
import * as S from '../../../shared/storage.js';

export const FX_KEY = 'arkana:fx';
export const FX_MODES = [
  ['auto', 'Samodejno', 'Če naprava ne dohaja, se učinki sami zmanjšajo ali izklopijo.'],
  ['polni', 'Polni', 'Vsi učinki v polni kakovosti, brez zniževanja.'],
  ['manj', 'Manj', 'Manj delcev in nižja ločljivost.'],
  ['off', 'Izklopljeni', 'Samo navadne animacije. Za počasnejše računalnike.'],
];
const NAME = Object.fromEntries(FX_MODES.map(m => [m[0], m[1].toLowerCase()]));

/** Prva stopnja kakovosti (LEVELS_FX), ki šteje kot »Manj«, in zadnja stopnja pred izklopom. */
export const LESS = 2, LAST = 3;

export function cleanFx(v) {
  const mode = NAME[v?.mode] ? v.mode : 'auto';
  return { mode, low: mode === 'auto' && (v?.low === 'manj' || v?.low === 'off') ? v.low : null };
}
export const loadFx = () => cleanFx(S.load(FX_KEY, null));
export const setFxMode = mode => S.save(FX_KEY, cleanFx({ mode }));
/** Zapomni si samodejno znižanje; med ročno izbiro ne spremeni ničesar. */
export function rememberLow(level) {
  const v = loadFx(), low = level < 0 ? 'off' : level >= LESS ? 'manj' : null;
  if (v.mode === 'auto' && v.low !== low) S.save(FX_KEY, { mode: 'auto', low });
}
/** Kako začeti: null = brez WebGL; level = začetna stopnja, auto = meri in znižuj (ter zavrni programski izris). */
export function fxPlan(v) {
  const { mode, low } = cleanFx(v);
  if (mode === 'off' || low === 'off') return null;
  return { level: mode === 'manj' || low === 'manj' ? LESS : 0, auto: mode === 'auto' };
}
/** Programski izris (brez grafične kartice) po imenu izrisovalnika. */
export const isSoftware = name => /swiftshader|llvmpipe|softpipe|software|basic render|\bwarp\b/i.test(name || '');

/** Mediana časov sličic — posamezen zastoj strani ne sme znižati kakovosti. */
export const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
/**
 * Naslednje stanje { level, slow, first, lock } po eni meritvi (mediana ms); level -1 = izklopi.
 * Zmerno počasno (nad 24 ms) mora biti dvakrat zapored, zelo počasno (nad 60 ms) zniža takoj. Na zadnji stopnji je meja 40 ms.
 * Če nižja stopnja ni nič hitrejša, omejuje zaslon (varčevanje, 30 Hz), ne risanje: ostane pri »Manj«.
 */
export function autoStep(s, ms) {
  const { level, first = 0, lock = false } = s, limit = level >= LAST || lock ? 40 : 24;
  if (ms <= limit) return !lock && level >= LAST && ms > 24 && first && ms > first * 0.85 ? { level: LESS, slow: 0, first, lock: true } : { level, slow: 0, first, lock };
  if (ms <= 60 && !s.slow) return { level, slow: 1, first, lock };
  const next = ms > 60 ? (level < LESS ? LESS : -1) : level >= LAST || lock ? -1 : level + 1;
  return { level: next, slow: 0, first: first || ms, lock };
}

/** Besedilo za gumb v meniju, npr. »samodejno (manj)«. */
export function fxLabel(v = loadFx()) {
  const { mode, low } = cleanFx(v);
  return NAME[mode] + (low ? ` (${NAME[low]})` : '');
}
/** Okno »Učinki«; izbira velja takoj. onChange se pokliče ob vsaki izbiri. */
export async function fxDialog(ui, { note = '', onChange = null } = {}) {
  const v = loadFx();
  const low = v.low === 'off' ? 'Na tej napravi so se samodejno izklopili, ker je risala prepočasi.' : v.low ? 'Na tej napravi so se samodejno zmanjšali, ker je risala prepočasi.' : '';
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'V sistemu je vklopljeno zmanjšano gibanje, zato so učinki izklopljeni ne glede na izbiro.' : '';
  const mode = await ui.modal({
    title: 'Učinki',
    html: `<div class="ak-fxset"><p class="mg-small mg-muted">Učinki elementov med dvobojem in 3D odpiranje paketkov. Nastavitev velja samo za to napravo.</p>${[calm, low, note].filter(Boolean).map(t => `<p class="mg-small">${t}</p>`).join('')}
      ${FX_MODES.map(([id, name, text]) => `<button type="button" class="mg-btn ${id === v.mode ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-fxmode="${id}" aria-pressed="${id === v.mode}">${name}<small>${text}</small></button>`).join('')}</div>`,
    actions: [{ label: 'Zapri', value: null }],
    onOpen: (box, close) => box.querySelectorAll('[data-fxmode]').forEach(b => { b.onclick = () => close(b.dataset.fxmode); }),
  });
  if (!mode) return false;
  setFxMode(mode);
  onChange?.(mode);
  return true;
}
