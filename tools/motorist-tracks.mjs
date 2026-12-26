/* =====================================================================
   Generator prog Motorista (brez npm odvisnosti; potrebuje internet za Planck s CDN).
     node tools/motorist-tracks.mjs               → zgradi manjkajoče proge, poišče vožnjo bota, zapiše JSON, index in SQL
     node tools/motorist-tracks.mjs --check       → samo predvaja shranjene posnetke vnosov (route)
     node tools/motorist-tracks.mjs --rebuild     → znova izračuna tudi že zgrajene proge (samo ob spremembi fizike!)
     node tools/motorist-tracks.mjs --daily       → nabor preverjenih dnevnih prog (tracks/daily.json)
     node tools/motorist-tracks.mjs --only=03     → le proge, katerih id se začne s tem
     node tools/motorist-tracks.mjs --random=200  → generator naključnih prog (200 na težavnost): uspeh, poskusi in čas
                                                    (--len=kratka|srednja|dolga, --diff=N, --v za vsako progo)
   ===================================================================== */
import { readFile, writeFile } from 'node:fs/promises';
import { planckNode } from '../tests/planck-node.mjs';
import { Builder } from '../games/motorist/builder.js';
import { validateTrack, encodeRoute } from '../games/motorist/track.js';
import { replayRoute } from '../games/motorist/autopilot.js';
import { search as searchHints } from '../games/motorist/search.js';
import { medalsFromDev } from '../games/motorist/rules.js';
import { hashString, rng as rngU } from '../shared/util.js';
import { randomSeed, DIFFS } from '../games/motorist/generate.js';
import { generateChecked } from '../games/motorist/gen-verify.js';
import { existsSync } from 'node:fs';
import { buildFromSeed, trackSum } from '../games/motorist/daily.js';
import { PHYS_VERSION, defaults } from '../games/motorist/config.js';
import { ForkTracker } from '../games/motorist/forks.js';
import { opravilo } from './lib/napredek.mjs';

opravilo('simulacija', 'Motorist: proge');   // napredek v Orodjarni

const ROOT = new URL('../', import.meta.url), OUT = new URL('games/motorist/tracks/', ROOT);
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const REBUILD = process.argv.includes('--rebuild');   // brez tega se že zgrajene proge (časi, medalje, ghosti) ne spremenijo
const CHECK = process.argv.includes('--check');
const SETS = [{ n: 1, name: 'Lahke' }, { n: 2, name: 'Srednje' }, { n: 3, name: 'Težke' }, { n: 4, name: 'Ekstremne' }, { n: 5, name: 'Razcepi', after: 2 }];
// malo slabša fizika (šibkejši motor, slabši oprijem, večja teža): dnevne proge in vsaka pot razcepa
const WEAK = () => ({ engine: defaults().engine * 0.94, grip: defaults().grip * 0.95, gravity: defaults().gravity * 1.03 });

/* ============================================================ PROGE */
const DEFS = [];
const def = (id, name, set, theme, desc, fn) => DEFS.push({ id, name, set, theme, desc, fn });

