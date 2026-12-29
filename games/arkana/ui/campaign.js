/* =====================================================================
   ARKANA — kampanja »Dežela arkan«: ilustriran zemljevid (SVG), uvod nasprotnika z dialogom,
   izbira decka, skrinje, trgovec, prikaz nagrad. Samo online (strežnik: arkana_campaign_*).
   Podatki: campaign/data.js · pravila in izračuni: campaign/logic.js · dvoboj: game.js → DuelView.
   ===================================================================== */
import { odlomekSefa } from '../cards/zgodbe-pravila.js';
import { REGIONS, NODES, NODE, PERSONA_ICON, isDuel } from '../campaign/data.js';
import * as L from '../campaign/logic.js';
import { artInner } from '../art/art.js';
import { CARD } from '../cards/index.js';
import { PORTRAIT_IMAGES } from '../art/portreti/img/index.js';
import { REGION_IMAGES } from '../art/pokrajine/img/index.js';
import { portraitId } from '../art/kampanja.js';
import { cardHTML, esc } from './card.js';
import { deckCardHTML } from './deckcard.js';
import { col, applyState, errText } from '../collection.js';
import { withProfileNote } from '../../../shared/role.js';
import * as SND from '../sound.js';

/* ------------------------------------------------------------ stanje (s strežnika) */
export const camp = { loaded: false, progress: {}, offers: {}, replay: { left: L.REPLAY_PER_DAY, per_day: L.REPLAY_PER_DAY }, today: null, err: null };

/** Napredek s strežnika { vozlišče: [zmage, zvezdice, dan] } → { vozlišče: { wins, stars, day } }. */
export function normProgress(p) {
  const out = {};
  for (const [k, v] of Object.entries(p || {})) out[k] = Array.isArray(v) ? { wins: v[0] | 0, stars: v[1] | 0, day: v[2] || null } : v;
  return out;
}
export function applyCamp(r) {
  if (!r || typeof r !== 'object') return camp;
  if (r.progress) camp.progress = normProgress(r.progress);
  if (r.offers) camp.offers = r.offers;
  if (r.replay) camp.replay = r.replay;
  if (r.today) camp.today = r.today;
  camp.loaded = true;
  camp.err = null;
  const { progress, offers, replay, today, granted, ...rest } = r;
  applyState(rest);
  return camp;
}
export async function loadCampaign(hub) {
  try { applyCamp(await hub.arkana('campaign_state')); }
  catch (e) { camp.err = e; console.warn('[arkana] kampanja', e.code || e.message); }
  return camp;
}

/* ------------------------------------------------------------ besedila */
export const PERSONA = {
  agresiven: ['Agresiven', 'Napada, kjer le more, in ne varčuje z vitalnostjo.'],
  previden: ['Previden', 'Brani se, postavlja zid in čaka na tvojo napako.'],
  zankar: ['Zankar', 'Polje polni z zankami. Ne napadaj na slepo.'],
  kombo: ['Kombo', 'Zbira daritve za velika bitja. Ustavi ga, preden jih prikliče.'],
  kaoticen: ['Kaotičen', 'Nepredvidljiv — včasih genialen, včasih ne.'],
  uravnotezen: ['Uravnotežen', 'Igra pametno, brez posebnosti.'],
};
export const LEVEL_NAME = { vajenec: 'Vajenec', vesc: 'Vešč', mojster: 'Mojster' };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** Zakaj je vozlišče zaklenjeno (prvi manjkajoči pogoj). */
export function reqText(node, progress) {
  for (const id of node.req?.nodes || []) if (!L.won(progress, id)) return `Najprej premagaj: ${NODE[id].name}.`;
  const q = node.req?.stars;
  if (q) { const have = L.regionStars(progress, q.region); if (have < q.n) return `Potrebuješ ${q.n} ★ v pokrajini ${REGIONS.find(r => r.id === q.region).name} (imaš ${have}).`; }
  return '';
}

/* ------------------------------------------------------------ slike kampanje (art/portreti, art/pokrajine; node tools/art.mjs … arkana/portreti)
   Rezerva: brez slike, ob napaki nalaganja (onerror) ali v nastavitvi »Ilustracije: klasične« (body.ak-svgart) ostane SVG. */
