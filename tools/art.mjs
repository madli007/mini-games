// =====================================================================
//  Skupno orodje za AI grafiko iger (slike riše Codex prek `codex exec`, glej CLAUDE.md »Grafika z AI«).
//
//  Igra ima games/<igra>/art/art.config.js (seznam slik in prompti), slike v art/img/ in:
//    art/img/index.js   manifest (ustvarjen; igra ga uvozi)      art/review.json  pregled: ok / popravi (+ hash slike)
//    art/STATUS.md      stanje vseh slik in zadnji zagoni        art/runs.json    dnevnik zagonov Codexa
//    art/PROMPTS.md     prompti za ročno risanje (ustvarjeno)
//
//  <igra> = id igre ali <igra>/<podmapa> za dodaten seznam slik (npr. arkana/portreti → games/arkana/art/portreti/).
//  node tools/art.mjs status   <igra>                       stanje → STATUS.md
//  node tools/art.mjs next     <igra> [N]                   kaj je na vrsti (najprej »popravi«, nato manjkajoče)
//  node tools/art.mjs prompts  <igra> [--all | --ids a,b | --next N]
//  node tools/art.mjs manifest <igra>
//  node tools/art.mjs review   <igra> <id[,id]> ok|popravi ["opomba"]
//  node tools/art.mjs run      <igra> [--next N | --ids a,b] [--dry]   pošlje skupino Codexu, nato manifest + status
//
//  Napredek so same slike: prekinjen zagon (npr. zmanjka porabe) nadaljuje pri prvi manjkajoči.
//  Zgornji del (brez node: uvozov) je čista logika in ga testi uvažajo tudi v brskalniku.
// =====================================================================

export const EXT = /^([a-z0-9-]+)\.(webp|png|jpe?g)$/;
export const LIMIT_RE = /usage limit|rate.?limit|quota|limit (reached|exceeded)|too many requests|\b429\b|try again (in|at|later)/i;

