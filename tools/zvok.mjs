// =====================================================================
//  Skupno orodje za AI zvok iger (glasbo in učinke dela Codex z orodjem Sound, glej CLAUDE.md »Zvok z AI«).
//
//  Igra ima games/<igra>/zvok/zvok.config.js: { title, slog {glasba, ucinek}, cilj {…LUFS}, najvecKB, items() → { id, name, group,
//  vrsta: 'glasba' | 'ucinek', trajanje (s, naročeno), najvec (s, po obrezu), prompt, stereo } } in v isti mapi ustvarjene:
//    review.json   ok / popravi (+ hash posnetka)     runs.json   zagoni in poraba     STATUS.md   stanje vseh posnetkov
//  Surovi WAV:  .zvok/<igra>/surovo/<id>.wav     obdelani WAV:  .zvok/<igra>/obdelano/<id>.wav     (nista v gitu)
//  Za igro:     games/<igra>/sounds/<id>.ogg + index.js (manifest; igra ga uvozi)
//
//  node tools/zvok.mjs status  <igra>
//  node tools/zvok.mjs next    <igra> [N]                       kaj je na vrsti (najprej »popravi«, nato manjkajoče)
//  node tools/zvok.mjs prompts <igra> [--next N | --ids a,b]    izpiše navodilo za Codex
//  node tools/zvok.mjs run     <igra> [--next N | --ids a,b] [--dry]   naroči skupino, nato obdelaj
//  node tools/zvok.mjs obdelaj <igra> [--ids a,b]               obrez, glasnost, zanka, stiskanje (ffmpeg), manifest, meritve
//  node tools/zvok.mjs poskus  <igra>                           manifest kaže na obdelane WAV: preizkus v lokalni igri brez ffmpeg (za commit znova obdelaj)
//  node tools/zvok.mjs review  <igra> <id[,id]> ok|popravi ["opomba"]
//  Poslušanje: tools/zvok/pregled.html?igra=<igra> (posnetek, sinteza, spoj zanke)
//
//  Brez ffmpeg obdelaj pripravi samo WAV za poslušanje, v igro ne gre nič. Pot do njega: spremenljivka FFMPEG, PATH ali mapa wingeta.
//  Zgornji del (brez node: uvozov) je čista logika in ga testi uvažajo tudi v brskalniku.
// =====================================================================
import { LIMIT_RE, usageText, zazeniCodex, porabaOd } from './lib/codex.mjs';
import { beriWav, pisiWav, obrezi, izenaci, mono, zanka, spoj, premakniSpoj, glasnost, glasnostUcinka, tisina, vrh, db } from './lib/pcm.mjs';

export const MEJE = { tisina: 10, skok: 0.02, glasba: 2, ucinki: 3, surov: -35 };
const VRSTE = { glasba: 'glasba', ucinek: 'učinek' };

/** Navodilo za Codex za skupino posnetkov (preizkušeno 27. 12. 2026, PREGLED-ZVOKA.md). */
export function navodilo(cfg, items, review = {}) {
  const out = [
    'Use only your built-in native sound generation (sound.generate_audio). Never synthesize or edit audio with code.',
    'Generate each item exactly once, no retries, no variations. Submit all calls in parallel.',
    'Save each original WAV unchanged into the current directory under the given name; do not save .dat files. Overwrite an existing file with the same name.',
    "Download all files in one PowerShell command with Invoke-WebRequest and $ProgressPreference='SilentlyContinue'.",
    'NEVER print or read audio as base64. Do not analyse the files. Do not write anywhere else. Finish with a list of file names.',
    '', `${items.length} item${items.length === 1 ? '' : 's'}:`, '',
  ];
  items.forEach((it, i) => {
    const r = review[it.id], fix = r?.s === 'popravi' && r.note ? ` The previous version was rejected: ${r.note}` : '';
    out.push(`${i + 1}. ${it.id}.wav, duration ${it.trajanje} seconds. ${cfg.slog[it.slog || it.vrsta]} ${it.prompt}${fix}`, '');
  });
  return out.join('\n');
}