const PORTRAIT_BASE = new URL('../art/portreti/img/', import.meta.url).href;
const REGION_BASE = new URL('../art/pokrajine/img/', import.meta.url).href;
const SAFE = /^[a-z0-9-]+\.(webp|png|jpe?g)$/;
const imgUrl = (base, im) => (im && SAFE.test(im.f || '') ? `${base}${im.f}?v=${encodeURIComponent(im.v || '')}` : '');
/** URL portreta nasprotnika (ali ''). */
export const portraitUrl = (node, images = PORTRAIT_IMAGES) => imgUrl(PORTRAIT_BASE, images[portraitId(node)]);
/** URL ozadja pokrajine (ali ''). */
export const regionUrl = (regionId, images = REGION_IMAGES) => imgUrl(REGION_BASE, images[regionId]);

/* ------------------------------------------------------------ portret (rezerva: isti generator kot karte) */
let pid = 0;
const npcCard = node => ({ id: 'npc-' + node.id, type: 'bitje', rod: node.rod, element: node.element, art: node.art || {} });
export function portraitHTML(node, cls = '') {
  const src = portraitUrl(node);
  return `<div class="ak-portrait ak-bg-${esc(node.element)} ${cls}"><svg viewBox="30 0 140 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${artInner(npcCard(node), 'pp' + (++pid))}</svg>${src ? `<img class="ak-artimg" src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">` : ''}</div>`;
}

