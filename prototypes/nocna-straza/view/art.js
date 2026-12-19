/* Nočna straža (prototip) — začasne SVG lutke in predmeti (100 × 110, stopala pri y = 104). */
const G = '#1a1430';   // obris
const S = `stroke="${G}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

export const ART = {
  /* Klepec: suh, zelen klobuk, dolga palica */
  klepec: `
    <path d="M80 18 L72 102" stroke="${G}" stroke-width="9" stroke-linecap="round"/><path d="M80 18 L72 102" stroke="#b9803f" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M39 80 L37 103 M55 80 L58 103" stroke="${G}" stroke-width="13" stroke-linecap="round"/><path d="M39 80 L37 102 M55 80 L58 102" stroke="#6b4a2c" stroke-width="7" stroke-linecap="round"/>
    <path d="M32 52 Q47 44 62 52 L65 86 Q47 92 29 86 Z" fill="#f3ead2" ${S}/><path d="M32 52 L42 49 L41 87 L29 86 Z M62 52 L53 49 L54 87 L65 86 Z" fill="#4f9d4a" ${S}/>
    <path d="M60 56 Q72 60 75 54" fill="none" stroke="${G}" stroke-width="12" stroke-linecap="round"/><path d="M60 56 Q72 60 75 54" fill="none" stroke="#f3ead2" stroke-width="6" stroke-linecap="round"/><circle cx="76" cy="54" r="5" fill="#f2c091" ${S}/>
    <circle cx="47" cy="34" r="16" fill="#f2c091" ${S}/><circle cx="43" cy="35" r="2.4" fill="${G}"/><circle cx="54" cy="35" r="2.4" fill="${G}"/><path d="M44 42 Q49 46 54 41" fill="none" stroke="${G}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M24 27 Q47 17 70 27 Q60 31 47 31 Q34 31 24 27 Z" fill="#2f6b34" ${S}/><path d="M34 24 Q36 6 48 7 Q60 8 60 24 Z" fill="#3f8a44" ${S}/><path d="M58 14 Q70 4 72 8 Q68 16 59 20 Z" fill="#f5d061" ${S}/>`,
  /* Krpan: širok, brki, cokla */
  krpan: `
    <path d="M36 82 L33 102 M64 82 L67 102" stroke="${G}" stroke-width="19" stroke-linecap="round"/><path d="M36 82 L33 101 M64 82 L67 101" stroke="#3b3550" stroke-width="12" stroke-linecap="round"/>
    <path d="M19 52 Q50 36 81 52 L80 86 Q50 96 20 86 Z" fill="#e9e1cf" ${S}/><path d="M19 52 L38 46 L38 90 L20 86 Z M81 52 L62 46 L62 90 L80 86 Z" fill="#b3402f" ${S}/><path d="M20 78 Q50 88 80 78 L80 86 Q50 96 20 86 Z" fill="#6d4526" ${S}/><rect x="44" y="80" width="12" height="10" rx="2" fill="#f5c542" ${S}/>
    <path d="M22 56 Q10 66 13 78" fill="none" stroke="${G}" stroke-width="17" stroke-linecap="round"/><path d="M22 56 Q10 66 13 78" fill="none" stroke="#e9e1cf" stroke-width="10" stroke-linecap="round"/>
    <path d="M80 56 Q91 58 89 44" fill="none" stroke="${G}" stroke-width="17" stroke-linecap="round"/><path d="M80 56 Q91 58 89 44" fill="none" stroke="#e9e1cf" stroke-width="10" stroke-linecap="round"/>
    <path d="M86 50 L78 14 Q84 4 95 10 L95 49 Z" fill="#c98d4b" ${S}/>
    <circle cx="50" cy="32" r="18" fill="#eeb488" ${S}/><circle cx="44" cy="30" r="2.5" fill="${G}"/><circle cx="57" cy="30" r="2.5" fill="${G}"/><path d="M32 41 Q41 34 50 39 Q59 34 68 41 Q58 48 50 43 Q42 48 32 41 Z" fill="#5b361d" ${S}/>
    <path d="M29 24 Q50 14 71 24 Q68 4 50 4 Q32 4 29 24 Z" fill="#2c2a3c" ${S}/><path d="M26 25 Q50 15 74 25" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round"/>`,
  /* Vila: svetla, dolga obleka in lasje */
  vila: `
    <path d="M34 30 Q18 62 30 88 L44 60 Z M64 30 Q82 60 72 86 L58 60 Z" fill="#ffe69a" ${S}/>
    <path d="M42 48 Q50 44 58 48 L60 64 Q76 92 74 102 Q50 108 26 102 Q26 90 40 64 Z" fill="#e8f7ff" ${S}/><path d="M39 68 Q50 74 61 68 M34 84 Q50 92 68 84" fill="none" stroke="#8fd0f5" stroke-width="4" stroke-linecap="round"/>
    <path d="M42 52 Q28 58 20 48 M58 52 Q74 56 82 42" fill="none" stroke="${G}" stroke-width="10" stroke-linecap="round"/><path d="M42 52 Q28 58 20 48 M58 52 Q74 56 82 42" fill="none" stroke="#fbe0cb" stroke-width="5" stroke-linecap="round"/>
    <circle cx="50" cy="30" r="16" fill="#fbe0cb" ${S}/><path d="M33 32 Q32 10 50 10 Q68 10 67 32 Q60 20 50 22 Q40 20 33 32 Z" fill="#ffe69a" ${S}/>
    <circle cx="44" cy="32" r="2.4" fill="#2c5d8f"/><circle cx="56" cy="32" r="2.4" fill="#2c5d8f"/><path d="M46 39 Q50 42 54 39" fill="none" stroke="${G}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M36 16 L42 10 L46 14 L50 6 L54 14 L58 10 L64 16" fill="none" stroke="#8ff0c8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="84" cy="38" r="6" fill="#c8fff0" opacity=".95"/><circle cx="84" cy="38" r="10" fill="#c8fff0" opacity=".3"/>`,
  /* Vedomec: prosojen duh s kremplji */
  vedomec: `
    <path d="M50 10 Q80 12 80 48 L82 98 Q74 88 66 99 Q58 88 50 99 Q42 88 34 99 Q26 88 18 98 L20 48 Q20 12 50 10 Z" fill="#8fe3d2" fill-opacity=".72" stroke="#163f46" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M30 24 Q50 14 68 26" fill="none" stroke="#e4fff8" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="39" cy="42" rx="7" ry="9" fill="#10282f"/><ellipse cx="61" cy="42" rx="7" ry="9" fill="#10282f"/><circle cx="41" cy="43" r="3" fill="#fff36b"/><circle cx="63" cy="43" r="3" fill="#fff36b"/>
    <path d="M36 60 Q50 72 64 60 Q50 64 36 60 Z" fill="#10282f"/><path d="M42 62 l3 5 l3 -4 M53 63 l3 4 l3 -5" fill="#fff"/>
    <path d="M18 58 Q4 60 6 74 M6 74 l-4 6 M7 75 l1 8 M9 73 l6 6 M82 58 Q96 60 94 74 M94 74 l4 6 M93 75 l-1 8 M91 73 l-6 6" fill="none" stroke="#163f46" stroke-width="4.5" stroke-linecap="round"/>`,
  /* Mora: temno ogrinjalo, vijoličen žar */
  mora: `
    <path d="M50 6 Q72 16 72 42 Q88 70 84 104 Q68 98 50 104 Q32 98 16 104 Q12 70 28 42 Q28 16 50 6 Z" fill="#33204f" stroke="#0e0718" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M50 14 Q64 24 63 42 Q50 54 37 42 Q36 24 50 14 Z" fill="#0c0614"/><path d="M41 34 l8 4 l-8 2 Z M59 34 l-8 4 l8 2 Z" fill="#ff5fd0"/>
    <path d="M30 56 Q50 68 70 56 M26 74 Q34 90 30 100 M74 74 Q66 90 70 100" fill="none" stroke="#5b3c88" stroke-width="4" stroke-linecap="round"/>
    <circle cx="50" cy="72" r="13" fill="#ff5fd0" opacity=".28"/><circle cx="50" cy="72" r="7.5" fill="#ff8fe2" ${S}/><path d="M34 70 Q42 66 44 72 M66 70 Q58 66 56 72" fill="none" stroke="#b9a5d6" stroke-width="5" stroke-linecap="round"/>`,
  /* Volkodlak: velik, zgrbljen, rdeče oči */
  volkodlak: `
    <path d="M30 78 L24 102 M66 80 L72 102" stroke="#1a1218" stroke-width="20" stroke-linecap="round"/><path d="M30 78 L24 101 M66 80 L72 101" stroke="#5d5468" stroke-width="13" stroke-linecap="round"/>
    <path d="M10 60 Q16 28 48 30 Q84 30 90 60 Q90 88 68 92 Q46 97 26 90 Q8 82 10 60 Z" fill="#6d6379" stroke="#1a1218" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M18 46 l-8 -5 l11 -5 l-3 -10 l12 5 l3 -11 l9 9 l8 -9 l5 10" fill="#6d6379" stroke="#1a1218" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M12 62 Q2 78 8 92 M88 62 Q98 78 92 92" stroke="#1a1218" stroke-width="18" stroke-linecap="round" fill="none"/><path d="M12 62 Q2 78 8 91 M88 62 Q98 78 92 91" stroke="#5d5468" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="M3 95 l-1 7 M8 96 l1 7 M13 94 l3 6 M97 95 l1 7 M92 96 l-1 7 M87 94 l-3 6" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M34 40 L32 14 L46 26 L58 26 L72 14 L70 42 Q72 60 52 70 Q32 60 34 40 Z" fill="#8a7f98" stroke="#1a1218" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M40 40 l10 5 l-10 3 Z M64 40 l-10 5 l10 3 Z" fill="#ff4a3d"/><path d="M42 54 Q52 50 62 54 Q60 67 52 68 Q44 67 42 54 Z" fill="#2a1a20"/><path d="M44 55 l3 6 l3 -6 M54 55 l3 6 l3 -6" fill="#fff"/><ellipse cx="52" cy="51" rx="5" ry="3.4" fill="#1a1218"/>`,
  rock: `
    <path d="M10 98 Q4 70 22 54 Q30 28 54 32 Q78 32 84 58 Q98 74 92 98 Q50 110 10 98 Z" fill="#7d849c" stroke="#1d2136" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M22 56 Q34 34 54 36 Q66 38 70 50 Q50 46 40 62 Q30 60 22 56 Z" fill="#b4bcd2"/><path d="M58 58 L66 74 L60 88 M34 74 L42 84" fill="none" stroke="#4c536d" stroke-width="3.5" stroke-linecap="round"/><path d="M12 92 Q20 82 30 94 M72 95 Q80 84 90 92" fill="none" stroke="#4f8a55" stroke-width="6" stroke-linecap="round"/>`,
  barrel: `
    <path d="M24 36 Q14 68 24 98 Q50 108 76 98 Q86 68 76 36 Z" fill="#b5532c" stroke="#2a130b" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="50" cy="36" rx="26" ry="9" fill="#d97b45" stroke="#2a130b" stroke-width="3.5"/>
    <path d="M19 54 Q50 66 81 54 M19 82 Q50 94 81 82" fill="none" stroke="#3a3f52" stroke-width="6"/>
    <path d="M50 60 Q62 70 57 78 Q54 84 50 84 Q44 84 42 78 Q41 72 46 70 Q50 66 50 60 Z" fill="#ffd23f" stroke="#2a130b" stroke-width="2.5"/><path d="M54 34 Q58 22 68 22" fill="none" stroke="#f3e3c0" stroke-width="4" stroke-linecap="round"/><circle cx="70" cy="21" r="5" fill="#ffb02e"/><circle cx="70" cy="21" r="2.4" fill="#fff6c9"/>`,
  logs: `
    <g stroke="#2a180c" stroke-width="3.5"><rect x="8" y="76" width="84" height="24" rx="12" fill="#94602f"/><rect x="14" y="56" width="74" height="22" rx="11" fill="#a86e38"/><rect x="24" y="37" width="56" height="20" rx="10" fill="#bb7f45"/>
    <circle cx="20" cy="88" r="11" fill="#e3b87b"/><circle cx="25" cy="67" r="10" fill="#e3b87b"/><circle cx="34" cy="47" r="9.5" fill="#e3b87b"/></g>
    <g fill="none" stroke="#94602f" stroke-width="2"><circle cx="20" cy="88" r="5"/><circle cx="25" cy="67" r="4.5"/><circle cx="34" cy="47" r="4"/></g><path d="M40 86 H78 M44 66 H74 M50 46 H70" stroke="#6b4120" stroke-width="2.5" stroke-linecap="round"/>`,
  log: `<g stroke="#2a180c" stroke-width="5"><rect x="4" y="38" width="92" height="36" rx="18" fill="#a86e38"/><circle cx="22" cy="56" r="16" fill="#e3b87b"/></g><circle cx="22" cy="56" r="7" fill="none" stroke="#94602f" stroke-width="3"/>`,
};

export const svg = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110" width="300" height="330">${ART[k]}</svg>`;
export const dataUrl = k => `data:image/svg+xml,${encodeURIComponent(svg(k))}`;

/** Naloži vse lutke kot slike. */
export async function loadArt() {
  const out = {};
  await Promise.all(Object.keys(ART).map(k => new Promise(done => {
    const im = new Image();
    im.onload = () => { out[k] = im; done(); };
    im.onerror = () => done();
    im.src = dataUrl(k);
  })));
  return out;
}
