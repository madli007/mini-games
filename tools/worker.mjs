// Godotov izvoz je večji od 25 MiB. Oba dela pretoči brez nalaganja celotne igre v pomnilnik.
export default {
  async fetch(zahteva, okolje) {
    const url = new URL(zahteva.url);
    if (url.pathname !== '/games/minigolf3d/engine/index.wasm') return new Response('Ni najdeno', { status: 404 });
    if (!['GET', 'HEAD'].includes(zahteva.method)) return new Response(null, { status: 405 });
    const dela = await Promise.all(['.1', '.2'].map(konec => okolje.DATOTEKE.fetch(url.origin + url.pathname + konec)));
    if (dela.some(del => !del.ok)) return new Response('Minigolf trenutno ni na voljo.', { status: 503 });
    const headers = { 'Content-Type': 'application/wasm', 'Cache-Control': 'no-cache' };
    if (zahteva.method === 'HEAD') return new Response(null, { headers });
    const tok = new TransformStream();
    dela[0].body.pipeTo(tok.writable, { preventClose: true })
      .then(() => dela[1].body.pipeTo(tok.writable)).catch(() => tok.writable.abort());
    return new Response(tok.readable, { headers });
  }
};