/* ------------------------------------------------------------ zemljevid */
const W = 360, RH = 340;
const DUEL_POS = [[72, 84], [212, 110], [102, 180], [256, 220], [176, 290]];
const SIDE_POS = { merchant: [314, 58], izziv: [44, 254], chest: [318, 292] };
const THEME = {
  gozd: ['#16301c', '#2c5432'], barje: ['#1b2c36', '#3a5862'], kras: ['#3a3528', '#6b6046'], gore: ['#263452', '#6c84a6'], grad: ['#120e1e', '#2e2442'], jezero: ['#1c1a34', '#2f5a68'],
};
function rnd(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

/** Okras pokrajine (deterministično iz id-ja). */
function decor(R, y0) {
  const r = rnd('map:' + R.id), out = [];
  const spots = n => Array.from({ length: n }, () => [r() * W, y0 + 34 + r() * (RH - 40)]);
  const far = ([x, y]) => [...DUEL_POS, ...Object.values(SIDE_POS)].every(([a, b]) => Math.hypot(a - x, y0 + b - y) > 34);
  if (R.theme === 'gozd') for (const [x, y] of spots(46).filter(far)) { const s = 8 + r() * 10; out.push(`<path d="M${x} ${y - s * 2} L${x + s} ${y} L${x - s} ${y}Z" fill="${r() < .5 ? '#2f6a3a' : '#24563a'}" opacity=".9"/><rect x="${x - 1.5}" y="${y}" width="3" height="${s * .5}" fill="#4a3424"/>`); }
  if (R.theme === 'barje') {
    for (const [x, y] of spots(30).filter(far)) out.push(`<path d="M${x} ${y} q 2 -14 -2 -22 M${x + 4} ${y} q 1 -10 4 -16" stroke="#6f8f6a" stroke-width="1.6" fill="none"/>`);
    for (let i = 0; i < 6; i++) out.push(`<ellipse cx="${r() * W}" cy="${y0 + 40 + r() * (RH - 60)}" rx="${50 + r() * 60}" ry="${8 + r() * 8}" fill="#cfe6ee" opacity=".09"/>`);
    out.push(`<path d="M0 ${y0 + 150} q 90 -30 180 0 t 180 0" stroke="#4f7f92" stroke-width="5" fill="none" opacity=".45"/>`);
  }
  if (R.theme === 'kras') {
    for (const [x, y] of spots(26).filter(far)) out.push(`<ellipse cx="${x}" cy="${y}" rx="${4 + r() * 8}" ry="${3 + r() * 4}" fill="#9c9278" opacity=".55"/>`);
    for (const [x, y] of spots(6).filter(far)) out.push(`<ellipse cx="${x}" cy="${y}" rx="18" ry="9" fill="#2a2418" opacity=".45"/>`);
    for (let i = 0; i < 4; i++) { const y = y0 + 50 + r() * (RH - 80); out.push(`<path d="M${r() * 80} ${y} q 30 -6 60 0" stroke="#e8f0ff" stroke-width="1.2" fill="none" opacity=".35"/>`); }
  }
  if (R.theme === 'gore') for (const [x, y] of spots(20).filter(far)) { const s = 14 + r() * 20; out.push(`<path d="M${x - s} ${y} L${x} ${y - s * 1.3} L${x + s} ${y}Z" fill="#4c5d7a"/><path d="M${x - s * .32} ${y - s * .88} L${x} ${y - s * 1.3} L${x + s * .32} ${y - s * .88} L${x + s * .1} ${y - s * .78} L${x - s * .12} ${y - s * .92}Z" fill="#f2f6ff"/>`); }
  if (R.theme === 'jezero') {
    out.push(`<path d="M0 ${y0 + 120} Q70 ${y0 + 50} 150 ${y0 + 46} T360 ${y0 + 118} V${y0 + 200} H0Z" fill="#141228" opacity=".6"/><ellipse cx="150" cy="${y0 + 52}" rx="90" ry="13" fill="#cfd8ee" opacity=".16"/>`);
    out.push(`<path d="M0 ${y0 + 210} Q120 ${y0 + 180} 240 ${y0 + 206} T360 ${y0 + 200} V${y0 + RH} H0Z" fill="#3f8a9a" opacity=".35"/>`);
    for (let i = 0; i < 9; i++) { const x = r() * W, y = y0 + 216 + r() * (RH - 226); out.push(`<path d="M${x} ${y} q 14 -5 28 0" stroke="#bfe8f0" stroke-width="1.4" fill="none" opacity=".4"/>`); }
    for (const [x, y] of spots(22).filter(far)) out.push(`<path d="M${x} ${y} q 1 -12 -2 -20 M${x + 4} ${y} q 0 -10 3 -16" stroke="#7a8f5a" stroke-width="1.5" fill="none" opacity=".7"/>`);
    for (const [x, y] of spots(9).filter(far)) out.push(`<circle cx="${x}" cy="${y}" r="5" fill="#c8ffd0" opacity=".15"/><circle cx="${x}" cy="${y}" r="1.6" fill="#e8ffd8" opacity=".8"/>`);
  }
  if (R.theme === 'grad') {
    const cx = 290, cy = y0 + 150;
    out.push(`<path d="M${cx - 40} ${cy} v-40 h10 v-10 h8 v10 h12 v-26 l10 -14 l10 14 v26 h12 v-10 h8 v10 h10 v40Z" fill="#0b0814" opacity=".75"/>`);
    for (let i = 0; i < 40; i++) out.push(`<circle cx="${r() * W}" cy="${y0 + r() * RH}" r="${.6 + r() * 1.4}" fill="#e8f2ff" opacity="${.25 + r() * .5}"/>`);
  }
  return out.join('');
}

function nodePos(node) {
  const ri = REGIONS.findIndex(r => r.id === node.region);
  const [x, y] = isDuel(node) && node.kind === 'duel' ? DUEL_POS[node.boss ? 4 : node.order - 1] : SIDE_POS[node.kind];
  // zadnja pokrajina nima pasu pod sabo: šef malo višje, da ime ni odrezano
  return [x, ri * RH + y - (node.boss && ri === REGIONS.length - 1 ? 16 : 0)];
}
const reqFrom = node => (node.req?.nodes?.length ? NODE[node.req.nodes[node.req.nodes.length - 1]] : NODES.find(n => n.region === node.region && n.kind === 'duel' && n.order === 1));

function nodeSVG(node, P, today) {
  const st = L.nodeState(node, P, today);
  const [x, y] = nodePos(node);
  const boss = !!node.boss;
  const rr = node.kind === 'duel' ? (boss ? 29 : 23) : 19;
  const label = node.kind === 'duel' ? node.name : node.kind === 'izziv' ? node.challenge : node.name;
  const sm = P[node.id]?.stars | 0;
  const stars = isDuel(node) ? `<text y="${rr + 13}" text-anchor="middle" class="ak-mstars">${[1, 2, 4].map(b => `<tspan class="${sm & b ? 'on' : ''}">★</tspan>`).join('')}</text>` : '';
  let inner;
  if (node.kind === 'duel') {
    const card = npcCard(node);
    const src = st === 'locked' ? '' : portraitUrl(node);
    const img = src ? `<image class="ak-mimg" href="${esc(src)}" x="${3 - rr}" y="${3 - rr}" width="${(rr - 3) * 2}" height="${(rr - 3) * 2}" preserveAspectRatio="xMidYMid slice" decoding="async" onerror="this.remove()"/>` : '';
    inner = `<clipPath id="mc-${node.id}"><circle r="${rr - 3}"/></clipPath><g clip-path="url(#mc-${node.id})"><svg x="${-rr}" y="${-rr}" width="${rr * 2}" height="${rr * 2}" viewBox="40 6 120 120" preserveAspectRatio="xMidYMid slice">${artInner(card, 'mp-' + node.id)}</svg>${img}</g>`;
  } else {
    const ic = node.kind === 'merchant' ? '🛒' : node.kind === 'izziv' ? '🎯' : st === 'done' ? '📭' : '🧰';
    inner = `<text y="7" text-anchor="middle" font-size="19">${ic}</text>`;
  }
  // dolgo ime ob robu zemljevida zamakni navznoter (približna širina napisa)
  const half = label.length * 2.9 + 4;
  const dx = Math.round(Math.min(0, W - x - half) + Math.max(0, half - x));
  const aria = `${label}${st === 'locked' ? ' — zaklenjeno' : st === 'done' ? ' — opravljeno' : ''}`;
  return `<g class="ak-mnode is-${st} ${boss ? 'is-boss' : ''} k-${node.kind}" data-node="${node.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${esc(aria)}">
    ${st === 'open' ? `<circle r="${rr + 6}" class="ak-mpulse"/>` : ''}
    <circle r="${rr}" class="ak-mring"/>${inner}
    ${st === 'locked' ? `<circle r="${rr - 3}" fill="#0a0812" opacity=".62"/><text y="6" text-anchor="middle" font-size="15">🔒</text>` : ''}
    ${boss ? `<text y="${-rr - 4}" text-anchor="middle" font-size="16">👑</text>` : ''}
    ${stars}
    <text x="${dx}" y="${rr + (isDuel(node) ? 26 : 14)}" text-anchor="middle" class="ak-mlabel">${esc(label)}</text>
  </g>`;
}

export function mapSVG(P, today) {
  const H = REGIONS.length * RH;
  const bands = REGIONS.map((R, i) => {
    const y0 = i * RH, [c1, c2] = THEME[R.theme];
    const open = L.regionOpen(R.id, P);
    const s = L.regionStars(P, R.id), m = L.regionMaxStars(R.id);
    const img = !!regionUrl(R.id);
    return `<g class="ak-mregion${img ? ' has-img' : ''}" data-r="${R.id}">
      <defs><linearGradient id="rg-${R.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <g class="ak-mband"><rect x="0" y="${y0}" width="${W}" height="${RH}" fill="url(#rg-${R.id})"/>${decor(R, y0)}</g>
      <rect class="ak-mshade" x="0" y="${y0}" width="${W}" height="${RH}" fill="url(#rshade)"/>
      <text x="12" y="${y0 + 24}" class="ak-mtitle">${ROMAN[R.n]} · ${esc(R.name)}</text>
      <text x="${W - 12}" y="${y0 + 24}" text-anchor="end" class="ak-mtitle ak-mtitle--s">★ ${s}/${m}</text>
      ${open ? '' : `<rect x="0" y="${y0 + 32}" width="${W}" height="${RH - 32}" fill="#05040a" opacity=".45"/>`}
    </g>`;
  }).join('');
  const seg = (a, b, done, side) => {
    const [x1, y1] = nodePos(a), [x2, y2] = nodePos(b);
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18, my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
    return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="ak-mpath ${done ? 'done' : ''} ${side ? 'side' : ''}"/>`;
  };
  const paths = [];
  const duels = NODES.filter(n => n.kind === 'duel');
  for (let i = 1; i < duels.length; i++) paths.push(seg(duels[i - 1], duels[i], L.won(P, duels[i - 1].id), false));
  for (const n of NODES) if (n.kind !== 'duel') { const f = reqFrom(n); if (f) paths.push(seg(f, n, L.isUnlocked(n, P), true)); }
  const shade = '<defs><linearGradient id="rshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05040a" stop-opacity=".55"/><stop offset=".22" stop-color="#05040a" stop-opacity=".22"/><stop offset="1" stop-color="#05040a" stop-opacity=".38"/></linearGradient></defs>';
  return `<svg class="ak-mapsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Zemljevid Dežele arkan">${shade}${bands}<g>${paths.join('')}</g>${NODES.map(n => nodeSVG(n, P, today)).join('')}</svg>`;
}

/** Ozadja pokrajin pod zemljevidom (en pas na pokrajino; ob napaki pas spet pokaže SVG). */
export function mapBgHTML() {
  const n = REGIONS.length;
  const imgs = REGIONS.map((R, i) => { const src = regionUrl(R.id); return src ? `<img class="ak-artimg" style="top:${(100 * i / n).toFixed(4)}%;height:${(100 / n).toFixed(4)}%" src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false" data-r="${R.id}" onerror="var g=this.closest('.ak-map'),r=g&&g.querySelector('.ak-mregion[data-r='+this.dataset.r+']');if(r)r.classList.remove('has-img');this.remove()">` : ''; }).join('');
  return imgs ? `<div class="ak-mbg" aria-hidden="true">${imgs}</div>` : '';
}

/** Naslednje odprto vozlišče glavne poti (za pomik zemljevida). */
export const nextNode = P => NODES.find(n => n.kind === 'duel' && L.nodeState(n, P) === 'open') || null;

/* ------------------------------------------------------------ zaslon kampanje */
/**
 * ctx: { hub, ui, root, onBack(), decks(): [{ key, name, icon, cards, kind: 'preset'|'own'|'sand' }],
 *        lastDeck, owned(), onDuel(node, deckKey), onChanged() }
 */
export function campaignScreen(ctx) {
  const { ui, root } = ctx;
  const P = camp.progress;
  const total = L.totalStars(P), max = REGIONS.reduce((a, R) => a + L.regionMaxStars(R.id), 0);
  const rp = camp.replay || {};
  root.innerHTML = `<section class="ak-screen ak-camp">
    <div class="mg-container mg-row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div class="mg-row"><button class="mg-btn mg-btn--ghost mg-btn--small" data-back>← Meni</button><h2 class="ak-h2" style="margin:0">Dežela arkan</h2></div>
      <div class="mg-row" style="gap:6px;flex-wrap:wrap"><span class="ak-chip">★ ${total}/${max}</span><span class="ak-chip">✦ ${col.st.iskre | 0}</span><span class="ak-chip" title="Nagrajene ponovitve danes">⟳ ${rp.left ?? L.REPLAY_PER_DAY}/${rp.per_day ?? L.REPLAY_PER_DAY}</span></div>
    </div>
    <p class="mg-container mg-small mg-muted" style="margin:4px auto">Šest pokrajin, v vsaki več nasprotnikov in šef. Zvezdice odklenejo izzive in skrinje. Tapni vozlišče na poti.</p>
    <div class="ak-map" data-map>${mapBgHTML()}${mapSVG(P, camp.today)}</div>
  </section>`;
  root.querySelector('[data-back]').onclick = () => { SND.play('click'); ctx.onBack(); };
  const map = root.querySelector('[data-map]');
  const pick = async id => {
    const node = NODE[id];
    if (!node) return;
    SND.play('select');
    if (L.nodeState(node, camp.progress, camp.today) === 'locked') { ui.toast(reqText(node, camp.progress) || 'Še zaklenjeno.', { icon: '🔒' }); return; }
    if (isDuel(node)) { const key = await introModal(ctx, node); if (key) ctx.onDuel(node, key); return; }
    if (node.kind === 'chest') { if (await chestModal(ctx, node)) campaignScreen(ctx); return; }
    if (node.kind === 'merchant') { if (await merchantModal(ctx, node)) campaignScreen(ctx); }
  };
  map.addEventListener('click', e => { const g = e.target.closest('[data-node]'); if (g) pick(g.dataset.node); });
  map.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest('[data-node]'); if (g) { e.preventDefault(); pick(g.dataset.node); } });
  const nx = nextNode(P);
  const target = nx ? map.querySelector(`[data-node="${nx.id}"]`) : null;
  if (target) requestAnimationFrame(() => { const r = target.getBoundingClientRect(); window.scrollTo(0, Math.max(0, window.scrollY + r.top - innerHeight * 0.45)); });
}