/** 'manjka' · 'surov' (posnet, a še ni stisnjen) · 'pregled' · 'popravi' · 'ok' */
export function stanje(id, posnetki, surovi, review) {
  const p = posnetki[id], r = review[id];
  if (!p) return surovi.has(id) ? 'surov' : 'manjka';
  return r && r.v === p.v ? (r.s === 'popravi' ? 'popravi' : 'ok') : 'pregled';
}
export function naslednji(items, posnetki, surovi, review, n = 8) {
  const je = (s) => items.filter((it) => stanje(it.id, posnetki, surovi, review) === s);
  return [...je('popravi'), ...je('manjka')].slice(0, n);
}

/** Obdela en surov posnetek: { z, m: meritve, od, do }. */
export function obdelaj(it, surov, cfg) {
  if (it.vrsta === 'glasba') {
    const l = zanka(surov, it.zanka), z = izenaci(l.z, cfg.cilj.glasba, glasnost);
    return { z, surov: db(vrh(surov)), od: l.od, do: l.do };
  }
  const z = obrezi(it.stereo ? surov : mono(surov), { najvec: it.najvec, prag: it.prag, bledi: it.bledi ?? Math.min(0.25, (it.najvec || 1) * 0.2) });
  return { z: izenaci(z, it.cilj ?? cfg.cilj.ucinek, glasnostUcinka), surov: db(vrh(surov)) };
}
const na = (x, n = 1) => +x.toFixed(n);
/** Meritve končnega zvoka (po možnosti po stiskanju). */
export function izmeri(it, z, od, konec) {
  const m = { s: na(z.ch[0].length / z.sr, 2), lufs: na(it.vrsta === 'glasba' ? glasnost(z) : glasnostUcinka(z)), vrh: na(vrh(z), 2) };
  if (it.vrsta === 'glasba') { const p = spoj(z, od, konec); return { ...m, skok: na(p.skok, 4), spoj: na(p.nivo) }; }
  return { ...m, tisina: na(tisina(z)) };
}

/** Manifest za igro: id → { f, v, s } in pri glasbi še zanka [od, do]. */
export function manifestJs(posnetki, cfg) {
  const vrstice = Object.keys(posnetki).sort().map((k) => { const p = posnetki[k]; return `  '${k}': { f: '${p.f}', v: '${p.v}', s: ${p.s}${p.zanka ? `, zanka: [${p.zanka.join(', ')}]` : ''} },`; });
  return `/* AI posnetki (ustvari: node tools/zvok.mjs obdelaj ${cfg.game} — ne urejaj ročno).
   id → { f: datoteka v tej mapi, v: hash vsebine za osvežitev predpomnilnika, s: trajanje, zanka: [loopStart, loopEnd] v s }.
   Brez vnosa (ali ob napaki nalaganja) igra predvaja svojo sintezo. */
export const ${cfg.exportName || 'POSNETKI'} = ${vrstice.length ? `{\n${vrstice.join('\n')}\n}` : '{}'};
`;
}

/** Kaj ne ustreza merilom; meritve: id → izmeri(). */
export function opozorila(items, meritve, kb, cfg) {
  const out = [];
  for (const it of items) {
    const m = meritve[it.id]; if (!m) continue;
    if (m.tisina > MEJE.tisina) out.push(`${it.id}: ${m.tisina} ms tišine na začetku`);
    if (m.surov < MEJE.surov) out.push(`${it.id}: surov posnetek je skoraj tišina (vrh ${m.surov} dB), naroči znova`);
    if (m.skok > MEJE.skok) out.push(`${it.id}: skok na spoju ${m.skok}`);
    if (m.spoj < -12) out.push(`${it.id}: na spoju zanke je tišje (${m.spoj} dB)`);
    if (kb[it.id] > cfg.najvecKB[it.vrsta]) out.push(`${it.id}: ${Math.round(kb[it.id])} KB (več kot ${cfg.najvecKB[it.vrsta]})`);
  }
  const skupine = {}; for (const it of items) if (meritve[it.id]) (skupine[it.group] ||= [it.vrsta]).push(meritve[it.id].lufs - (it.cilj != null ? it.cilj - cfg.cilj.ucinek : 0));
  for (const [g, [v, ...l]] of Object.entries(skupine)) { const r = Math.max(...l) - Math.min(...l), max = v === 'glasba' ? MEJE.glasba : MEJE.ucinki; if (r > max) out.push(`${g}: razlika glasnosti ${na(r)} dB (največ ${max})`); }
  return out;
}

