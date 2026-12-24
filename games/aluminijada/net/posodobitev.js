/* ALUMINIJADA — posodobitev.js: okno »Igra je bila posodobljena« in osvežitev strani s svežo kodo, ki ohrani sobo. Vzorec: games/vrazja-gostilna/net/update.js. */
export const oknoHTML = () => `<section class="mg-card mg-stack" role="alert"><h2 class="mg-title">Igra je bila posodobljena</h2>
  <p>Naprave v tej sobi nimajo iste različice igre, zato ta tekme ne more odpreti. Osveži stran; v sobo se vrneš sam.</p>
  <p class="mg-muted mg-small">Če se to okno pokaže znova, ima starejšo različico host: osveži naj še on ali pa počakaj na konec tekme.</p>
  <div class="mg-row"><button type="button" class="mg-btn mg-btn--primary" data-s="svez">Osveži in se vrni v sobo</button><button type="button" class="mg-btn mg-btn--ghost" data-s="ven">Zapusti sobo</button></div></section>`;

/** Brskalnik module hrani tudi čez navadno osvežitev, zato jih najprej prenese mimo predpomnilnika (največ 6 s). */
export async function osvezi(koda) {
  try {
    const own = new Set(performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(u)));
    await Promise.race([Promise.allSettled([...own].map(u => fetch(u, { cache: 'reload' }))), new Promise(r => setTimeout(r, 6000))]);
  } catch { /* osvežitev poskusi vseeno */ }
  try { const u = new URL(location.href); u.searchParams.set('room', koda); history.replaceState(null, '', u); } catch { /* naslov ostane */ }
  location.reload();
}