/* ------------------------------------------------------------ uvod nasprotnika */
function starsListHTML(node, sm) {
  return `<ul class="ak-starlist">${L.starTexts(node).map((t, i) => `<li class="${sm & (1 << i) ? 'on' : ''}"><span>★</span>${esc(t[0].toUpperCase() + t.slice(1))}</li>`).join('')}</ul>`;
}
function rewardsHTML(node, P) {
  const p = P[node.id];
  const first = !(p?.wins > 0);
  const left = camp.replay?.left ?? L.REPLAY_PER_DAY;
  const parts = [];
  if (first) {
    parts.push(`+${node.reward.iskre} ✦`);
    if (node.reward.packs) parts.push(`${node.reward.packs} ${node.reward.packs === 1 ? 'paketek' : 'paketka'}`);
  } else parts.push(left > 0 ? `ponovitev: +${node.replay} ✦ (danes še ${left})` : 'današnje nagrajene ponovitve so porabljene');
  parts.push(`vsaka nova ★: +${node.starReward} ✦`);
  const cards = first && node.reward.cards.length ? `<div class="ak-rewcards">${node.reward.cards.map(id => `<div class="ak-rewcard">${cardHTML(CARD[id], { size: 's' })}${CARD[id].set === 'kampanja' ? '<small>Ekskluzivno</small>' : ''}</div>`).join('')}</div>` : '';
  return `<div class="ak-rew"><b>${first ? 'Nagrada za prvo zmago' : 'Nagrada'}</b><span>${parts.join(' · ')}</span>${cards}</div>`;
}

