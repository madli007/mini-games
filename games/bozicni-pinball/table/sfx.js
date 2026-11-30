/* =====================================================================
   BOŽIČNA MIZA — zvočni efekti (vse sintetizirano v kodi, brez datotek)
   sfx(audio, ime, podatki) kliče motor ob vsakem dogodku (engine/app.js); vrne true, če efekt mize
   NADOMESTI efekt motorja, false, če ga le dopolni (ali ga ni).
   zvončki ob kanalih, kraguljčki ob saneh, škripanje snega, »ho ho« (ton, ne glas), ognjemet,
   verige parkljev, odpiranje vratc, kuverta, izbira načina.
   ===================================================================== */

/** kraguljčki: kratki kovinski šumi z visokimi toni */
function jingle(a, n, pan = 0, delay = 0, vol = 0.12) {
  for (let i = 0; i < n; i++) {
    const d = delay + i * 0.045 + Math.random() * 0.02;
    a.hiss(0.08, { vol: vol * 1.4, freq: 7500 + Math.random() * 2000, q: 3, pan, delay: d, rev: 0.25 });
    a.tone(4200 + Math.random() * 900, 0.07, { type: 'sine', vol: vol * 0.4, pan, delay: d, rev: 0.3 });
  }
}
/** »ho ho ho«: nizek, zaobljen ton z vibratom (sintetiziran, ne posnet glas) */
function hoho(a, delay = 0) {
  for (let i = 0; i < 3; i++) {
    a.tone(150 - i * 8, 0.22, { type: 'triangle', vol: 0.2, f2: 110 - i * 6, lp: 700, delay: delay + i * 0.26, rev: 0.4 });
    a.tone(300 - i * 16, 0.18, { type: 'sine', vol: 0.06, f2: 220, delay: delay + i * 0.26, rev: 0.4 });
  }
}
function firework(a, pan = 0, big = false, delay = 0) {
  a.hiss(0.6, { vol: 0.08, freq: 1500, f2: 5000, pan, delay, ftype: 'bandpass' });           // svist rakete
  a.tone(110, big ? 0.9 : 0.5, { type: 'sine', vol: big ? 0.35 : 0.22, f2: 40, delay: delay + 0.5 });   // pok
  a.hiss(big ? 1.2 : 0.7, { vol: big ? 0.4 : 0.25, freq: 900, ftype: 'lowpass', pan, delay: delay + 0.5, rev: 0.5 });
  for (let i = 0; i < (big ? 12 : 6); i++) a.hiss(0.04, { vol: 0.12, freq: 6000, pan: pan + (Math.random() - 0.5) * 0.6, delay: delay + 0.65 + Math.random() * 0.7 });   // prasketanje
}
function chains(a, pan = 0) {
  for (let i = 0; i < 4; i++) a.metal(900 + Math.random() * 500, 0.12, 0.05, pan, 0.2), a.hiss(0.03, { vol: 0.12, freq: 4000, pan, delay: i * 0.06 });
}
function crunch(a, pan = 0) { a.hiss(0.09, { vol: 0.18, freq: 2600, q: 0.5, pan, ftype: 'bandpass' }); a.hiss(0.06, { vol: 0.1, freq: 900, pan, delay: 0.04 }); }

export function sfx(a, name, d) {
  const pan = d.x !== undefined ? a.panX(d.x) : 0;
  switch (name) {
    // dopolnila efektom motorja (false → motor predvaja še svojega)
    case 'lane': a.tone(2093 + (d.i || 0) * 220, 0.35, { type: 'sine', vol: 0.07, pan, rev: 0.5, delay: 0.02 }); return false;   // zvonček
    case 'lanesComplete': jingle(a, 6, 0, 0.05, 0.1); return false;
    case 'sling': crunch(a, pan); return false;
    case 'drop': chains(a, pan); return false;
    case 'orbit': crunch(a, pan); return false;
    case 'standup': a.tone(1568, 0.3, { type: 'sine', vol: 0.06, pan, rev: 0.5 }); return false;
    // lastni efekti mize
    case 'sleighBells': jingle(a, 10, pan, 0, 0.14); return true;
    case 'chains': chains(a, pan); return true;
    case 'firework': firework(a, pan, d.big); return true;
    case 'srecno': for (let i = 0; i < 5; i++) firework(a, (Math.random() - 0.5) * 1.4, true, i * 0.3); hoho(a, 1.6); return true;
    case 'snowball': crunch(a, pan); a.hiss(0.18, { vol: 0.14, freq: 1200, f2: 400, pan }); return true;
    case 'chimney': a.tone(90, 0.5, { type: 'sawtooth', vol: 0.12, f2: 45, lp: 500, pan }); hoho(a, 0.2); return true;
    case 'skorenj': a.arp([784, 988, 1175], 0.05, { type: 'triangle', vol: 0.08, pan }); return true;
    case 'treeLight': a.tone(1046 + (d.n || 0) * 60, 0.25, { type: 'sine', vol: 0.08, rev: 0.5 }); return true;
    case 'treeComplete': a.arp([1046, 1318, 1568, 2093, 2637], 0.07, { type: 'sine', vol: 0.09, rev: 0.6 }); return false;
    case 'select': a.arp([1318, 1568, 2093], 0.06, { type: 'sine', vol: 0.08 }); a.hiss(0.25, { vol: 0.1, freq: 3000, f2: 800 }); return true;   // kuverta
    case 'selectMove': a.tone(1760, 0.06, { type: 'square', vol: 0.05, lp: 3000 }); return true;
    case 'selectDone': jingle(a, 4, 0.5); return true;
    case 'modeStart': hoho(a, 0.1); jingle(a, 6, 0.5, 0.05, 0.1); return true;
    case 'mystery':                                                      // vratca koledarja: škrip + zvonček
      a.tone(220, 0.35, { type: 'sawtooth', vol: 0.05, f2: 330, lp: 900 });
      a.arp([1318, 1568, 1976, 2637], 0.07, { type: 'sine', vol: 0.08, delay: 0.4, rev: 0.5 });
      return true;
    case 'zvoncek': for (let i = 0; i < 4; i++) a.metal(1318, 0.8, 0.07, 0, 0.6), a.tone(2637, 0.6, { type: 'sine', vol: 0.05, delay: i * 0.18, rev: 0.6 }); return true;
    case 'zmesnjava': hoho(a); jingle(a, 14, 0, 0.3, 0.14); return false;
    case 'hurryUp': a.arp([523, 784, 1046, 1568], 0.05, { type: 'square', vol: 0.08, lp: 4000 }); return true;
    case 'veriga': a.arp([1568, 1760, 1976, 2093, 2349, 2637], 0.04, { type: 'sine', vol: 0.08 }); return false;
    case 'kepaLit': crunch(a, 0.6); a.arp([660, 880, 1320], 0.06, { type: 'triangle', vol: 0.08 }); return true;
    case 'extraBall': hoho(a, 0.3); return false;
    case 'multiball': if (d.kind === 'kepanje') { crunch(a, 0); crunch(a, 0.5); } jingle(a, 8, 0, 0.2); return false;
  }
  return false;
}