def('01-kamnolom', 'Kamnolom', 1, 'kamnolom', 'Široki valovi, prva stopnica in prvi skok.', b => {
  b.flat(14).hill(14, 1.6).flat(10).hill(12, 1.2).flat(6).waves(3, 7, 0.6).cp();
  b.ramp(10, 14).flat(6).ease(10, -2).flat(10).step(0.4).flat(10).step(-0.4).flat(4).cp();
  b.flat(6).jump(6, 1.4, 3.5, 0.4).flat(12).ease(12, 2).flat(6).step(0.4).flat(12).cp();
  b.hill(16, 2.6).flat(6).ramp(8, 18).flat(6).step(-0.8).flat(16);
});
def('02-hlodi', 'Hlodi', 1, 'gozd', 'Gozdna pot čez hlode in mehke grbine.', b => {
  b.flat(12).log(0.22, true).flat(9).log(0.28, true).flat(8).hill(12, 1.4).flat(6).log(0.3).flat(12).cp();
  b.ease(12, 2.4).flat(8).log(0.3, true).flat(7).log(0.3, true).flat(8).ease(10, -1.6).flat(6).cp();
  b.waves(4, 6, 0.7).flat(8).jump(6, 1.3, 4, 0.2).flat(14).log(0.35).flat(12).cp();
  b.ramp(8, 20).flat(8).log(0.32, true).flat(8).step(-0.7).flat(10);
});
def('03-gradbisce', 'Gradbišče', 1, 'gradbisce', 'Palete, cevi in gugalnica pod žerjavom.', b => {
  b.flat(12).crate(0.6, 0.35, 15).flat(8).block(3, 0.3).flat(8).wedge(3, 0.7).flat(10).cp();
  b.seesaw(6, 0.8).flat(12).log(0.3, true).flat(8).step(0.5).flat(10).step(0.4).flat(8).cp();
  b.bridge(7).flat(12).ease(8, 1.5).flat(8).jump(6, 1.2, 4).flat(14).cp();
  b.crate(0.7, 0.4, 18).flat(6).crate(0.7, 0.4, 18).flat(8).step(-1).flat(10).block(2.4, 0.45).flat(12);
});
def('04-zamrznjeno', 'Zamrznjeno jezero', 1, 'zima', 'Led ne odpušča naglih potez.', b => {
  b.flat(10).ice(16).flat(8).hill(12, 1.2).flat(4).ice(14).flat(6).cp();
  b.ease(12, 2.5).flat(5).ice(10).flat(5).ease(12, -2.5).flat(8).jump(6, 1.2, 3.5).flat(14).cp();
  b.flat(4).step(0.4).flat(5).ice(12).flat(5).step(0.4).flat(8).waves(3, 7, 0.6).cp();
  b.ramp(8, 16).flat(4).ice(10).flat(6).step(-1).flat(12);
});
def('05-tovarna', 'Aluminijasta tovarna', 1, 'tovarna', 'Valjarna: tekoči trakovi, profili in žerjav.', b => {
  b.flat(10).belt(14, 3).flat(6).log(0.24, true).flat(3).log(0.24, true).flat(8).belt(12, -3).flat(6).cp();
  b.step(0.4).flat(8).step(0.4).flat(8).lift(5, 2.4, 9).flat(12).cp();
  b.belt(12, 3).flat(4).jump(6, 1.2, 4.5, 0).flat(14).bridge(6).flat(10).cp();
  b.block(3, 0.5).flat(10).belt(14, -3).flat(8).step(-1.2).flat(14);
});
def('06-stara-skala', 'Stara skala', 2, 'kamnolom', 'Stopnice v živi skali in strmina na vrh.', b => {
  b.flat(12).step(0.6).flat(10).step(0.6).flat(10).hill(12, 2).flat(5).cp();
  b.ramp(9, 30).flat(8).step(-1).flat(12).step(0.8).flat(10).waves(3, 5, 0.8).flat(4).cp();
  b.jump(6, 1.6, 5.5, 0.5, 10).flat(14).log(0.4, true).flat(10).step(0.7).flat(12).cp();
  b.ramp(7, 33).flat(8).ease(10, -2).flat(8).jump(5, 1.4, 5, -0.4, 10).flat(14).step(1).flat(14);
});
def('07-viharni-gozd', 'Viharni gozd', 2, 'gozd', 'Podrta drevesa, brvi in kotaleči se hlodi.', b => {
  b.flat(12).log(0.38, true).flat(6).log(0.34).flat(12).bridge(8).flat(10).cp();
  b.ease(12, 3).flat(6).log(0.4).flat(12).step(0.6).flat(9).bridge(9, { n: 9 }).flat(10).cp();
  b.waves(4, 5, 0.8).flat(8).jump(6, 1.5, 5, 0.6, 10).flat(14).log(0.3, true).flat(5).log(0.36, true).flat(8).cp();
  b.seesaw(7, 1).flat(12).ramp(8, 28).flat(8).step(-1.2).flat(10).log(0.42, true).flat(12);
});
def('08-visoka-gradnja', 'Visoka gradnja', 2, 'gradbisce', 'Odri, dvigala in sodi, ki jih ni pametno zbuditi.', b => {
  b.flat(12).block(3, 0.6).flat(12).lift(5, 3, 9).flat(12).cp();
  b.leap(2).island(9).leap(1.5, 0.15).island(9).leap(1.5, 0.15).flat(10).seesaw(6, 0.9).flat(12).cp();
  b.flat(6).crate(0.8, 0.5, 20).flat(8).step(0.7).flat(10).jump(6, 1.4, 5, 0, 10);
  b.barrel(-2.6, -3).flat(14).cp();
  b.bridge(8).flat(18).ferry(9, 4.5, 10).flat(12).step(-1.4).flat(12).step(0.8).flat(14);
});
def('09-ledeni-greben', 'Ledeni greben', 2, 'zima', 'Zaleden greben, previsi in dolg skok v dolino.', b => {
  b.flat(12).ice(8).flat(5).ramp(8, 22).flat(6).ice(8).flat(6).cp();
  b.step(0.6).flat(10).jump(6, 1.4, 5, 0.3, 10).flat(12).ice(10).flat(5).hill(12, 2).flat(5).cp();
  b.leap(1.8).island(8, 1).leap(1.7, 0.15).island(8, 1).leap(1.7, 0.15).flat(10).log(0.36, true).flat(10).cp();
  b.ramp(6, 32).flat(8).ice(6).flat(5).jump(6, 1, 7, -2.5, 10).flat(16).waves(3, 6, 0.7).flat(10);
});
def('10-neonska-noc', 'Neonska noč', 2, 'neon', 'Strehe mesta, trakovi v luči in zadnji veliki skok.', b => {
  b.flat(12).belt(10, 4).flat(4).jump(6, 1.5, 5.5, 0.3, 10).flat(14).step(0.7).flat(10).cp();
  b.leap(2).island(8, 0.5).leap(1.8, 0.15).island(8, 0.5).leap(1.8, -0.4).flat(8).belt(10, -4).flat(6).cp();
  b.lift(5, 3.2, 9).flat(12).seesaw(6, 0.9).flat(12).bridge(8).flat(10).cp();
  b.ramp(7, 34).flat(8).step(-1.5).flat(12).waves(3, 5, 0.8).flat(6).step(0.9).flat(12).jump(6, 1.8, 8, -0.6, 12).flat(16);
});