export function introModal(ctx, node) {
  const { ui } = ctx;
  const P = camp.progress;
  const sm = P[node.id]?.stars | 0;
  const [pn, pd] = PERSONA[node.persona] || PERSONA.uravnotezen;
  const decks = ctx.decks();
  const own = ctx.owned();
  const rows = decks.map(d => ({ d, probs: L.deckProblems(node, d.cards, { kind: d.kind, owned: own }) }));
  rows.sort((a, b) => (a.probs.length > 0) - (b.probs.length > 0));
  const restr = L.restrictTexts(node);
  const bg = regionUrl(node.region);
  const html = `<div class="ak-intro">
    <div class="ak-intro__top${bg ? ' has-bg' : ''}">${bg ? `<img class="ak-artimg ak-intro__bg" src="${esc(bg)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.parentNode.classList.remove('has-bg');this.remove()">` : ''}${portraitHTML(node, node.boss ? 'is-boss' : '')}
      <div class="ak-intro__who">
        ${node.kind === 'izziv' ? `<small class="ak-ctag">🎯 Izziv · ${esc(node.challenge)}</small>` : node.boss ? '<small class="ak-ctag ak-ctag--boss">👑 Šef pokrajine</small>' : ''}
        <h3>${esc(node.name)}</h3>${node.title && node.kind !== 'izziv' ? `<p class="mg-small mg-muted" style="margin:0">${esc(node.title)}</p>` : ''}
        <p class="mg-small" style="margin:4px 0 0"><span class="ak-ctag" title="${esc(pd)}">${PERSONA_ICON[node.persona] || ''} ${pn}</span> <span class="ak-ctag">${LEVEL_NAME[node.level] || ''}</span></p>
      </div>
    </div>
    <div class="ak-say">${esc(node.dialog.intro)}</div>
    <p class="mg-small mg-muted" style="margin:0">${esc(node.desc || '')} ${esc(pd)}</p>
    ${odlomekSefa(node) ? `<p class="ak-odlomek">📖 ${esc(odlomekSefa(node))} …</p>` : ''}
    ${node.ruleText ? `<div class="ak-rulebox">⚖ <b>Pravilo:</b> ${esc(node.ruleText)}</div>` : ''}
    ${restr.length ? `<div class="ak-rulebox ak-rulebox--r">⛓ <b>Omejitev decka:</b> ${esc(restr.join(' · '))}</div>` : ''}
    ${starsListHTML(node, sm)}
    ${rewardsHTML(node, P)}
    <h4 class="ak-h3" style="margin:6px 0 2px">Izberi deck in začni</h4>
    <div class="ak-dgrid">${rows.map(({ d, probs }) => deckCardHTML(d, {
      on: ctx.lastDeck === d.key && !probs.length,
      desc: d.kind === 'own' ? 'Moj deck · iz zbirke' : undefined,
      bad: probs.length ? probs[0] + (probs.length > 1 ? ` (+${probs.length - 1})` : '') : '',
    })).join('')}</div>
  </div>`;
  return ui.modal({
    title: '', wide: true, html,
    actions: [{ label: 'Nazaj na zemljevid', value: null }],
    onOpen: (box, close) => box.addEventListener('click', async e => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      const row = rows.find(r => r.d.key === b.dataset.deck);
      if (row.probs.length) { SND.play('error'); await ui.modal({ title: 'Ta deck ne gre v dvoboj', html: `<ul>${row.probs.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` }); return; }
      SND.play('click');
      close(row.d.key);
    }),
  });
}

