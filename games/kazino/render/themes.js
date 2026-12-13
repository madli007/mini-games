/* =====================================================================
   KAZINO — teme avtomatov: lastna vektorska grafika simbolov (100 × 100).
   THEMES[id] = { symbols: [svg …] po vrstnem redu cfg.symbols, tall: svg
   razširjenega wilda (100 × 300), lines: barve linij, neobvezno art: id
   kompleta AI slik (render/art.js), artOver / artTall: napisi čez slike }
   ===================================================================== */

const gold = 'url(#kzGold)';

/** Skupni prelivi (vstavi se enkrat na stran). */
export const DEFS = `
<linearGradient id="kzGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc531"/><stop offset="1" stop-color="#b86d00"/></linearGradient>
<linearGradient id="kzSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ed6ff"/><stop offset="1" stop-color="#2d6fd2"/></linearGradient>
<linearGradient id="kzRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#b3122f"/></linearGradient>
<linearGradient id="kzBrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99a5b"/><stop offset="1" stop-color="#7a4319"/></linearGradient>
<linearGradient id="kzNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1a66"/><stop offset=".6" stop-color="#7a3fa8"/><stop offset="1" stop-color="#ff9d4d"/></linearGradient>
<radialGradient id="kzGlow"><stop offset="0" stop-color="#fff6c2" stop-opacity=".95"/><stop offset="1" stop-color="#ffc531" stop-opacity="0"/></radialGradient>`;

const petals = Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 50 50)" d="M50 46 C40 34 42 16 50 8 C58 16 60 34 50 46Z" fill="#fff" stroke="#b9c7d8" stroke-width="1.5"/>`).join('');

