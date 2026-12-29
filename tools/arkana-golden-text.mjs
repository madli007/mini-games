// Kanonični zapis JSON, enak jsonb::text v Postgresu (za primerjave md5 v arkana-golden.mjs in arkana-draft-golden.mjs).
/** Zapis kot jsonb::text (ključi po dolžini, nato po bajtih). */
export function pgText(v) {
  if (Array.isArray(v)) return '[' + v.map(pgText).join(', ') + ']';
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    return '{' + keys.map(k => JSON.stringify(k) + ': ' + pgText(v[k])).join(', ') + '}';
  }
  return JSON.stringify(v);
}