/* ------------------------------------------------------------ skrinja, trgovec */
async function chestModal(ctx, node) {
  const { ui, hub } = ctx;
  const done = L.nodeState(node, camp.progress) === 'done';
  const r = node.reward;
  const parts = [r.packs ? `${r.packs} ${r.packs === 1 ? 'paketek' : 'paketka'}` : '', r.iskre ? `${r.iskre} ✦` : '', r.prah ? `${r.prah} ◇ prahu` : ''].filter(Boolean);
  const v = await ui.modal({
    title: `${done ? '📭' : '🧰'} ${node.name}`,
    html: `<p>${esc(node.desc || '')}</p><p><b>V skrinji:</b> ${parts.join(' · ')}</p>${done ? '<p class="mg-muted">Skrinja je že odprta.</p>' : ''}`,
    actions: done ? [{ label: 'Zapri', value: null }] : [{ label: 'Zapri', value: null }, { label: 'Odpri skrinjo', value: 'open', kind: 'green' }],
  });
  if (v !== 'open') return false;
  try {
    const res = await hub.arkana('campaign_chest', { p_node: node.id });
    applyCamp(res);
    SND.play('craft');
    ui.toast(`Skrinja odprta: ${parts.join(' · ')}`, { icon: '🧰' });
    ctx.onChanged?.('chest', res);
    return true;
  } catch (e) { SND.play('error'); ui.toast(campErr(e), { icon: '⚠' }); return false; }
}