const OZNAKE = { ok: '✅ ok', pregled: '👂 za poslušanje', popravi: '🔁 popravi', surov: '📼 surov, ni stisnjen', manjka: '⬜ manjka' };
export function statusMd(cfg, items, posnetki, surovi, review, runs = [], meritve = {}) {
  const st = (it) => stanje(it.id, posnetki, surovi, review), nx = naslednji(items, posnetki, surovi, review).map((it) => it.id);
  const out = [`# ${cfg.title} — stanje zvoka`, '', `Ustvari: \`node tools/zvok.mjs status ${cfg.game}\` (ne urejaj ročno). Potek: CLAUDE.md → »Zvok z AI«.`, '',
    `**${items.length} posnetkov:** ${Object.entries(OZNAKE).map(([k, o]) => `${o} ${items.filter((it) => st(it) === k).length}`).join(' · ')}`, '', nx.length ? `**Naslednji:** ${nx.join(', ')}` : '**Vsi posnetki so narejeni.**', ''];
  if (runs.length) { out.push('## Zadnji zagoni', '', '| Čas | Zahtevano | Narejeno | Min | Izid | Poraba Codexa po zagonu |', '|---|---:|---:|---:|---|---|'); for (const r of runs.slice(-8).reverse()) out.push(`| ${r.t} | ${r.asked.length} | ${r.done.length} | ${r.min} | ${r.result} | ${r.usage ? usageText(r.usage) : '—'} |`); out.push(''); }
  let g = null;
  for (const it of items) {
    if (it.group !== g) { g = it.group; out.push(`## ${g}`, '', '| id | ime | vrsta | stanje | s | LUFS | KB | opomba |', '|---|---|---|---|---:|---:|---:|---|'); }
    const m = meritve[it.id] || {}; out.push(`| \`${it.id}\` | ${it.name} | ${VRSTE[it.vrsta]} | ${OZNAKE[st(it)]} | ${m.s ?? ''} | ${m.lufs ?? ''} | ${m.kb ?? ''} | ${review[it.id]?.note || ''} |`);
    if (items[items.indexOf(it) + 1]?.group !== g) out.push('');
  }
  return out.join('\n');
}

