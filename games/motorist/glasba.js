/* =====================================================================
   MOTORIST — glasba.js: katera posneta skladba igra na progi (tudi v urejevalniku). Vsaka tema ima svojo.
   ===================================================================== */
export const SKLADBE = { kamnolom: 'kamnolom', gozd: 'gozd', gradbisce: 'gradbisce', tovarna: 'tovarna', zima: 'zima', neon: 'neon' };
/** Neznana tema dobi kamnolom, enako kot videz (themes.js, lookOf). */
export const skladbaZa = T => (Object.hasOwn(SKLADBE, T?.theme) ? SKLADBE[T.theme] : SKLADBE.kamnolom);