async function merchantModal(ctx, node) {
  const { ui, hub } = ctx;
  const offer = camp.offers?.[node.id];
  const bought = L.nodeState(node, camp.progress, camp.today) === 'done';
  const card = offer && CARD[offer.card];
  const v = await ui.modal({
    title: `🛒 ${node.name}`, wide: true,
    html: `<p class="mg-muted">${esc(node.desc || '')}</p>
      ${card ? `<div class="mg-row" style="gap:12px;align-items:center;flex-wrap:wrap">${cardHTML(card, { size: 'm' })}<div><p><b>Današnja ponudba:</b> ${esc(card.name)}</p><p>Cena: <b>${offer.price} ✦</b> (imaš ${col.st.iskre | 0} ✦)</p>
        <p class="mg-small mg-muted">${bought ? 'Danes si že kupil. Jutri bo nova ponudba.' : 'Ena karta na dan. Ponudba se zamenja ob polnoči.'}</p></div></div>` : '<p>Trgovec danes nima ponudbe.</p>'}`,
    actions: card && !bought ? [{ label: 'Zapri', value: null }, { label: `Kupi za ${offer.price} ✦`, value: 'buy', kind: 'green' }] : [{ label: 'Zapri', value: null }],
  });
  if (v !== 'buy') return false;
  try {
    const res = await hub.arkana('campaign_buy', { p_node: node.id });
    applyCamp(res);
    SND.play('craft');
    ui.toast(`Kupljeno: ${card.name}`, { icon: '🛒' });
    ctx.onChanged?.('buy', res);
    return true;
  } catch (e) { SND.play('error'); ui.toast(campErr(e), { icon: '⚠' }); return false; }
}