// sklop 3: težke
def('11-kamnite-stopnice', 'Kamnite stopnice', 3, 'kamnolom', 'Doskoki na ozke police in stopnice brez zaleta.', b => {
  b.flat(12).step(0.8).flat(9).step(0.8).flat(9).step(0.7).flat(10).hill(12, 2.2).flat(5).cp();
  b.jump(6, 1.6, 5, 0.8, 10).flat(12).leap(2, 0.15).island(8).leap(2, 0.15).island(8).leap(2, 0.15).flat(10).cp();
  b.ramp(8, 32).flat(8).step(-1.4).flat(12).step(1).flat(12).log(0.4, true).flat(10).cp();
  b.jump(6, 1.6, 6, 0.2, 10).flat(14).waves(4, 5, 0.9).flat(6).step(0.9).flat(12).cp();
  b.ramp(6, 34).flat(8).ease(10, -2.4).flat(8).jump(6, 1.8, 7, -0.4, 11).flat(16);
});
def('12-trhle-brvi', 'Trhle brvi', 3, 'gozd', 'Mostovi, ki se podrejo za tabo. Ne ustavljaj se.', b => {
  b.flat(12).bridge(8, { delay: 0.4 }).flat(8).bridge(8, { delay: 0.4 }).flat(10).log(0.36, true).flat(12).cp();
  b.ease(12, 3).flat(10).bridge(8, { n: 8, delay: 0.5 }).flat(8).step(0.7).flat(10).cp();
  b.flat(4).bridge(7, { delay: 0.45 }).flat(8).leap(1.8).island(8).leap(1.8).flat(8).bridge(7, { delay: 0.35 }).flat(10).log(0.42, true).flat(12).cp();
  b.jump(6, 1.5, 5.5, 0.4, 10).flat(16).bridge(8, { n: 8, delay: 0.5 }).flat(8).seesaw(6, 0.9).flat(12).cp();
  b.waves(4, 5, 0.8).flat(6).bridge(8, { delay: 0.3 }).flat(8).step(-1.2).flat(10).log(0.4, true).flat(10).step(0.8).flat(12);
});
def('13-pod-zerjavi', 'Pod žerjavi', 3, 'gradbisce', 'Tri dvigala, ozki odri in malo potrpljenja.', b => {
  b.flat(12).lift(5, 3, 9).flat(10).seesaw(6, 0.9).flat(10).step(0.6).flat(10).cp();
  b.leap(2).island(8).leap(1.8, 0.15).island(8).leap(1.8, 0.15).flat(10).lift(5, 3.5, 9).flat(12).cp();
  b.jump(6, 1.5, 5.5, 0, 10).flat(14).block(3, 0.7).flat(12).bridge(8).flat(10).cp();
  b.ferry(9, 4.5, 10).flat(12).step(-1.5).flat(12).step(0.9).flat(12).seesaw(7, 1).flat(12).cp();
  b.step(-1.4).flat(12).lift(5, 2.5, 9).flat(12).crate(0.6, 0.35, 15).flat(14).jump(6, 1.4, 4.5, 0, 10).flat(16);
});
def('14-smodnisnica', 'Smodnišnica', 3, 'tovarna', 'Sodi v jamah. Preskoči jih ali poleti z njimi.', b => {
  b.flat(12).belt(10, 3).flat(6).jump(5, 1.1, 0.01).pit(3.4, 1.8, 2).flat(14).log(0.3, true).flat(10).cp();
  b.jump(5, 1.2, 0.01).pit(4, 1.8, 2).flat(14).step(0.6).flat(10).jump(5, 1.2, 0.01).pit(4, 1.8, 3).flat(14).cp();
  b.lift(5, 3, 9).flat(10).belt(10, -4).flat(8).bridge(7).flat(10).cp();
  b.jump(6, 1.5, 0.01, 0, 10).pit(5, 2, 3).flat(14).step(0.8).flat(12).block(3, 0.6).flat(12).cp();
  b.belt(12, 4).flat(4).jump(6, 1.5, 0.01, 0, 10).pit(5.5, 2.2, 4).flat(14).step(-1.4).flat(12).log(0.38, true).flat(12);
});
def('15-ledeni-slap', 'Ledeni slap', 3, 'zima', 'Zaledene strmine, police in dolgi doskoki.', b => {
  b.flat(12).ice(12).flat(4).ramp(8, 24).flat(6).ice(8).flat(6).cp();
  b.leap(2).island(8, 1).leap(2, 0.15).island(8, 1).leap(2, 0.15).flat(8).ice(8).flat(6).step(0.7).flat(10).cp();
  b.jump(6, 1.5, 6, 0.2, 10).flat(10).ice(10).flat(6).log(0.36, true).flat(10).step(0.7).flat(10).cp();
  b.ease(14, 3).flat(5).ice(8).flat(5).bridge(8).flat(6).ice(8).flat(6).cp();
  b.ramp(6, 33).flat(8).step(-1.4).flat(8).ice(10).flat(6).jump(6, 1.2, 7.5, -2.5, 10).flat(18).step(0.8).flat(12);
});
// sklop 4: ekstremne
def('16-strehe-mesta', 'Strehe mesta', 4, 'neon', 'Skoki s strehe na streho pod napisi.', b => {
  b.flat(12).belt(10, 4).flat(4).jump(6, 1.6, 6.5, 0.2, 11).flat(14).step(0.9).flat(12).cp();
  b.leap(2.1, 0.15).island(7, 0.5).leap(2, 0.2).island(7, 0.5).leap(2, 0.2).island(7, 0.5).leap(2, -0.4).flat(10).cp();
  b.flat(8).roof(8, 2.6).flat(6).lift(5, 3.5, 9).flat(10).seesaw(6, 0.9).flat(8).seesaw(6, 0.9).flat(12).cp();
  b.jump(6, 1.8, 7.5, 0, 12).flat(16).belt(10, -5).flat(8).step(1).flat(12).cp();
  b.ramp(7, 35).flat(8).step(-1.6).flat(12).bridge(9, { delay: 0.3 }).flat(8).jump(6, 1.8, 8.5, -0.8, 12).flat(18);
});
def('17-valjarna', 'Valjarna', 4, 'tovarna', 'Trakovi vlečejo nazaj, sodi čakajo spodaj.', b => {
  b.flat(10).belt(14, -5).flat(6).step(0.8).flat(10).jump(6, 1.5, 0.01, 0, 10).pit(5, 2, 4).flat(14).cp();
  b.lift(5, 3.2, 8).flat(10).belt(10, -4).flat(6).leap(2).island(7).leap(2, 0.15).island(7).leap(2, 0.15).flat(10).cp();
  b.block(3, 0.8).flat(12).seesaw(6, 0.9).flat(8).seesaw(7, 1).flat(12).bridge(8, { delay: 0.3 }).flat(10).cp();
  b.belt(12, 5).jump(6, 1.6, 0.01, 0, 11).pit(6.5, 2.4, 5).flat(16).step(1).flat(12).cp();
  b.ferry(9, 4.5, 10).flat(10).step(-1.6).flat(12).belt(8, -3).flat(6).ramp(6, 33).flat(8).jump(6, 1.6, 7, -0.4, 11).flat(16);
});
def('18-severna-stena', 'Severna stena', 4, 'zima', 'Led na strmini. Zalet je vse.', b => {
  b.flat(14).ramp(8, 18);
  b.cover(b.x - 4, 'ice').flat(6).ice(8).flat(5).step(0.8).flat(10).cp();
  b.flat(6).ramp(8, 24);
  b.cover(b.x - 3, 'ice').flat(8).jump(6, 1.6, 6.5, 0.2, 11).flat(10).ice(10).flat(6).cp();
  b.leap(2.1).island(7, 1).leap(2.1, 0.2).island(7, 1).leap(2.1, 0.2).flat(8).ice(6).flat(5).log(0.42, true).flat(10).cp();
  b.flat(8).roof(8, 2.6).flat(6).ramp(6, 34).flat(8).ease(10, -2).ice(8).flat(6).bridge(8, { delay: 0.3 }).flat(10).cp();
  b.step(1).flat(12).ice(8).flat(5).jump(6, 1.4, 8.5, -2.5, 12).flat(18).waves(4, 5, 0.9).flat(10);
});
def('19-pod-previsi', 'Pod previsi', 4, 'kamnolom', 'Nizki stropi, strmine in skok v globino.', b => {
  b.flat(14).hill(12, 1.2).flat(4).roof(16, 3.2).flat(8).step(0.9).flat(12).cp();
  b.ramp(8, 34).flat(8).flat(8).roof(8, 2.4).flat(6).step(1).flat(12).step(0.9).flat(10).cp();
  b.jump(6, 1.8, 7, 0.2, 11).flat(16).waves(4, 5, 0.6).roof(14, 2.8).flat(8).log(0.44, true).flat(12).cp();
  b.leap(2.1, 0.2).island(7).leap(2.1, 0.2).island(7).leap(2, 0.2).flat(10).ramp(6, 36).flat(8).step(-1.8).flat(14).cp();
  b.step(1.1).flat(14).jump(5, 2, 8, -2.2, 12).flat(18).step(1).flat(14);
});
def('20-zadnja-gugalnica', 'Zadnja gugalnica', 4, 'gozd', 'Gugalnica za gugalnico, vmes pa nič zanesljivega.', b => {
  b.flat(12).seesaw(6, 0.9).flat(6).seesaw(7, 1.1).flat(6).seesaw(6, 0.9).flat(12).cp();
  b.bridge(8, { delay: 0.3 }).flat(8).seesaw(7, 1).flat(10).log(0.44, true).flat(10).step(0.9).flat(12).cp();
  b.jump(6, 1.8, 7, 0.2, 11).flat(16).leap(2).island(7).leap(2, 0.2).island(7).leap(2, 0.2).flat(10).cp();
  b.ease(12, 3.4).flat(10).bridge(8, { n: 8, delay: 0.45 }).flat(8).seesaw(6, 1).flat(6).seesaw(6, 1).flat(12).cp();
  b.ramp(7, 35).flat(8).step(-1.6).flat(12).log(0.4, true).flat(6).log(0.4, true).flat(10).jump(6, 1.8, 8, -0.6, 12).flat(18);
});