const planika = `<circle cx="50" cy="50" r="30" fill="#3f7d4e" opacity=".55"/>${petals}
${[[50, 50], [42, 45], [58, 45], [43, 57], [57, 57]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffd23f" stroke="#a87a00" stroke-width="1.5"/>`).join('')}`;

const srce = `<path d="M50 90 C14 62 8 44 14 30 C22 13 42 14 50 30 C58 14 78 13 86 30 C92 44 86 62 50 90Z" fill="url(#kzRed)" stroke="#7a0a1e" stroke-width="3"/>
<path d="M50 80 C24 59 18 45 22 35 C28 24 42 25 50 40 C58 25 72 24 78 35 C82 45 76 59 50 80Z" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>
<circle cx="50" cy="52" r="7" fill="#ffd23f"/>${[0, 72, 144, 216, 288].map(a => `<circle transform="rotate(${a} 50 52)" cx="50" cy="40" r="5.5" fill="#fff"/>`).join('')}`;

const potica = `<ellipse cx="50" cy="62" rx="42" ry="24" fill="#5b2f10"/><path d="M8 56 C8 30 92 30 92 56 C92 76 8 76 8 56Z" fill="url(#kzBrown)" stroke="#4a230a" stroke-width="3"/>
<ellipse cx="50" cy="46" rx="18" ry="8" fill="#4a230a"/><path d="M26 66 q8 -10 16 0 t16 0 t16 0" fill="none" stroke="#f7e2b8" stroke-width="4" stroke-linecap="round"/>
${[[22, 48], [36, 36], [64, 36], [78, 48], [50, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}`;

const klobasa = `<path d="M18 34 C20 78 72 90 84 46" fill="none" stroke="#5e1a0c" stroke-width="27" stroke-linecap="round"/><path d="M18 34 C20 78 72 90 84 46" fill="none" stroke="#c4502c" stroke-width="21" stroke-linecap="round"/>
<path d="M17 32 C20 68 66 80 80 45" fill="none" stroke="#f0926a" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M14 24 L8 10 M84 34 L92 20" stroke="#e9d3a0" stroke-width="5" stroke-linecap="round"/>
<path d="M34 60 l6 -8 M50 68 l3 -10 M66 63 l-2 -9" stroke="#7d2a14" stroke-width="3" stroke-linecap="round"/>`;

const kozolec = `<rect x="6" y="74" width="88" height="14" rx="4" fill="#4f9a3c"/><path d="M4 34 L50 10 L96 34 Z" fill="#8d4a1c" stroke="#4a230a" stroke-width="3" stroke-linejoin="round"/>
${[14, 48, 82].map(x => `<rect x="${x - 3}" y="32" width="7" height="50" fill="#6d3a15"/>`).join('')}
${[40, 52, 64].map(y => `<rect x="12" y="${y}" width="74" height="4" fill="#a86a33"/>`).join('')}
${[40, 52, 64].map(y => `<path d="M20 ${y} h24 l-2 11 h-20z M54 ${y} h24 l-2 11 h-20z" fill="#ffd866" stroke="#c08a12" stroke-width="1"/>`).join('')}`;

const triglav = `<circle cx="50" cy="50" r="44" fill="url(#kzSky)"/><path d="M6 60 L28 34 L38 44 L50 14 L63 42 L72 32 L94 60 A44 44 0 0 1 6 60Z" fill="#5d6b86" stroke="#333f57" stroke-width="2" stroke-linejoin="round"/>
<path d="M50 14 L41 36 L47 33 L51 40 L56 33 L60 36Z M28 34 L22 42 L28 41 L33 44 L33 39Z M72 32 L66 41 L72 39 L79 42Z" fill="#fff"/><path d="M8 66 Q30 56 50 68 T92 66 A44 44 0 0 1 8 66Z" fill="#2f6f45"/>`;

const zlatnik = `<circle cx="50" cy="50" r="42" fill="${gold}" stroke="#8a5200" stroke-width="3"/><circle cx="50" cy="50" r="33" fill="none" stroke="#8a5200" stroke-width="2.5" stroke-dasharray="3 4"/>
<path d="M50 24 L57 42 L76 43 L61 55 L66 74 L50 63 L34 74 L39 55 L24 43 L43 42Z" fill="#fff3b0" stroke="#a86a00" stroke-width="2.5" stroke-linejoin="round"/>`;

/** Kozlova glava z zlatimi rogovi (središče 50,54). */
const goat = `<path d="M40 38 C28 30 18 16 26 4 C30 20 40 24 48 34Z M60 38 C72 30 82 16 74 4 C70 20 60 24 52 34Z" fill="${gold}" stroke="#8a5200" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M31 46 L14 40 L24 54Z M69 46 L86 40 L76 54Z" fill="#e8d9c0" stroke="#7c6646" stroke-width="2"/>
<path d="M50 32 C34 32 29 44 33 56 C36 68 41 82 50 84 C59 82 64 68 67 56 C71 44 66 32 50 32Z" fill="#fffaf0" stroke="#7c6646" stroke-width="2.5"/>
<circle cx="41" cy="52" r="4" fill="#23314f"/><circle cx="59" cy="52" r="4" fill="#23314f"/><circle cx="42.3" cy="50.7" r="1.3" fill="#fff"/><circle cx="60.3" cy="50.7" r="1.3" fill="#fff"/>
<path d="M45 72 q5 5 10 0" fill="none" stroke="#7c6646" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="50" cy="68" rx="4.5" ry="3" fill="#c98"/><path d="M46 84 L50 95 L54 84Z" fill="#e8d9c0"/>`;

const label = (t, y, w = 64) => `<rect x="${50 - w / 2}" y="${y}" width="${w}" height="17" rx="5" fill="#7a1030" stroke="#ffd23f" stroke-width="2"/><text x="50" y="${y + 13}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="13" fill="#ffe9a0">${t}</text>`;

const zlatorog = `<rect x="4" y="4" width="92" height="92" rx="14" fill="url(#kzNight)"/><circle cx="50" cy="48" r="46" fill="url(#kzGlow)"/>${goat}${label('WILD', 78, 52)}`;

const rog = `<circle cx="50" cy="48" r="46" fill="url(#kzGlow)"/><path d="M14 24 C18 62 46 84 82 70 C90 66 92 56 84 52 C62 58 40 46 30 20 C26 14 14 14 14 24Z" fill="${gold}" stroke="#8a5200" stroke-width="3" stroke-linejoin="round"/>
<path d="M24 46 q8 -5 12 -12 M38 63 q8 -5 12 -12 M56 72 q6 -6 8 -16" fill="none" stroke="#8a5200" stroke-width="3"/><ellipse cx="85" cy="61" rx="7" ry="11" transform="rotate(20 85 61)" fill="#7a4a00"/>
${label('BONUS', 78, 60)}`;

const skrinja = `<path d="M12 44 C12 18 88 18 88 44Z" fill="url(#kzBrown)" stroke="#4a230a" stroke-width="3"/><rect x="12" y="44" width="76" height="42" rx="4" fill="url(#kzBrown)" stroke="#4a230a" stroke-width="3"/><rect x="42" y="38" width="16" height="20" rx="3" fill="${gold}" stroke="#8a5200" stroke-width="2"/>`;

const tall = `<rect x="3" y="3" width="94" height="294" rx="14" fill="url(#kzNight)" stroke="${gold}" stroke-width="5"/>
<circle cx="50" cy="90" r="70" fill="url(#kzGlow)"/><path d="M3 250 L30 190 L46 215 L62 170 L97 245 L97 283 A14 14 0 0 1 83 297 L17 297 A14 14 0 0 1 3 283Z" fill="#3b2a6b"/><path d="M62 170 L55 190 L62 186 L69 190Z M30 190 L25 202 L31 199 L35 201Z" fill="#fff" opacity=".8"/>
<path d="M36 128 C30 160 28 190 34 215 L34 270 L42 270 L45 225 L56 225 L59 270 L67 270 L67 215 C72 190 70 160 64 128Z" fill="#fff6e6" stroke="#7c6646" stroke-width="2.5"/><path d="M33 268 h10 v8 h-10z M58 268 h10 v8 h-10z" fill="${gold}"/>
<g transform="translate(0 46)">${goat}</g>${label('WILD', 18, 60)}`;

/** Napisi in okvir čez AI slike (render/art.js): slike so brez besedila. */
const artOver = {
  zlatorog: label('WILD', 78, 52),
  rog: label('BONUS', 78, 60),
};
const artTall = `<rect x="3" y="3" width="94" height="294" rx="14" fill="none" stroke="${gold}" stroke-width="5"/>${label('WILD', 18, 60)}`;

export const THEMES = {
  zlatorog: {
    symbols: [planika, srce, potica, klobasa, kozolec, triglav, zlatnik, zlatorog, rog, skrinja],
    tall,
    art: 'zlatorog',          // render/art.js (AI slike; brez njih ostane SVG zgoraj)
    artOver,
    artTall,
    lines: ['#ffd23f', '#4de1ff', '#ff4fd8', '#39ff88', '#ff8a1f', '#a78bfa', '#ff6b6b', '#7dffea'],
  },
};
