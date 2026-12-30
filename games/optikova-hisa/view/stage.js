/* OPTIKOVA HIŠA — stage.js: prizor ene sobe: register predmetov z materialom za vsako lečo, vidnost namigov in predmetov po stanju,
   mesta za pogled od blizu, prijemi in sprostitev pomnilnika. Kaj je vidno, pove motor (visible), ne soba. */
import * as THREE from 'three';
import { EXIT, isOpen, isSolved, itemOf, sourceOf, visible } from '../engine/room.js';
import { letnice } from './snovi.js';
import { XRAY, isShared, thermal, uvFace, uvLine, xLine } from './lenses.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const PAST = new Set(['oko', 'preteklost']);

export function createStage(room) {
  const scene = new THREE.Scene(), things = [], owned = new Set(), clues = [], items = [], lights = [], walls = [];
  let applied = null, state = null;
  /* Kateri čas kaže kateri pogled (edino mesto). Običajna soba: oko in tri leče danes, rumena leto 1974. Soba leta 1974 (era: 1974): oko in tri leče 1974, rumena danes. */
  const flip = room.era === 1974, NOW = flip ? 'preteklost' : 'oko', THEN = flip ? 'oko' : 'preteklost';
  /** Podoba predmeta, ki obstaja samo v enem času: pusti le poglede tega časa. */
  const only = (look, era) => (era === 'both' ? look : Object.fromEntries(Object.entries(look).filter(([m]) => ((m === 'preteklost') !== flip) === (era === 'past'))));
  const keep = t => { owned.add(t); return t; };

  /** mats: material za vsako lečo; brez vnosa je predmet skoznjo neviden. */
  function reg(obj, mats) { obj.userData.mats = mats; things.push(obj); applied = null; return obj; }
  /** Navaden predmet. era: 'both' | 'now' | 'past'; x: gostota za rentgen; temp: temperatura. */
  function solid(parent, geo, mat, { era = 'both', past = mat, x = 'soft', temp = 0.1, lines = true, cast = true, at = null } = {}) {
    letnice(geo);
    const m = new THREE.Mesh(geo, mat), here = era !== (flip ? 'now' : 'past');                     // here: obstaja v času, v katerem stojim
    reg(m, { [NOW]: era !== 'past' ? mat : null, [THEN]: era !== 'now' ? past : null, toplota: here ? thermal(temp) : null, uv: here ? uvFace : null, rentgen: here && x ? XRAY[x] : null });
    m.castShadow = cast; m.receiveShadow = true;
    if (at) m.position.set(...at);
    if (lines && here) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), uvLine); reg(l, { uv: uvLine, rentgen: x ? xLine : null }); m.add(l); }
    parent.add(m);
    return m;
  }
  /** Samo v rentgenu: žice, zobniki, vsebina. */
  function inner(parent, geo, kind = 'bone', at = null) { const m = reg(new THREE.Mesh(geo, XRAY[kind]), { rentgen: XRAY[kind] }); if (at) m.position.set(...at); parent.add(m); return m; }
  /** Nalepka z masko; look: { leča: [r, g, b] ali temperatura }. Kar je vidno samo v paru, ima ključ 'uv+rentgen' (pairKey) in barvo. */
  function decal(parent, w, h, map, look, [x, y, z] = [0, 0, 0]) {
    const mats = {};
    for (const [mode, c] of Object.entries(look)) {
      const o = { map, transparent: true, depthWrite: false, color: typeof c === 'number' ? new THREE.Color(c, 0, 0) : new THREE.Color(...c) };
      mats[mode] = keep(PAST.has(mode) ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o));
    }
    const m = reg(new THREE.Mesh(new THREE.PlaneGeometry(w, h)), mats);
    keep(m.material); m.position.set(x, y, z); m.renderOrder = 2; m.receiveShadow = true; parent.add(m);
    return m;
  }

  /* ---------- kar je odvisno od stanja ---------- */
  const show = (o, v) => { if (o.userData.mats) o.userData.off = !v; else o.visible = v; };
  /** Namig »uganka/namig«: viden samo, ko ga motor dovoli; early je njegov nadomestek pred časom (npr. zakrita slika). */
  function clue(id, obj, early = null) { if (!room.puzzles.some(p => p.clues.some(c => `${p.id}/${c.id}` === id))) throw new Error(`neznan namig ${id}`); clues.push({ id, obj, early }); return obj; }
  /** Predmet: at = na svojem mestu, used = vstavljen v ključavnico; spot = kje ga igralec vzame. */
  function item(id, { at, used = null, spot }) { items.push({ id, at, used, spot }); }
  function apply(mode, pair) {
    const now = new Set(visible(room, state, pair ? pair.split('+') : mode === 'oko' ? null : mode)), any = new Set([null, ...room.lenses, ...(room.pairs || [])].flatMap(l => visible(room, state, l)));
    for (const c of clues) { show(c.obj, now.has(c.id)); if (c.early) show(c.early, !any.has(c.id)); }
    for (const i of items) {
      const from = sourceOf(room, i.id), at = state.items[i.id];
      show(i.at, at === 'mesto' && (from === 'start' || isSolved(state, from) || isOpen(room, state, from)));        // rentgen ga pred časom ne izda
      if (i.used) show(i.used, at === EXIT || room.puzzles.some(p => p.id === at));
    }
    for (const l of lights) l.group.visible = (l.era === 'preteklost') === ((mode === 'preteklost') !== flip);
    for (const o of things) { const k = o.userData.mats[mode] || (pair && o.userData.mats[pair]); o.visible = !!k && !o.userData.off; if (k) o.material = k; }
  }

  /* ---------- pogledi od blizu in prijemi ---------- */
  const spots = [], grabs = {};
  const halo = keep(new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv; })()));
  function viewOf(id, parent, at, view) {
    const q = parent.getWorldQuaternion(new THREE.Quaternion()), dir = V(...(view.dir || [0, 0, 1])).normalize().applyQuaternion(q), right = V(1, 0, 0).applyQuaternion(q);
    return { id, center: parent.localToWorld(V(...(view.at || at))), dir, right, up: dir.clone().cross(right), w: view.w, h: view.h, clip: view.clip };
  }
  /** Mesto v sobi. o: { lock (uganka ali 'izhod'), view, solved (pogled po rešitvi), wall, text: { closed, try, use, missing, note, done } } */
  function spot(id, name, parent, at, size, o) {
    const m = new THREE.Mesh(box(...size), keep(new THREE.MeshBasicMaterial())); m.visible = false; m.position.set(...at); m.userData.spot = id; parent.add(m);
    parent.updateWorldMatrix(true, false); m.updateMatrixWorld();
    const spk = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, color: new THREE.Color(1, 0.72, 0.3), opacity: 0 })));
    spk.scale.set(Math.max(size[0], 0.7) * 1.5, Math.max(size[1], 0.7) * 1.5, 1); spk.position.copy(m.position); spk.visible = false; spk.renderOrder = 9; parent.add(spk);
    const s = { id, name, mesh: m, sparkle: spk, wall: o.wall || null, lock: o.lock || null, text: o.text || {}, view: viewOf(id, parent, at, o.view), after: o.solved ? viewOf(id, parent, at, o.solved) : null };
    spots.push(s); grabs[id] ||= [];
    return s;
  }
  /** Prijem v pogledu od blizu. h: { take: predmet } ali { exit: true } ali { when, down, drag, up } (view/locks/). */
  function grab(where, parent, at, size, h) {
    const m = new THREE.Mesh(box(...size), keep(new THREE.MeshBasicMaterial())); m.visible = false; m.position.set(...at); m.userData.grab = h; parent.add(m);
    (grabs[where] ||= []).push(m);
    return m;
  }
  /** Okvir za tipkovnico, viden skozi vse leče. */
  function ring(parent, w, h, at) {
    const g = new THREE.Group(), white = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) })), hot = thermal(1);
    for (const [a, b, x, y] of [[w, 0.008, 0, h / 2], [w, 0.008, 0, -h / 2], [0.008, h, w / 2, 0], [0.008, h, -w / 2, 0]]) { const m = reg(new THREE.Mesh(box(a, b, 0.01)), { oko: white, toplota: hot, uv: white, rentgen: white, preteklost: white }); keep(m.material); m.position.set(x, y, 0); g.add(m); }
    g.position.set(...at); g.visible = false; parent.add(g);
    return g;
  }

  return {
    scene, room, NOW, THEN, only, reg, solid, inner, decal, keep, clue, clues, item, spot, grab, ring, halo, viewOf, spots, grabs, items, lights, walls,
    locks: {}, act() {}, poke() {},                                  // oboje nastavi view/play.js: dejanje; prikaz ključavnice se je spremenil
    get state() { return state; },
    set(s) { state = s; applied = null; },
    /** Pokaže svet skozi lečo; pair doda še predmete, vidne samo v tem paru. Brez sprememb ne naredi nič. */
    look(mode, pair = null) { const key = `${mode}|${pair}`; if (applied !== key) { apply(mode, pair); applied = key; } },
    shadows() { for (const l of lights) l.shadow.needsUpdate = true; },
    /** Stena, za katero je kamera, se skrije. */
    cutWalls(cam) { for (const w of walls) w.g.visible = cam.clone().sub(w.at).dot(w.inward) > 0.02; },
    itemName: id => itemOf(room, id).name,
    /** Vrne sproščene teksture: play.js jih po prvem izrisu naslednje sobe sprosti še enkrat (senčna karta v Three.js zadnjo znova naloži). */
    dispose() {
      const maps = new Set();
      for (const o of things) for (const m of Object.values(o.userData.mats)) if (m) owned.add(m);
      scene.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) owned.add(o.material); if (o.isLight) o.dispose(); });
      for (const m of owned) if (!isShared(m)) { const t = m.isTexture ? m : m.map; if (t) maps.add(t); m.map?.dispose(); m.dispose(); }
      owned.clear(); things.length = 0; scene.clear();
      return maps;
    },
  };
}