// sklop 5: razcepi poti (odklene ga bron na 4 progah sklopa 2). Poti od zgoraj navzdol: A, B, C.
def('21-razpotje', 'Razpotje', 5, 'kamnolom', 'Prvi razcep: skok čez prepad ali varno po dnu kamnoloma.', b => {
  b.flat(14).hill(12, 1.2).flat(8).step(0.4).flat(10).cp();
  b.flat(6).fork({
    A: b => b.flat(8).leap(2).island(10).flat(4),
    B: b => b.flat(6).log(0.3, true).flat(8).step(0.5).flat(8).log(0.3, true).flat(6),
  }, { names: { A: 'Čez prepad', B: 'Po dnu' } });
  b.flat(8).cp();
  b.ease(12, 2.5).flat(8).waves(3, 7, 0.6).flat(10).step(0.5).flat(12);
});
def('22-gozdni-razcep', 'Gozdni razcep', 5, 'gozd', 'Trhla brv zgoraj ali gugalnica med koreninami.', b => {
  b.flat(12).log(0.3, true).flat(10).hill(12, 1.4).flat(6).cp();
  b.flat(4).fork({
    A: b => b.flat(6).bridge(8, { delay: 0.45 }).flat(6).log(0.25, true).flat(8),
    B: b => b.flat(4).log(0.34, true).flat(7).seesaw(6, 0.9).flat(6).log(0.34, true).flat(6),
  }, { names: { A: 'Trhla brv', B: 'Gozdna pot' } });
  b.flat(8).cp();
  b.ease(12, 3).flat(10).jump(6, 1.4, 4.5, 0, 10).flat(12).log(0.3, true).flat(12);
});
def('23-tri-odri', 'Trije odri', 5, 'gradbisce', 'Tri poti skozi gradbišče: odri, zaboji ali gugalnici.', b => {
  b.flat(12).crate(0.6, 0.35, 15).flat(10).block(3, 0.4).flat(10).cp();
  b.flat(4).fork({
    A: b => b.flat(6).leap(1.8).island(8).leap(1.8).island(8).flat(2),
    B: b => b.flat(4).block(2.5, 0.5).flat(8).crate(0.7, 0.4, 18).flat(8),
    C: b => b.flat(4).seesaw(6, 0.9).flat(6).seesaw(6, 0.9).flat(6),
  }, { names: { A: 'Po odrih', B: 'Med zaboji', C: 'Gugalnici' } });
  b.flat(8).cp();
  b.ease(14, 3).flat(8).step(0.6).flat(10).bridge(7).flat(12);
});
def('24-zaledeni-rokav', 'Zaledeni rokav', 5, 'zima', 'Po ledu s skokom ali po stopnicah ob bregu.', b => {
  b.flat(12).ice(10).flat(6).hill(12, 1.2).flat(6).cp();
  b.flat(4).fork({
    A: b => b.flat(4).ice(10).flat(3).jump(6, 1.3, 4.5, 0, 10).flat(8).ice(6).flat(4),
    B: b => b.flat(6).log(0.35, true).flat(8).step(0.5).flat(8).step(-0.5).flat(4).log(0.3, true).flat(8),
  }, { names: { A: 'Po ledu', B: 'Ob bregu' } });
  b.flat(8).cp();
  b.ease(14, 3).flat(6).ice(12).flat(6).step(0.5).flat(8).waves(3, 6, 0.6).flat(12);
});
def('25-neonsko-krizisce', 'Neonsko križišče', 5, 'neon', 'Dva razcepa zapored: trakovi zgoraj, gugalnica spodaj.', b => {
  b.flat(12).belt(10, 4).flat(6).step(0.6).flat(10).cp();
  b.flat(4).fork({
    A: b => b.flat(4).belt(12, 5).flat(4).leap(2).island(8).flat(2),
    B: b => b.flat(4).belt(10, -3).flat(6).step(0.6).flat(8),
  }, { names: { A: 'Hitri trak', B: 'Proti toku' } });
  b.flat(8).cp();
  b.ease(14, 4).flat(10).cp();
  b.flat(4).fork({
    A: b => b.flat(4).jump(6, 1.4, 5, 0, 10).flat(10),
    B: b => b.flat(6).seesaw(6, 0.9).flat(10),
  }, { names: { A: 'Skok s strehe', B: 'Gugalnica' } });
  b.flat(8).cp();
  b.flat(10).step(0.6).flat(12);
});
def('26-livarna', 'Livarna', 5, 'tovarna', 'Trije trakovi: zgoraj čez luknjo, v sredini proti toku, spodaj najhitrejši trak.', b => {
  b.flat(12).belt(12, 3).flat(6).log(0.24, true).flat(8).cp();
  b.flat(4).fork({
    A: b => b.flat(4).belt(14, 4).flat(2).leap(2).island(8).flat(2),
    B: b => b.flat(4).belt(12, -4).flat(6).block(2.5, 0.6).flat(6).crate(0.7, 0.4, 18).flat(6),
    C: b => b.flat(4).belt(24, 11).flat(8),
  }, { names: { A: 'Zgornji trak', B: 'Proti toku', C: 'Spodnji trak' } });
  b.flat(8).cp();
  b.ease(14, 3.5).flat(8).step(0.6).flat(10).jump(6, 1.4, 5, 0, 10).flat(14);
});
def('27-kamnita-razpotja', 'Kamnita razpotja', 5, 'kamnolom', 'Ozke police, skale ali gugalnica nad globino.', b => {
  b.flat(12).step(0.7).flat(10).jump(6, 1.5, 5, 0.3, 10).flat(12).cp();
  b.flat(4).fork({
    A: b => b.flat(4).leap(2.1, 0.2).island(7).leap(2.1, 0.2).island(7).leap(2, -0.2).flat(4),
    B: b => b.flat(4).log(0.4, true).flat(8).step(0.6).flat(6).step(-0.6).flat(6).log(0.4, true).flat(4),
    C: b => b.flat(4).seesaw(7, 1).flat(4).bridge(7, { delay: 0.4 }).flat(6),
  }, { names: { A: 'Ozke police', B: 'Čez skale', C: 'Gugalnica' } });
  b.flat(8).cp();
  b.ease(14, 3.5).flat(6).ramp(7, 30).flat(8).step(-1.4).flat(10).jump(6, 1.6, 6, 0, 11).flat(16);
});

