// ORODJARNA — claude.mjs: poraba žetonov Clauda iz lokalnih dnevnikov Claude Code (~/.claude/projects/**/*.jsonl), brez klicev in brez interneta.
// Iz dnevnika vzame samo čas, mapo, sejo in številke porabe, besedila pogovorov nikoli. Datoteke bere naprej od mesta, kjer je končal.
// Zgornji del (brez node: uvozov) je čista logika (testi).
export const URA = 36e5, DNI7 = 7 * 24 * URA;

/** Vrstica dnevnika → { id, t, cwd, seja, novi, izhod, pred } ali null. novi: svež vhod in zapis v predpomnilnik, pred: branje iz predpomnilnika. */
export function vnos(line) {
  if (!line.includes('"usage"')) return null;
  let o; try { o = JSON.parse(line); } catch { return null; }
  const m = o.message, u = m?.usage, t = Date.parse(o.timestamp);
  if (o.type !== 'assistant' || !u || !m.id || !t) return null;
  return { id: m.id, t, cwd: o.cwd || '', seja: o.sessionId || '', novi: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0), izhod: u.output_tokens || 0, pred: u.cache_read_input_tokens || 0 };
}
/** Mapa, v kateri se je seja začela: med delom se lahko premakne v podmapo, ime mape dnevnika (vsi znaki razen črk in števk so -) pa ostane. */
export function koren(cwd, dnevnik) {
  for (let c = cwd; c; c = c.replace(/[\\/]?[^\\/]*$/, '')) if (c.replace(/[^a-zA-Z0-9]/g, '-') === dnevnik) return c;
  return cwd;
}
/** Isti odgovor je v dnevniku večkrat (vrstica na blok, kopije pri nadaljevanju seje): šteje enkrat, z največjim izhodom. */
export function dodaj(vnosi, v) { const p = vnosi.get(v.id); if (!p) vnosi.set(v.id, v); else if (v.izhod > p.izhod) p.izhod = v.izhod; }

/** Ime projekta iz mape; delovno drevo (worktree) je del svojega projekta. */
export function projekt(cwd) { return cwd.replace(/\\/g, '/').replace(/\/\.claude\/worktrees\/.*$/, '').split('/').filter(Boolean).pop() || 'neznano'; }

/** Vsote za okna ter projekti in seje zadnjih 7 dni (največji prvi). */
export function povzetek(vnosi, zdaj) {
  const nic = () => ({ novi: 0, izhod: 0, pred: 0 }), plus = (a, v) => { a.novi += v.novi; a.izhod += v.izhod; a.pred += v.pred; };
  const d = new Date(zdaj), polnoc = +new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const r = { ur5: nic(), danes: nic(), dni7: nic() }, P = new Map(), S = new Map();
  for (const v of vnosi) {
    if (v.t < zdaj - DNI7) continue;
    plus(r.dni7, v); if (v.t >= polnoc) plus(r.danes, v); if (v.t >= zdaj - 5 * URA) plus(r.ur5, v);
    const p = projekt(v.cwd);
    if (!P.has(p)) P.set(p, { ime: p, ...nic() }); plus(P.get(p), v);
    if (!S.has(v.seja)) S.set(v.seja, { projekt: p, od: v.t, do: v.t, ...nic() });
    const s = S.get(v.seja); plus(s, v); s.od = Math.min(s.od, v.t); s.do = Math.max(s.do, v.t);
  }
  const red = m => [...m.values()].sort((a, b) => b.novi + b.izhod - a.novi - a.izhod);
  return { ...r, projekti: red(P).slice(0, 6), seje: red(S).slice(0, 6) };
}

/* ------------------------------------------------------------ branje (samo node) */
const vnosi = new Map(), mesta = new Map(); let bere = null;
export async function osvezi() { return (bere ||= beri().finally(() => { bere = null; })); }
async function beri() {
  const fs = await import('node:fs/promises'), path = await import('node:path'), os = await import('node:os');
  const dir = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects'), meja = Date.now() - DNI7;
  for (const f of await fs.readdir(dir, { recursive: true }).catch(() => [])) {
    if (!f.endsWith('.jsonl')) continue;
    const p = path.join(dir, f), st = await fs.stat(p).catch(() => null);
    let od = mesta.get(p) || 0;
    if (!st || st.mtimeMs < meja || st.size === od) continue;
    if (st.size < od) od = 0;
    const h = await fs.open(p).catch(() => null);
    if (!h) continue;
    try {
      let ostanek = Buffer.alloc(0);
      while (od < st.size) {   // po 4 MB, da strežnik vmes odgovarja; mesto se premakne le za cele vrstice
        const b = Buffer.alloc(Math.min(4 << 20, st.size - od)), { bytesRead } = await h.read(b, 0, b.length, od);
        if (!bytesRead) break;
        od += bytesRead;
        const vse = Buffer.concat([ostanek, b.subarray(0, bytesRead)]), n = vse.lastIndexOf(10) + 1;
        for (const l of vse.toString('utf8', 0, n).split('\n')) { const v = vnos(l); if (v && v.t >= meja) { v.cwd = koren(v.cwd, f.split(path.sep)[0]); dodaj(vnosi, v); } }
        ostanek = vse.subarray(n);
      }
      mesta.set(p, od - ostanek.length);
    } finally { await h.close(); }
  }
  for (const [id, v] of vnosi) if (v.t < meja) vnosi.delete(id);
  return povzetek(vnosi.values(), Date.now());
}
