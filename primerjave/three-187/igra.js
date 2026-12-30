/* Skupno za prizore iger, ki tečejo s krmiljeno uro (ura.js): prizor ima url, po potrebi klike in pogoj, pri katerem se posname. */
export const pocakaj = ms => new Promise(r => setTimeout(r, ms));
export const sestavi = (mapa, seznam) => ({
  PRIZORI: seznam,
  url: (p, kakovost) => `games/${mapa}/${p.stran || 'index.html'}?gost=1&ura=1&${p.q}${kakovost && !/[&?]q=/.test('&' + p.q) ? '&q=' + kakovost : ''}${p.ratio ? '&ratio=' + p.ratio : ''}${p.ls ? '&ls=' + encodeURIComponent(JSON.stringify(p.ls)) : ''}`,
  pripravljen: w => { if (w.__ura) w.__ura.korak(3); return !!w.__ura && w.document.readyState === 'complete'; },
  async postavi(w, p) {
    const U = w.__ura, do_ = async (f, kaj) => { for (let k = 0; !f(); k++) { if (k > 900) throw Error(`${p.id}: ${kaj}`); await U.korak(2); await pocakaj(4); } };
    for (const klik of p.klik || []) { const najdi = () => typeof klik === 'function' ? klik(w) : w.document.querySelector(klik); await do_(najdi, 'ni gumba ' + klik); await U.korak(10); najdi().click(); }
    await do_(() => p.je(w), 'igra se ni začela'); await pocakaj(800);   // modeli in slike pridejo z omrežja
    U.seme(777); U.miruje = false;
    for (let k = 0; !p.cas(w); k++) { if (k > 9000) throw Error(p.id + ': prizor ni dosežen'); await U.korak(1); }
    await pocakaj(300); U.slicica();
    const velika = U.platna.filter(x => x.c.isConnected && x.c.width > 60).sort((a, b) => b.c.width * b.c.height - a.c.width * a.c.height)[0] || U.platna.at(-1);
    return { canvas: velika.c, gl: velika.g, narisi: U.slicica, opis: { podpis: p.podpis || '', stanje: p.opis?.(w), napake: [...new Set(U.napake)].slice(0, 8) } };
  },
});
/** Pogoj »n sličic po začetku«. */
export const po = n => { let k = 0, okno = null; return w => { if (w !== okno) { okno = w; k = 0; } return ++k > n; }; };