export function poligon() {
  const b = new Builder({ id: 'poligon', name: 'Poligon', set: 0, theme: 'kamnolom', desc: 'Testna proga za uglaševanje.' });
  b.flat(20).waves(4, 6, 0.6).flat(8).cp();
  b.step(0.5).flat(14).step(1).flat(14).step(1.5).flat(14).cp();
  b.log(0.35).flat(12).jump(6, 1.4, 6, 0).flat(14).cp();
  b.ramp(9, 35).flat(10).step(-2).flat(10).seesaw(6, 0.9).flat(12).barrel(6, 0).flat(8);
  return b;
}

/* ============================================================ ISKANJE VOŽNJE */

let seed = 12345;
const rnd = (a, c) => { seed = (seed * 16807) % 2147483647; return a + (c - a) * seed / 2147483647; };
/** Iskanje namigov je v games/motorist/search.js (skupno z generatorjem naključnih prog); naključje je to zgoraj. */
const search = (T, hints, pl, o = {}) => searchHints(T, hints, pl, { ...o, rnd });

function format(T) {
  const L = v => JSON.stringify(v);
  const out = ['{'];
  const keys = Object.keys(T);
  keys.forEach((k, i) => {
    const end = i < keys.length - 1 ? ',' : '';
    const v = T[k];
    if ((k === 'terrain' || k === 'objects') && v.length) out.push(`  ${L(k)}: [\n${v.map(o => '    ' + L(o)).join(',\n')}\n  ]${end}`);
    else out.push(`  ${L(k)}: ${L(v)}${end}`);
  });
  return out.join('\n') + '\n}\n';
}