export function campErr(e) {
  return {
    locked: 'To vozlišče je še zaklenjeno.',
    already_opened: 'Skrinja je že odprta.',
    already_bought: 'Danes si pri tem trgovcu že kupil.',
    unknown_node: 'Neznano vozlišče kampanje — osveži stran.',
    bad_stars: 'Neveljaven izid dvoboja.',
    bad_summary: 'Zapis dvoboja je prevelik.',
    online_only: withProfileNote('Kampanja deluje samo s povezavo.'),
  }[e?.code] || errText(e);
}

/* ------------------------------------------------------------ med dvobojem: oblaček z dialogom */
/** pic = HTML slike za govorca, ki ni vozlišče kampanje (bot v treningu). Vrne element. */
export function sayBubble(node, text, ms = 3200, pic = null) {
  document.querySelector('.ak-saybub')?.remove();
  const el = document.createElement('div');
  el.className = 'ak-saybub';
  el.innerHTML = `${pic ? `<span class="ak-saybub__pic">${pic}</span>` : portraitHTML(node, 'is-s')}<p><b>${esc(node.name)}:</b> ${esc(text)}</p>`;
  document.body.appendChild(el);
  el.addEventListener('click', () => el.remove());
  setTimeout(() => el.remove(), ms);
  return el;
}

/* ------------------------------------------------------------ rezultat */
/** HTML z nagradami strežnika (granted) in zvezdicami. */
export function campResultHTML(node, { won, stars, granted, err }) {
  const sm = camp.progress[node.id]?.stars | stars;
  const lines = [];
  if (granted) {
    if (granted.iskre) lines.push(`+${granted.iskre} ✦`);
    if (granted.packs) lines.push(`+${granted.packs} ${granted.packs === 1 ? 'paketek' : 'paketka'}`);
    for (const id of granted.cards || []) lines.push(`karta ${CARD[id]?.name || id}`);
  }
  const why = granted?.reason === 'daily_limit' ? 'Današnje nagrajene ponovitve so porabljene (zvezdice se vseeno štejejo).'
    : granted?.reason === 'too_fast' ? 'Ponovitev prehitro po prejšnji — tokrat brez isker.' : '';
  return `<div class="ak-campres">
    ${won ? `<div class="ak-bigstars">${[1, 2, 4].map(b => `<span class="${stars & b ? 'on' : sm & b ? 'old' : ''}">★</span>`).join('')}</div>` : ''}
    ${won ? starsListHTML(node, stars) : ''}
    ${lines.length ? `<p><b>${granted.first ? 'Nagrada za prvo zmago' : 'Nagrada'}:</b> ${esc(lines.join(' · '))}</p>` : ''}
    ${granted?.cards?.length ? `<div class="ak-rewcards">${granted.cards.map(id => `<div class="ak-rewcard">${cardHTML(CARD[id], { size: 'm' })}${CARD[id].set === 'kampanja' ? '<small>Ekskluzivna karta kampanje</small>' : ''}</div>`).join('')}</div>` : ''}
    ${why ? `<p class="mg-small mg-muted">${why}</p>` : ''}
    ${err ? `<p class="ak-warn">Nagrade ni bilo mogoče shraniti: ${esc(err)}</p>` : ''}
  </div>`;
}