/** Širina in višina iz glave slike (WebP, PNG, JPEG) ali null. b: Buffer. */
export function imageSize(b) {
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (k === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** Ali ima slika alfa kanal (WebP VP8X z zastavico ali VP8L, PNG z alfo ali tRNS). b: Buffer. */
export function imageHasAlpha(b) {
  if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return (b[20] & 0x10) !== 0;
    if (k === 'VP8L') return ((b.readUInt32LE(21) >>> 28) & 1) === 1;
    return false;
  }
  if (b.length > 26 && b.readUInt32BE(0) === 0x89504e47) return b[25] === 4 || b[25] === 6 || b.indexOf('tRNS') >= 0;
  return false;
}

/**
 * Manifest iz datotek: { images: { id: { f, v } }, warn }.
 * files: [{ name, buf, hash }] · ids: Set dovoljenih id-jev · spec: { w, h, maxKB }.
 */
export function buildManifest(files, ids, spec) {
  const images = {}, warn = [];
  const ratio = spec.w / spec.h;
  for (const { name, buf, hash } of files) {
    const m = EXT.exec(name);
    if (!m) { if (name !== 'index.js') warn.push(`${name}: ni oblike <id>.webp|png|jpg — preskočeno`); continue; }
    if (!ids.has(m[1])) { warn.push(`${name}: »${m[1]}« ni na seznamu slik — preskočeno`); continue; }
    if (images[m[1]]) { warn.push(`${name}: ${m[1]} ima že sliko ${images[m[1]].f} — preskočeno`); continue; }
    const sz = imageSize(buf);
    if (!sz) { warn.push(`${name}: ni berljiva slika — preskočeno`); continue; }
    if (Math.abs(sz.w / sz.h - ratio) > 0.03) warn.push(`${name}: razmerje ${sz.w}×${sz.h} ni ${spec.aspect} (slika se bo obrezala)`);
    if (sz.w < spec.w * 0.75) warn.push(`${name}: le ${sz.w} px široka (priporočeno ${spec.w})`);
    if (buf.length > spec.maxKB * 1024) warn.push(`${name}: ${Math.round(buf.length / 1024)} KB (več kot ${spec.maxKB} KB)`);
    if (spec.alpha && !imageHasAlpha(buf)) warn.push(`${name}: nima prozornega ozadja (alfa kanala)`);
    images[m[1]] = { f: name, v: hash };
  }
  return { images, warn };
}

export function manifestJs(images, cfg) {
  const keys = Object.keys(images).sort();
  const body = keys.length ? '{\n' + keys.map(k => `  '${k}': { f: '${images[k].f}', v: '${images[k].v}' },`).join('\n') + '\n}' : '{}';
  return `/* ${cfg.manifestNote || 'Slike iz AI (ustvari: node tools/art.mjs manifest ' + cfg.game + ' — ne urejaj ročno).'}
   id → { f: datoteka v tej mapi, v: kratek hash vsebine za osvežitev predpomnilnika }.
   Brez vnosa (ali ob napaki nalaganja) igra pokaže svojo rezervno grafiko. */
export const ${cfg.exportName || 'ART_IMAGES'} = ${body};
`;
}

/**
 * Stanje posamezne slike:
 *  'manjka'  — slike ni · 'popravi' — označena za popravek (ista slika kot ob oznaki)
 *  'pregled' — slika je, a še ni pregledana (ali se je spremenila po pregledu) · 'ok' — pregledana in sprejeta
 */
export function itemState(id, images, review) {
  const im = images[id], r = review[id];
  if (!im) return 'manjka';
  if (r && r.v === im.v) return r.s === 'popravi' ? 'popravi' : 'ok';
  return 'pregled';
}

/** Kaj je na vrsti za risanje: najprej 'popravi', nato 'manjka' (v vrstnem redu seznama). */
export function nextItems(items, images, review, n = 8) {
  const st = it => itemState(it.id, images, review);
  return [...items.filter(it => st(it) === 'popravi'), ...items.filter(it => st(it) === 'manjka')].slice(0, n);
}

/** Slovenska množina: 1 sliko, 2 sliki, 3–4 slike, 5+ slik (po zadnjih dveh števkah). */
export const slik = (n, a, b, c, d) => { const m = n % 100; return m === 1 ? a : m === 2 ? b : m === 3 || m === 4 ? c : d; };

/** Navodilo za Codex za skupino slik (prompti so vključeni, Codex ne bere drugih datotek). */
export function codexPrompt(cfg, items, review = {}) {
  const s = cfg.spec;
  const lines = [
    `Delaš v repozitoriju mini-games. Naloga: ustvari ${items.length} ${slik(items.length, 'sliko', 'sliki', 'slike', 'slik')} za ${cfg.title} z orodjem za slike (ImageGen).`,
    '',
    `Zahteve za vsako sliko: ${s.aspect} (${s.orientation || 'ležeče'}), končna velikost ${s.w} x ${s.h} px, ${s.format.toUpperCase()} s kakovostjo okoli 80, največ ${s.maxKB} KB.`,
    ...(s.alpha ? ['Ozadje mora biti PROZORNO: pri risanju zahtevaj prozorno ozadje (transparent background), pri pretvorbi v ' + s.format.toUpperCase() + ' ohrani alfa kanal (brez barvnega ozadja, ploščice ali sence). Po pretvorbi preveri, da so koti slike res prozorni.'] : []),
    'Uporabi prompt točno takšen, kot je spodaj. Po risanju preveri sliko: če ima besedilo, okvir, podpis, nezaželene okraske ali je glavni motiv odrezan na robu, jo ustvari še enkrat (največ 2 dodatna poskusa).',
    `Vsako sliko takoj po pretvorbi shrani v ${cfg.imgPath}<id>.${s.format} (obstoječo prepiši), da ostane narejeno, tudi če se delo prekine.`,
    '',
    'Omejitve: piši samo v ' + cfg.imgPath + ' (začasne datoteke v sistemsko začasno mapo). Ne spreminjaj kode in drugih datotek. Ne poganjaj manifesta. Ne commitaj. V repo ne dodajaj npm odvisnosti.',
    'Na koncu za vsak id napiši eno vrstico: id — narejeno/ni narejeno — velikost v KB — število poskusov — opomba.',
    '',
  ];
  for (const it of items) {
    const note = review[it.id]?.s === 'popravi' && review[it.id].note ? `\nPopravek (prejšnja slika ni bila dobra): ${review[it.id].note}` : '';
    lines.push(`## ${it.id} (${it.name})${note}`, '', it.prompt, '');
  }
  return lines.join('\n');
}

/** Zadnje stanje porabe iz dnevnika seje Codexa (JSONL): { h5, week, reset } ali null. */
export function parseUsage(text) {
  const all = [...text.matchAll(/"rate_limits":\{.*?"primary":\{"used_percent":([\d.]+),"window_minutes":(\d+),"resets_at":(\d+)\}(?:,"secondary":\{"used_percent":([\d.]+))?/g)];
  if (!all.length) return null;
  const m = all[all.length - 1];
  return { h5: +m[1], week: m[4] != null ? +m[4] : null, reset: new Date(+m[3] * 1000).toISOString() };
}

/** »5 h: 12 % · teden: 3 % · ponastavitev 14:05« */
export function usageText(u) {
  if (!u) return 'poraba ni znana';
  const t = new Date(u.reset).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Ljubljana' });
  return `5 h: ${u.h5} %${u.week != null ? ` · teden: ${u.week} %` : ''} · ponastavitev ${t}`;
}

const ST_LABEL = { ok: '✅ ok', pregled: '👀 za pregled', popravi: '🔁 popravi', manjka: '⬜ manjka' };

/** STATUS.md */
export function statusMarkdown(cfg, items, images, review, runs = []) {
  const count = { ok: 0, pregled: 0, popravi: 0, manjka: 0 };
  for (const it of items) count[itemState(it.id, images, review)]++;
  const nx = nextItems(items, images, review, 8).map(it => it.id);
  const lines = [
    `# ${cfg.title} — stanje slik`, '',
    `Ustvari: \`node tools/art.mjs status ${cfg.game}\` (ne urejaj ročno). Potek: CLAUDE.md → »Grafika z AI«.`, '',
    `**${items.length} slik:** ✅ ${count.ok} ok · 👀 ${count.pregled} za pregled · 🔁 ${count.popravi} popravi · ⬜ ${count.manjka} manjka`, '',
    nx.length ? `**Naslednji zagon:** \`node tools/art.mjs run ${cfg.game} --next 8\` → ${nx.join(', ')}` : '**Vse slike so narejene.**', '',
  ];
  if (runs.length) {
    lines.push('## Zadnji zagoni', '', '| Čas | Zahtevano | Narejeno | Izid | Poraba Codexa po zagonu |', '|---|---:|---:|---|---|');
    for (const r of runs.slice(-8).reverse()) lines.push(`| ${r.t} | ${r.asked.length} | ${r.done.length} | ${r.result}${r.missing?.length ? ' — manjka: ' + r.missing.join(', ') : ''} | ${r.usage ? usageText(r.usage) : '—'} |`);
    lines.push('');
  }
  let group = null;
  for (const it of items) {
    if (it.group !== group) {
      group = it.group;
      lines.push(`## ${group || '—'}`, '', '| id | ime | stanje | opomba |', '|---|---|---|---|');
    }
    const st = itemState(it.id, images, review);
    const note = [it.draft ? 'osnutek opisa' : '', review[it.id]?.note || ''].filter(Boolean).join('; ');
    lines.push(`| \`${it.id}\` | ${it.name} | ${ST_LABEL[st]} | ${note} |`);
    const nxt = items[items.indexOf(it) + 1];
    if (!nxt || nxt.group !== group) lines.push('');
  }
  return lines.join('\n');
}

/** PROMPTS.md (za ročno risanje, npr. v aplikaciji). */
export function promptsMarkdown(cfg, items, how) {
  const s = cfg.spec;
  const lines = [
    `# ${cfg.title} — prompti`, '',
    `Ustvari: \`node tools/art.mjs prompts ${cfg.game} ${how}\` (ne urejaj ročno; opise popravi v \`${cfg.sourceHint || 'art.config.js'}\`).`, '',
    '## Zahteve za sliko', '',
    `- ${s.aspect} (${s.orientation || 'ležeče'}), **${s.w} × ${s.h} px**, ${s.format.toUpperCase()} ~80, največ **${s.maxKB} KB**${s.alpha ? ', **prozorno ozadje** (alfa)' : ''}.`,
    `- Ime: \`${cfg.imgPath}<id>.${s.format}\`. Potem \`node tools/art.mjs manifest ${cfg.game}\`.`,
    ...(cfg.rules || []).map(r => '- ' + r), '',
  ];
  if (cfg.style) lines.push('## Skupni slog (je že v vsakem promptu)', '', '> ' + cfg.style, ...(cfg.avoid ? ['>', '> ' + cfg.avoid] : []), '');
  lines.push('## Slike', '');
  for (const it of items) lines.push(`### ${it.name} · \`${it.id}\``, '', `${it.group || '—'}${it.meta ? ' · ' + it.meta : ''}${it.draft ? ' · **osnutek — preglej opis**' : ''}`, '', '```text', it.prompt, '```', '');
  return lines.join('\n');
}

/* =====================================================================
   CLI (samo Node)
   ===================================================================== */
export async function cli(argv) {
  const fs = await import('node:fs/promises');
  const { createHash } = await import('node:crypto');
  const { spawn } = await import('node:child_process');
  const os = await import('node:os');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');

  const root = new URL('../', import.meta.url);
  const rootDir = fileURLToPath(root);
  const [cmd, game, ...rest] = argv;
  const usage = () => console.log('Uporaba: node tools/art.mjs status|next|prompts|manifest|review|run <igra> … (opis na vrhu tools/art.mjs)');
  if (!cmd || !game) return usage();

  // <igra> ali <igra>/<podmapa> (več seznamov slik v eni igri, npr. arkana/portreti → games/arkana/art/portreti/)
  const [gameId, sub, extra] = game.split('/');
  if (!/^[a-z0-9-]+$/.test(gameId) || (sub != null && !/^[a-z0-9-]+$/.test(sub)) || extra != null) return console.log(`Neveljavna igra: ${game} (oblika <igra> ali <igra>/<podmapa>)`);
  const artRel = `games/${gameId}/art/${sub ? sub + '/' : ''}`;
  const artDir = new URL(artRel, root);
  const cfg = { ...(await import(new URL('art.config.js', artDir).href)).default };
  cfg.game = game;
  cfg.imgPath = artRel + (cfg.imgDir || 'img/');
  const imgDir = new URL(cfg.imgDir || 'img/', artDir);
  const items = await cfg.items();
  const ids = new Set(items.map(it => it.id));
  const readJson = async (u, d) => { try { return JSON.parse(await fs.readFile(u, 'utf8')); } catch { return d; } };
  const writeJson = (u, o) => fs.writeFile(u, JSON.stringify(o, null, 2) + '\n');
  const reviewUrl = new URL('review.json', artDir), runsUrl = new URL('runs.json', artDir);
  const arg = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : null; };
  const pickIds = (list) => list.split(',').map(id => { const it = items.find(x => x.id === id); if (!it) throw new Error('Ni na seznamu: ' + id); return it; });

  async function scan() {
    await fs.mkdir(imgDir, { recursive: true });
    const names = (await fs.readdir(imgDir)).filter(n => !n.startsWith('.'));
    return Promise.all(names.map(async name => { const buf = await fs.readFile(new URL(name, imgDir)); return { name, buf, hash: createHash('sha1').update(buf).digest('hex').slice(0, 8) }; }));
  }
  async function manifest(quiet) {
    const { images, warn } = buildManifest(await scan(), ids, cfg.spec);
    await fs.writeFile(new URL('index.js', imgDir), manifestJs(images, cfg));
    if (!quiet) { for (const w of warn) console.warn('⚠ ' + w); console.log(`${cfg.imgPath}index.js: ${Object.keys(images).length} slik od ${items.length}.`); }
    return { images, warn };
  }
  async function status(images) {
    images ||= (await manifest(true)).images;
    const md = statusMarkdown(cfg, items, images, await readJson(reviewUrl, {}), await readJson(runsUrl, []));
    await fs.writeFile(new URL('STATUS.md', artDir), md);
    console.log(md.split('\n').filter(l => l.startsWith('**')).join('\n'));
  }

  if (cmd === 'manifest') { const { images } = await manifest(); await status(images); return; }
  if (cmd === 'status') return status();
  if (cmd === 'next') {
    const { images } = await manifest(true);
    const review = await readJson(reviewUrl, {});
    const nx = nextItems(items, images, review, +(rest[0] || 8));
    console.log(nx.length ? nx.map(it => `${it.id}  (${itemState(it.id, images, review)})`).join('\n') : 'Nič — vse slike so narejene.');
    return;
  }
  if (cmd === 'prompts') {
    const { images } = await manifest(true);
    const pick = rest.includes('--all') ? items : arg('--ids') ? pickIds(arg('--ids'))
      : nextItems(items, images, await readJson(reviewUrl, {}), +(arg('--next') || 8));
    const how = rest.includes('--all') ? '--all' : arg('--ids') ? '--ids ' + arg('--ids') : '--next ' + (arg('--next') || 8);
    await fs.writeFile(new URL('PROMPTS.md', artDir), promptsMarkdown(cfg, pick, how));
    console.log(`PROMPTS.md: ${pick.length} slik (${pick.filter(it => it.draft).length} osnutkov opisa).`);
    return;
  }
  if (cmd === 'review') {
    const [list, verdict, ...note] = rest;
    if (!list || !['ok', 'popravi'].includes(verdict)) return console.log('Uporaba: node tools/art.mjs review <igra> <id[,id]> ok|popravi ["opomba"]');
    const { images } = await manifest(true);
    const review = await readJson(reviewUrl, {});
    for (const it of pickIds(list)) {
      if (!images[it.id]) { console.warn(`⚠ ${it.id}: slike ni — preskočeno`); continue; }
      review[it.id] = { s: verdict, v: images[it.id].v, ...(note.length ? { note: note.join(' ') } : {}), t: new Date().toISOString().slice(0, 10) };
    }
    await writeJson(reviewUrl, Object.fromEntries(Object.entries(review).sort()));
    return status(images);
  }
  if (cmd === 'run') {
    const before = (await manifest(true)).images;
    const review = await readJson(reviewUrl, {});
    const pick = arg('--ids') ? pickIds(arg('--ids')) : nextItems(items, before, review, +(arg('--next') || 8));
    if (!pick.length) return console.log('Nič za risati — vse slike so narejene.');
    const prompt = codexPrompt(cfg, pick, review);
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'art-'));
    const last = path.join(tmp, 'last.txt');
    await fs.writeFile(path.join(tmp, 'prompt.md'), prompt);
    console.log(`Codex: ${pick.length} slik → ${pick.map(it => it.id).join(', ')}`);
    if (rest.includes('--dry')) { console.log(`(--dry) Navodilo: ${path.join(tmp, 'prompt.md')}`); return; }
    const t0 = Date.now();
    /* napredek za Orodjarno: slika je narejena, ko se njena datoteka spremeni po začetku zagona */
    const { opravilo } = await import('./lib/napredek.mjs');
    const N = opravilo('slike', `AI slike: ${cfg.title}`, { od: pick.length, n: 0, slike: pick.map(it => ({ id: it.id, ime: it.name })) });
    const poglej = async () => {
      const slike = await Promise.all(pick.map(async it => {
        const f = `${it.id}.${cfg.spec.format}`, st = await fs.stat(new URL(f, imgDir)).catch(() => null);
        return { id: it.id, ime: it.name, ...(st && st.mtimeMs >= t0 ? { p: cfg.imgPath + f, m: Math.round(st.mtimeMs) } : {}) };
      }));
      N.stanje({ slike, n: slike.filter(x => x.p).length, zdaj: slike.find(x => !x.p)?.ime || 'zaključevanje' });
    };
    poglej(); const ura = setInterval(poglej, 3000);
    const out = await new Promise((resolve) => {
      const p = spawn('codex', ['exec', '-s', 'workspace-write', '-C', rootDir, '-o', last, '-'], { shell: process.platform === 'win32', stdio: ['pipe', 'pipe', 'pipe'] });
      let log = '';
      p.stdout.on('data', d => { log += d; process.stdout.write(d); });
      p.stderr.on('data', d => { log += d; process.stderr.write(d); });
      p.on('error', e => resolve({ code: -1, log: log + '\n' + e.message }));
      p.on('close', code => resolve({ code, log }));
      p.stdin.end(prompt);
    });
    clearInterval(ura); await poglej();
    const after = (await manifest(true)).images;
    const done = pick.filter(it => after[it.id] && after[it.id].v !== before[it.id]?.v).map(it => it.id);
    const missing = pick.map(it => it.id).filter(id => !done.includes(id));
    const report = await fs.readFile(last, 'utf8').catch(() => '');
    const limit = LIMIT_RE.test(out.log);
    // poraba: Codex jo zapiše v dnevnik seje (~/.codex/sessions/…/rollout-*.jsonl) — branje ne stane nič
    let usage = null;
    try {
      const sess = path.join(os.homedir(), '.codex', 'sessions');
      const files = [];
      const visit = async d => { for (const e of await fs.readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) await visit(p); else if (e.name.endsWith('.jsonl')) { const st = await fs.stat(p); if (st.mtimeMs >= t0) files.push([st.mtimeMs, p]); } } };
      await visit(sess);
      files.sort((a, b) => b[0] - a[0]);
      for (const [, p] of files) { usage = parseUsage(await fs.readFile(p, 'utf8')); if (usage) break; }
    } catch { /* ni dnevnika — poraba ostane neznana */ }
    const result = !missing.length ? 'vse narejeno' : limit ? 'ustavljeno: zmanjkalo porabe Codexa' : out.code ? `napaka (izhod ${out.code})` : 'delno narejeno';
    const runs = await readJson(runsUrl, []);
    runs.push({ t: new Date().toISOString().slice(0, 16).replace('T', ' '), asked: pick.map(it => it.id), done, missing, result, min: Math.round((Date.now() - t0) / 60000), ...(usage ? { usage } : {}) });
    await writeJson(runsUrl, runs.slice(-50));
    N.konec(!missing.length ? 'ok' : limit ? 'ustavljeno' : 'napaka', `${result} (${done.length} od ${pick.length})`);
    await manifest();
    await status(after);
    console.log(`\n${result}: ${done.length}/${pick.length}${missing.length ? ' — manjka: ' + missing.join(', ') : ''}`);
    console.log(`Poraba Codexa: ${usageText(usage)}`);
    if (report) console.log('\nPoročilo Codexa:\n' + report.trim());
    if (missing.length) process.exitCode = limit ? 3 : 2;
    return;
  }
  usage();
}

if (typeof process !== 'undefined' && /[\\/]art\.mjs$/.test(process.argv?.[1] || '')) {
  await cli(process.argv.slice(2));
}