/**
 * Proga z razcepi: vožnja bota po vsaki kombinaciji poti, čas vsake poti (najboljša vožnja po njej)
 * zapiše v forks[].routes[].dev; vsaka pot mora biti prevozna tudi v malo slabši fiziki. Vrne najhitrejšo vožnjo.
 */
function searchForks(T, b) {
  const F = T.forks;
  const hintsFor = want => [...b.hints, ...F.flatMap((f, k) => b.forkHints[k][f.routes[want[k]].id])];
  const watchFor = want => () => {
    const tr = new ForkTracker(T);
    return (run, m) => {
      if (m) tr.update(m.x, m.y);
      return tr.state().every((s, k) => (m ? s.first < 0 || s.first === want[k] : s.first === want[k]) && (s.first < 0 || s.clean));
    };
  };
  // vse kombinacije poti (pri enem razcepu so to kar poti)
  let combos = [[]];
  for (const f of F) combos = combos.flatMap(c => f.routes.map((_, i) => [...c, i]));
  let tries = 0, bad = false;
  const res = combos.map(want => {
    const s = search(T, hintsFor(want), pl, { watch: watchFor(want) }); tries += s.tries;
    const name = want.map((i, k) => F[k].routes[i].id).join('+');
    console.log('   ', T.id, `pot ${name}`, s.best.finished ? `${s.best.t.toFixed(2)} s` : `✘ x=${s.best.x.toFixed(1)} (${s.best.why})`);
    if (!s.best.finished) { bad = true; return null; }
    const w = search(T, s.hints, pl, { cfg: WEAK(), max: 250, polish: 0, soft: false, watch: watchFor(want) }).best;
    if (!w.finished) { console.log('    ✘ v slabši fiziki obtiči pri x=' + w.x.toFixed(1), w.why); bad = true; return null; }
    return { want, ms: Math.round(s.best.t * 1000), run: s.best };
  });
  if (bad) return { best: { finished: false, x: 0, why: 'pot ni prevozna' }, tries };
  // čas poti = najboljša vožnja, ki gre na tem razcepu po njej
  F.forEach((f, k) => f.routes.forEach((r, i) => { r.dev = Math.min(...res.filter(q => q.want[k] === i).map(q => q.ms)); }));
  return { best: res.reduce((a, q) => (q.ms < a.ms ? q : a)).run, tries };
}

