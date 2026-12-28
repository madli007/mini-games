// CODEX — codex.mjs: skupno za orodji AI slik (tools/art.mjs) in AI zvoka (tools/zvok.mjs): zagon `codex exec`, prepoznava konca porabe, branje porabe.
// Brez uvozov node: na vrhu, ker art.mjs uvažajo tudi testi v brskalniku.

export const LIMIT_RE = /usage limit|rate.?limit|quota|limit (reached|exceeded)|too many requests|\b429\b|try again (in|at|later)/i;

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

/** Požene Codex v mapi dir z navodilom prompt; last = datoteka za njegovo zadnje sporočilo. Vrne { code, log }. */
export async function zazeniCodex({ dir, prompt, last }) {
  const { spawn } = await import('node:child_process');
  return new Promise((resolve) => {
    const p = spawn('codex', ['exec', '-s', 'workspace-write', '-C', dir, '-o', last, '-'], { shell: process.platform === 'win32', stdio: ['pipe', 'pipe', 'pipe'] });
    let log = '';
    p.stdout.on('data', d => { log += d; process.stdout.write(d); });
    p.stderr.on('data', d => { log += d; process.stderr.write(d); });
    p.on('error', e => resolve({ code: -1, log: log + '\n' + e.message }));
    p.on('close', code => resolve({ code, log }));
    p.stdin.end(prompt);
  });
}

/** Poraba iz dnevnikov sej, spremenjenih po t0 (~/.codex/sessions/…/rollout-*.jsonl) — branje ne stane nič; null, če je ni. */
export async function porabaOd(t0) {
  try {
    const fs = await import('node:fs/promises'), os = await import('node:os'), path = await import('node:path');
    const files = [];
    const visit = async d => { for (const e of await fs.readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) await visit(p); else if (e.name.endsWith('.jsonl')) { const st = await fs.stat(p); if (st.mtimeMs >= t0) files.push([st.mtimeMs, p]); } } };
    await visit(path.join(os.homedir(), '.codex', 'sessions'));
    files.sort((a, b) => b[0] - a[0]);
    for (const [, p] of files) { const u = parseUsage(await fs.readFile(p, 'utf8')); if (u) return u; }
  } catch { /* ni dnevnika — poraba ostane neznana */ }
  return null;
}