/* ===================================================================== CLI (samo Node) */
export async function cli([cmd, game, ...rest]) {
  const fs = await import('node:fs/promises'), path = await import('node:path'), os = await import('node:os'), { createHash } = await import('node:crypto'), { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url');
  if (!['status', 'next', 'prompts', 'run', 'obdelaj', 'poskus', 'review'].includes(cmd) || !/^[a-z0-9-]+$/.test(game || '')) return console.log('Uporaba: node tools/zvok.mjs status|next|prompts|run|obdelaj|poskus|review <igra> … (opis na vrhu tools/zvok.mjs)');
  const root = fileURLToPath(new URL('../', import.meta.url)), dir = path.join(root, 'games', game, 'zvok'), sounds = path.join(root, 'games', game, 'sounds'), sur = path.join(root, '.zvok', game, 'surovo'), obd = path.join(root, '.zvok', game, 'obdelano');
  const cfg = { ...(await import(new URL(`../games/${game}/zvok/zvok.config.js`, import.meta.url).href)).default, game }, items = cfg.items();
  for (const d of [sur, obd]) await fs.mkdir(d, { recursive: true });
  const json = async (f, d) => { try { return JSON.parse(await fs.readFile(path.join(dir, f), 'utf8')); } catch { return d; } }, pisi = (f, o) => fs.writeFile(path.join(dir, f), JSON.stringify(o, null, 2) + '\n');
  const arg = (n) => { const i = rest.indexOf(n); return i < 0 ? null : rest[i + 1]; }, izberi = (l) => l.split(',').map((id) => items.find((x) => x.id === id) || (() => { throw new Error('Ni na seznamu: ' + id); })());
  const surovi = async () => new Set((await fs.readdir(sur)).filter((f) => f.endsWith('.wav')).map((f) => f.slice(0, -4)));
  const naVrsti = async () => (arg('--ids') ? izberi(arg('--ids')) : naslednji(items, await manifest(), await surovi(), await json('review.json', {}), +(arg('--next') || (cmd === 'next' && rest[0]) || 8)));

  /** Manifest iz datotek .ogg in meritev (podatki o zanki so v meritve.json). */
  async function manifest() {
    const mer = await json('meritve.json', {}), out = {};
    for (const it of items) {
      const b = await fs.readFile(path.join(sounds, it.id + '.ogg')).catch(() => null), m = mer[it.id]; if (!b || !m) continue;
      out[it.id] = { f: it.id + '.ogg', v: createHash('sha1').update(b).digest('hex').slice(0, 8), s: m.s, ...(m.zanka && { zanka: m.zanka }) };
    }
    await fs.mkdir(sounds, { recursive: true }); await fs.writeFile(path.join(sounds, 'index.js'), manifestJs(out, cfg));
    return out;
  }
  async function status() {
    const md = statusMd(cfg, items, await manifest(), await surovi(), await json('review.json', {}), await json('runs.json', []), await json('meritve.json', {}));
    await fs.writeFile(path.join(dir, 'STATUS.md'), md); console.log(md.split('\n').filter((l) => l.startsWith('**')).join('\n'));
  }
  /* PATH že odprtega okna namestitve z wingetom še ne pozna, zato pogleda tudi v njegovo mapo */
  const paket = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages'), dela = (x) => spawnSync(x, ['-version']).status === 0;
  const ff = process.env.FFMPEG || (dela('ffmpeg') ? 'ffmpeg' : (await fs.readdir(paket, { recursive: true }).catch(() => [])).filter((x) => /Gyan\.FFmpeg.*[\\/]ffmpeg\.exe$/.test(x)).map((x) => path.join(paket, x))[0]) || 'ffmpeg', imaFf = () => dela(ff);
  function stisni(it, wav, ogg) {
    const r = spawnSync(ff, ['-y', '-v', 'error', '-i', wav, '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', String(it.kakovost ?? (it.vrsta === 'glasba' ? 2 : 3)), '-fflags', '+bitexact', '-flags:a', '+bitexact', ogg], { encoding: 'utf8' });
    if (r.status) throw new Error(`ffmpeg: ${it.id}: ${r.stderr}`);
    const d = spawnSync(ff, ['-v', 'error', '-i', ogg, '-f', 'wav', '-c:a', 'pcm_f32le', '-'], { maxBuffer: 1 << 28 }); if (d.status) throw new Error(`ffmpeg ne prebere ${ogg}`);
    return beriWav(d.stdout);
  }
  async function obdelajVse(l) {
    const ima = await surovi(), stisk = imaFf(), mer = await json('meritve.json', {}), tu = {}; await fs.mkdir(sounds, { recursive: true });
    if (!stisk) console.warn('⚠ ffmpeg ni na voljo: pripravim samo WAV za poslušanje, v igro ne gre nič.');
    for (const it of l || items) {
      if (!ima.has(it.id)) { if (l) console.warn(`⚠ ${it.id}: surovega posnetka ni`); continue; }
      let r; try { r = obdelaj(it, beriWav(await fs.readFile(path.join(sur, it.id + '.wav'))), cfg); } catch (e) { console.warn(`⚠ ${it.id}: ${e.message}`); continue; }
      const wav = path.join(obd, it.id + '.wav'), ogg = path.join(sounds, it.id + '.ogg'); await fs.writeFile(wav, pisiWav(r.z));
      const z = stisk ? stisni(it, wav, ogg) : r.z; if (r.do) [r.od, r.do] = premakniSpoj(z, r.od, r.do);
      const m = tu[it.id] = { ...izmeri(it, z, r.od, r.do), surov: na(r.surov), ...(r.do && { zanka: [r.od, r.do].map((x) => na(x, 5)) }), ...(stisk && { kb: Math.round((await fs.stat(ogg)).size / 1024) }) };
      if (stisk) mer[it.id] = m;
      console.log(`${it.id.padEnd(16)} ${Object.entries(m).filter(([k]) => k !== 'zanka').map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    }
    await fs.writeFile(path.join(obd, 'meritve.json'), JSON.stringify({ ...JSON.parse(await fs.readFile(path.join(obd, 'meritve.json'), 'utf8').catch(() => '{}')), ...tu }, null, 2));
    if (stisk) await pisi('meritve.json', mer);
    const vse = { ...tu, ...mer };
    for (const w of opozorila(items, vse, Object.fromEntries(Object.entries(vse).map(([k, m]) => [k, m.kb || 0])), cfg)) console.warn('⚠ ' + w);
    if (stisk) console.log(`Skupaj ${na(Object.values(mer).reduce((s, m) => s + (m.kb || 0), 0) / 1024, 2)} MB`);
    await status();
  }

  if (cmd === 'status') return status();
  if (cmd === 'poskus') {
    const m = JSON.parse(await fs.readFile(path.join(obd, 'meritve.json'), 'utf8')), v = Date.now().toString(16).slice(-8);
    await fs.mkdir(sounds, { recursive: true }); await fs.writeFile(path.join(sounds, 'index.js'), manifestJs(Object.fromEntries(items.filter((it) => m[it.id]).map((it) => [it.id, { f: `../../../.zvok/${game}/obdelano/${it.id}.wav`, v, s: m[it.id].s, zanka: m[it.id].zanka }])), cfg));
    return console.log('Manifest kaže na .zvok/ (samo ta računalnik). Pred commitom: node tools/zvok.mjs obdelaj ' + game);
  }
  if (cmd === 'obdelaj') return obdelajVse(arg('--ids') && izberi(arg('--ids')));
  if (cmd === 'next') { const l = await naVrsti(); return console.log(l.length ? l.map((it) => `${it.id}  (${it.name})`).join('\n') : 'Nič: vsi posnetki so narejeni.'); }
  if (cmd === 'prompts') return console.log(navodilo(cfg, await naVrsti(), await json('review.json', {})));
  if (cmd === 'review') {
    const [l, s, ...note] = rest; if (!l || !['ok', 'popravi'].includes(s)) return console.log('Uporaba: node tools/zvok.mjs review <igra> <id[,id]> ok|popravi ["opomba"]');
    const p = await manifest(), r = await json('review.json', {});
    for (const it of izberi(l)) { if (!p[it.id]) { console.warn(`⚠ ${it.id}: stisnjenega posnetka ni`); continue; } r[it.id] = { s, v: p[it.id].v, ...(note.length && { note: note.join(' ') }), t: new Date().toISOString().slice(0, 10) }; }
    await pisi('review.json', Object.fromEntries(Object.entries(r).sort())); return status();
  }
  /* run */
  const l = await naVrsti(); if (!l.length) return console.log('Nič za naročiti.');
  const prompt = navodilo(cfg, l, await json('review.json', {})); console.log(`Codex: ${l.length} posnetkov → ${l.map((it) => it.id).join(', ')}`);
  if (rest.includes('--dry')) return console.log(prompt);
  const { opravilo } = await import('./lib/napredek.mjs'), N = opravilo('zvok', `AI zvok: ${cfg.title}`, { od: l.length, n: 0 }), t0 = Date.now();
  const narejeni = async () => { const d = []; for (const it of l) { const s = await fs.stat(path.join(sur, it.id + '.wav')).catch(() => null); if (s && s.mtimeMs >= t0 && s.size > 1000) d.push(it.id); } return d; };
  const poglej = async () => { const d = await narejeni(); N.stanje({ n: d.length, zdaj: l.find((it) => !d.includes(it.id))?.name || 'obdelava' }); }; poglej(); const ura = setInterval(poglej, 3000);
  const last = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'zvok-')), 'last.txt'), out = await zazeniCodex({ dir: sur, prompt, last }); clearInterval(ura); await poglej();
  const done = await narejeni(), missing = l.map((it) => it.id).filter((id) => !done.includes(id)), limit = missing.length && LIMIT_RE.test(out.log), usage = await porabaOd(t0);
  const result = !missing.length ? 'vse narejeno' : limit ? 'ustavljeno: zmanjkalo porabe Codexa' : out.code ? `napaka (izhod ${out.code})` : 'delno narejeno', runs = await json('runs.json', []);
  runs.push({ t: new Date().toISOString().slice(0, 16).replace('T', ' '), asked: l.map((it) => it.id), done, missing, result, min: na((Date.now() - t0) / 60000), ...(usage && { usage }) }); await pisi('runs.json', runs.slice(-50));
  if (done.length) await obdelajVse(izberi(done.join(','))); else await status();
  N.konec(!missing.length ? 'ok' : limit ? 'ustavljeno' : 'napaka', `${result} (${done.length} od ${l.length})`);
  console.log(`\n${result}: ${done.length}/${l.length}${missing.length ? ' — manjka: ' + missing.join(', ') : ''}\nPoraba Codexa: ${usageText(usage)}`);
  if (missing.length) process.exitCode = limit ? 3 : 2;
}

if (typeof process !== 'undefined' && /[\\/]zvok\.mjs$/.test(process.argv?.[1] || '')) await cli(process.argv.slice(2));