/* ============================================================ GLAVNI DEL */
const pl = await planckNode();
if (!pl) { console.error('Planck ni na voljo (brez interneta).'); process.exit(1); }
if (process.argv.includes('--daily')) {
  // semena, ki jih bot prevozi v običajni IN v malo slabši fiziki (šibkejši motor, slabši oprijem, večja teža)
  const weak = WEAK();
  const f = new URL('daily.json', OUT), want = 90, pool = [];
  for (let n = 1; pool.length < want && n < 400; n++) {
    const b = buildFromSeed(n), T = b.T;
    if (validateTrack(T).length) { console.log('✘', n, validateTrack(T)[0]); continue; }
    seed = n + 1;
    const a = search(T, b.hints, pl, { max: 250, polish: 25 }).best;
    if (!a.finished || a.t < 24 || a.t > 70) { console.log('–', n, a.finished ? a.t.toFixed(1) : 'x=' + a.x.toFixed(0)); continue; }
    const w = search(T, b.hints, pl, { cfg: weak, max: 250, polish: 0 }).best;
    if (!w.finished) { console.log('–', n, 'slabša fizika x=' + w.x.toFixed(0)); continue; }
    pool.push({ n, dev: Math.round(a.t * 1000), sum: trackSum(T) });
    console.log('✔', n, T.theme, a.t.toFixed(1), pool.length);
    await writeFile(f, '[\n' + pool.map(q => '  ' + JSON.stringify(q)).join(',\n') + '\n]\n');
  }
  process.exit(0);
}
const RANDOM = parseInt((process.argv.find(a => a.startsWith('--random=')) || '').slice(9), 10);
if (RANDOM > 0) {
  // generator naključnih prog: po težavnostih uspeh (≤ 20 semen), poskusi, čas in padci bota z nemirno roko
  const LEN = (process.argv.find(a => a.startsWith('--len=')) || '--len=kratka').slice(6);
  const DIFF = (process.argv.find(a => a.startsWith('--diff=')) || '').slice(7);
  const per = RANDOM;                                   // na težavnost
  console.log(`Naključne proge: ${per} na težavnost, dolžina ${LEN}`);
  console.log('težavnost   uspeh   poskusov (povp./največ)   čas (povp./največ)   padci bota z nemirno roko   čas bota');
  for (const d of DIFF ? [+DIFF] : [1, 2, 3, 4, 5]) {
    let ok = 0, att = 0, maxAtt = 0, ms = 0, maxMs = 0, falls = 0, segs = 0, dev = 0;
    for (let i = 0; i < per; i++) {
      const t0 = Date.now(), r = generateChecked({ diff: d, len: LEN, seed: randomSeed(rngU('orodje:' + d + ':' + i)) }, pl, { measure: true });
      const el = Date.now() - t0;
      ms += el; maxMs = Math.max(maxMs, el);
      if (r.ok) { ok++; att += r.attempts; maxAtt = Math.max(maxAtt, r.attempts); falls += r.faults; segs += r.segs; dev += r.dev; }
      if (process.argv.includes('--v')) console.log('  ', d, i, r.ok ? `✔ ${r.seed} ${r.T.theme} ${r.attempts}× ${(r.dev / 1000).toFixed(1)} s, padcev z nemirno roko ${r.faults.toFixed(1)}` : '✘', el, 'ms');
    }
    console.log(`${(d + ' ' + DIFFS[d]).padEnd(13)} ${String(Math.round(ok / per * 100)).padStart(3)} %   ${(att / Math.max(1, ok)).toFixed(1).padStart(5)} / ${maxAtt}`.padEnd(48) + `${(ms / per / 1000).toFixed(1)} s / ${(maxMs / 1000).toFixed(1)} s`.padEnd(21) + `${(falls / Math.max(1, ok)).toFixed(2)} (odsekov ${(segs / Math.max(1, ok)).toFixed(1)})`.padEnd(33) + `${(dev / Math.max(1, ok) / 1000).toFixed(1)} s`);
  }
  process.exit(0);
}

