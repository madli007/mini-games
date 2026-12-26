/* VRAŽJA GOSTILNA — tools/vrazja-gostilna-ping.mjs: prednost hosta v skupni mini igri. Vsi štirje igrajo enako dobro po tem, kar vidijo na svoji napravi;
   pošten delež zmag hosta je na pladnju 25 %, v ekipni igri (zamasek) 50 %. Poženi: node tools/vrazja-gostilna-ping.mjs [število iger] [pladenj|zamasek]  (150 iger: manj kot minuta, napaka ±3,5 odstotne točke) */
import { LIVE } from '../games/vrazja-gostilna/engine/tempo.js';
import { world } from '../tests/vrazja-gostilna-net.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Vražja gostilna: prednost hosta');   // napredek v Orodjarni

const N = +process.argv[2] || 150, GAME = process.argv[3] || 'pladenj';
for (const ping of [80, 150]) for (const fair of [0, 0.5, 1]) {
  LIVE.fair = fair;
  let wins = 0, place = 0;
  for (let i = 0; i < N; i++) {
    const W = world({ seed: `ping${i}`, mini: GAME, people: 4, size: 4, rounds: 1, lag: [ping / 2 * 0.8, ping / 2 * 1.2] }), x = W.nodes.get('u0').node.mini;
    while (x.m?.stage !== 'izid') W.tick(x.busy ? 17 : 100);
    if (x.m.places[0] === 1) wins++;
    place += x.m.places[0];
  }
  console.log(`${GAME}, ping ${ping} ms, izravnava ${fair}: host zmaga ${(wins / N * 100).toFixed(0)} %, povprečno mesto ${(place / N).toFixed(2)}`);
}