let bad = 0;
const sql = [];
for (const d of [...DEFS, null]) {
  let b;
  if (d) { if (ONLY && !d.id.startsWith(ONLY)) continue; if (d.set > 2) seed = hashString(d.id) % 2147483646 + 1; b = new Builder({ id: d.id, name: d.name, set: d.set, theme: d.theme, desc: d.desc }); d.fn(b); }
  else { if (ONLY && ONLY !== 'poligon') continue; b = poligon(); }
  const file = new URL(b.T.id + '.json', OUT);
  if (CHECK) {
    const T = JSON.parse(await readFile(file, 'utf8'));
    const er = validateTrack(T);
    if (!T.route) { console.log(T.id, er.length ? er.join(' · ') : 'veljavna (brez posnetka)'); continue; }
    const r = replayRoute(T, pl), ok = !er.length && r.finished && !r.faults && Math.round(r.finishTime * 1000) === T.dev;
    if (!ok) bad++;
    console.log(ok ? '✔' : '✘', T.id, (r.finishTime).toFixed(2), 's', er.join(' · '));
    continue;
  }
  if (!REBUILD && !ONLY && existsSync(file)) continue;
  const T = b.finish();
  const er = validateTrack(T);
  if (er.length) { console.log('✘', T.id, er.join(' · ')); bad++; continue; }
  if (d) {
    const t0 = Date.now(), { best, tries } = T.forks ? searchForks(T, b) : search(T, b.hints, pl);
    if (!best.finished) { console.log('✘', T.id, `bot obtiči pri x=${best.x.toFixed(1)} (${best.why}) po ${tries} poskusih`); bad++; continue; }
    T.dev = Math.round(best.t * 1000); T.medals = medalsFromDev(T.dev); T.phys = PHYS_VERSION; T.route = encodeRoute(best.codes);
    const r = replayRoute(T, pl);
    if (Math.round(r.finishTime * 1000) !== T.dev) { console.log('✘', T.id, 'posnetek se ne ponovi'); bad++; continue; }
    console.log('✔', T.id.padEnd(20), `${(T.finish.x).toFixed(0)} m`, `bot ${best.t.toFixed(2)} s`, `zlato ${T.medals.gold / 1000}`, `poskusov ${tries}`, `posnetek ${T.route.length} B`, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await writeFile(file, format(T));
}
if (!CHECK && !bad) {
  const sets = SETS.map(s => ({ ...s, tracks: DEFS.filter(d => d.set === s.n && existsSync(new URL(d.id + '.json', OUT))).map(d => d.id + '.json') }));
  await writeFile(new URL('index.json', OUT), JSON.stringify({ sets }, null, 2) + '\n');
  for (const d of DEFS) { try { const T = JSON.parse(await readFile(new URL(d.id + '.json', OUT), 'utf8')); sql.push(`  ('${T.id}', ${T.medals.gold})`); } catch { /* še ni */ } }
  const f = new URL('supabase/games/motorist.sql', ROOT);
  try {
    const s = await readFile(f, 'utf8');
    const block = `-- BEGIN TRACKS (tools/motorist-tracks.mjs)\ninsert into public.motorist_tracks (level, gold_ms) values\n${sql.join(',\n')}\non conflict (level) do update set gold_ms = excluded.gold_ms;\n-- END TRACKS`;
    await writeFile(f, s.replace(/-- BEGIN TRACKS[\s\S]*-- END TRACKS/, () => block));
  } catch { console.log('(motorist.sql še ne obstaja)'); }
}
process.exit(bad ? 1 : 0);
