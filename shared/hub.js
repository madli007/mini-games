/* =====================================================================
   MINI GAMES — hub.js: glavni vhod za igre.

     import { hub, ui } from '../../shared/hub.js';
     await hub.init({ gameId: 'moja-igra' });

   Dokumentacija s primeri: shared/README.md
   ===================================================================== */

import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JS } from './config.js';
import { LocalBackend, codedError } from './adapters/local.js';
import { Room } from './room.js';
import * as U from './util.js';
import * as S from './storage.js';
import * as E from './economy.js';
import * as Q from './quests.js';
import * as K from './cosmetics.js';
import * as A from './advent.js';
import * as ACH from './achievements.js';
import { ui } from './ui.js';
import { installLandscapeFullscreen } from './landscape-mode.js';
import { ROLE, writeRole } from './role.js';

const listeners = new Set();
const questListeners = new Set();
const adventListeners = new Set();
const ADVENT_SAVE_TTL = 20000;   // napredek koledarja: predpomnilnik zapisa s strežnika (ms)

function param(name) {
  try { return new URLSearchParams(location.search).get(name); } catch { return null; }
}

/** Ločena identiteta za testiranje (?igralec=2) — obdrži se pri navigaciji po hubu. */
function identityParam() {
  const v = param('igralec');
  return v && /^[a-z0-9]{1,8}$/i.test(v) ? v : null;
}

/* ---------------------------------------------------------------------
   Vloga zavihka (prompt 104): 'gost' (?gost=1 ali »Igraj kot gost«) ali 'naprava' (?tv=1 ali »📺 Ta naprava je
   samo zaslon«). Določi se OB NALAGANJU modula (pred branjem nastavitev iger) in velja za zavihek (sessionStorage).
   Gost: lokalni adapter in vsa shramba pod predpono mg:gost: (ločeno od offline profila in predpomnilnikov iger).
   --------------------------------------------------------------------- */
// gost: shramba je pod predpono mg:gost: (shared/storage.js to nastavi ob nalaganju)

/** Napaka za dejanja, ki jih naprava (TV) ne sme (XP, kovanci, lestvice …). */
const deviceError = () => codedError('device_forbidden', 'Naprava (TV) nima XP, kovancev, nalog in lestvic.');

/* Dosežki gredo v bazo eden za drugim; vzporedni zapisi v isti profil se lahko zaklenejo (»deadlock detected«).
   Zavrnjena transakcija je razveljavljena v celoti in unlock je idempotenten, zato je ponovitev varna. */
let unlockQ = Promise.resolve();
function queueUnlock(fn) {
  const run = async () => {
    for (let k = 0; ; k++) {
      try { return await fn(); }
      catch (e) {
        if (k >= 3 || !(e.code === '40P01' || /deadlock/i.test(e.message || ''))) throw e;
        await new Promise(r => setTimeout(r, 150 * (k + 1) + Math.random() * 150));
      }
    }
  };
  const p = unlockQ.then(run);
  unlockQ = p.catch(() => {});
  return p;
}

export const hub = {
  /** @type {string|null} id trenutne igre (iz games.json) */
  gameId: null,
  /** @type {'asc'|'desc'} ali je pri tej igri manjši rezultat boljši */
  scoreOrder: 'desc',
  /** @type {'local'|'supabase'|null} kateri adapter teče */
  mode: null,
  /** @type {string|null} zakaj teče offline način (če teče) */
  offlineReason: null,
  /** @type {import('./adapters/types.js').Backend|null} */
  backend: null,
  /** @type {import('./adapters/types.js').Profile|null} */
  profile: null,
  /** @type {Room|null} trenutna soba */
  room: null,
  /** Gost (?gost=1): igra brez vzdevka na lokalnem adapterju, nič v bazi, ne more biti igralec v sobi. */
  guest: ROLE === 'gost',
  /** Naprava / TV (?tv=1): skupni zaslon brez vzdevka; v sobi nikoli sedež; brez XP, kovancev, lestvic. */
  device: ROLE === 'naprava',

  _initPromise: null,

  /**
   * Prijava in nalaganje profila. Če vzdevka še ni, pokaže modal za izbiro.
   * Večkratni klici vrnejo isto obljubo.
   * @param {{gameId?:string, scoreOrder?:'asc'|'desc', requireProfile?:boolean}} [opt]
   *   requireProfile: false → ne pokaži modala (npr. igra, ki hub uporablja le za XP)
   * @returns {Promise<typeof hub>}
   */
  init(opt = {}) {
    if (opt.gameId) { hub.gameId = opt.gameId; installLandscapeFullscreen(); }
    if (opt.scoreOrder) hub.scoreOrder = opt.scoreOrder;
    if (!hub._initPromise) hub._initPromise = hub._init(opt);
    return hub._initPromise;
  },

  async _init({ requireProfile = true } = {}) {
    ui._ensureCss();
    const forceOffline = param('offline') === '1' || hub.guest;
    const identity = identityParam();
    if (SUPABASE_URL && SUPABASE_ANON_KEY && !forceOffline) {
      try {
        const { SupabaseBackend } = await import('./adapters/supabase.js');
        // naprava ima svojo anonimno sejo (mg-auth-tv…), da ne prevzame profila igralca v istem brskalniku
        const ident = hub.device ? 'tv' + (identity ? '-' + identity : '') : identity;
        const b = new SupabaseBackend({ url: SUPABASE_URL, key: SUPABASE_ANON_KEY, lib: SUPABASE_JS, identity: ident });
        await withTimeout(b.init(), 8000);
        hub.backend = b;
        hub.mode = 'supabase';
      } catch (e) {
        console.warn('[hub] Supabase ni dosegljiv, preklop v offline način:', e?.message || e);
        hub.offlineReason = 'Strežnik ni dosegljiv (' + (e?.message || 'napaka') + ').';
      }
    } else {
      hub.offlineReason = hub.guest ? 'Igraš kot gost.' : forceOffline ? 'Vklopljen z ?offline=1.' : 'Supabase ni nastavljen (shared/config.js).';
    }
    if (!hub.backend) {
      const opt = identity ? { userId: 'local-' + (hub.device ? 'tv-' : '') + identity } : {};
      hub.backend = new LocalBackend({ ...opt, device: hub.device });
      await hub.backend.init();
      hub.mode = 'local';
    }
    if (hub.device) {
      hub.profile = await hub.backend.ensureDevice();
    } else if (hub.guest) {
      hub.profile = await hub.backend.ensureGuest();
    } else {
      hub.profile = await hub.backend.getProfile();
      if (!hub.profile && requireProfile) await ui.profileModal({ required: true });
    }
    hub._emitProfile();
    return hub;
  },

  /** Igralec, ki šteje (XP, kovanci, lestvice, naloge): profil, ki ni naprava. */
  get _scoring() { return !!hub.profile && !hub.device; },

  /**
   * Preklopi vlogo zavihka in naloži stran znova: 'gost', 'naprava' ali null (običajni igralec).
   * @param {'gost'|'naprava'|null} role
   * Brez vloge in brez profila se ob nalaganju samo odpre obstoječe okno za vzdevek (prenosa napredka gosta ni).
   */
  switchRole(role) {
    writeRole(role);
    const u = new URL(location.href);
    u.searchParams.delete('gost');
    u.searchParams.delete('tv');
    if (role === 'gost') u.searchParams.set('gost', '1');
    if (role === 'naprava') u.searchParams.set('tv', '1');
    location.replace(u.href);
  },

  /**
   * Ali ta zavihek kaže TV pogled igre: naprava (vedno) ali host je v igri vklopil stikalo »samo zaslon«.
   * Stikalo velja za zavihek in pot igre (sessionStorage), ne za URL — ?tv=1 pomeni napravo.
   */
  tvView() {
    if (hub.device) return true;
    return S.load('tv-view:' + tvKey(), false, 'session') === true;
  },

  /** Nastavi stikalo TV pogleda (naprava ga ne more izklopiti). Vrne veljavno vrednost. */
  setTvView(on) {
    if (hub.device) return true;
    if (on) S.save('tv-view:' + tvKey(), true, 'session'); else S.remove('tv-view:' + tvKey(), 'session');
    return !!on;
  },

  /** Ali teče offline način (localStorage + BroadcastChannel)? */
  get offline() { return hub.mode === 'local'; },

  /** id prijavljenega uporabnika */
  get userId() { return hub.backend?.userId || null; },

  /* ------------------------------ profil ------------------------------ */

  /**
   * Posodobi vzdevek in/ali avatar.
   * @param {{nickname?:string, avatar?:{emoji:string, color:string}}} patch
   * @throws napaka z err.code 'nickname_taken' ali 'invalid'
   */
  async updateProfile({ nickname, avatar } = {}) {
    const nick = (nickname ?? hub.profile?.nickname ?? '').trim();
    const err = U.validateNickname(nick);
    if (err) throw codedError('invalid', err);
    hub.profile = await hub.backend.saveProfile({ nickname: nick, avatar: avatar || hub.profile?.avatar || U.randomAvatar() });
    hub._emitProfile();
    return hub.profile;
  },

  /**
   * Poslušaj spremembe profila (vzdevek, avatar, XP). Pokliče se takoj, če je profil naložen.
   * @param {(p:import('./adapters/types.js').Profile|null) => void} cb
   * @returns {() => void} odjava
   */
  onProfile(cb) {
    listeners.add(cb);
    if (hub.profile) cb(hub.profile);
    return () => listeners.delete(cb);
  },

  _emitProfile() {
    for (const cb of listeners) { try { cb(hub.profile); } catch (e) { console.error(e); } }
  },

  /** Ponovno naloži profil iz baze (npr. po spremembi v drugem zavihku). */
  async refreshProfile() {
    hub.profile = await hub.backend.getProfile();
    hub._emitProfile();
    return hub.profile;
  },

  /* ----------------------------- lestvice ----------------------------- */

  /**
   * Oddaj rezultat za trenutno igro.
   * @param {number} score celo število (pri asc igrah npr. milisekunde)
   * @param {{seed?:string|null, meta?:Object, game?:string}} [opt] seed: npr. hub.dailySeed() za dnevni izziv
   */
  async submitScore(score, { seed = null, meta = {}, game = hub.gameId } = {}) {
    if (!hub._scoring) return null;
    try {
      return await hub.backend.submitScore({ game, score, seed, meta });
    } catch (e) {
      console.warn('submitScore:', e.message);
      ui.toast('Rezultata ni bilo mogoče shraniti.', { icon: '⚠️' });
      return null;
    }
  },

  /**
   * Lestvica (najboljši rezultat vsakega igralca).
   * @param {{seed?:string|null, limit?:number, period?:'all'|'today'|'week', order?:'asc'|'desc', game?:string}} [opt]
   * @returns {Promise<{user_id:string, nickname:string, avatar:Object, score:number, created_at:string}[]>}
   */
  async getLeaderboard({ seed = null, limit = 10, period = 'all', order = hub.scoreOrder, game = hub.gameId } = {}) {
    return hub.backend.getLeaderboard({ game, seed, since: U.periodSince(period), limit, asc: order === 'asc' });
  },

  /**
   * Najboljši posamezni rezultati (BREZ združevanja po igralcu: isti igralec je lahko večkrat), npr. top 10 skokov.
   * mine: true → samo moji rezultati (vse moje igre, ne le najboljša).
   * @param {{seed?:string|null, limit?:number, order?:'asc'|'desc', game?:string, mine?:boolean}} [opt]
   * @returns {Promise<{user_id:string, nickname:string, avatar:Object, equipped:Object, score:number, meta:Object, created_at:string}[]>}
   */
  async getTopScores({ seed = null, limit = 10, order = hub.scoreOrder, game = hub.gameId, mine = false } = {}) {
    return hub.backend.getTopScores({ game, seed, limit, asc: order === 'asc', userId: mine ? hub.userId : null });
  },

  /**
   * Moj najboljši rezultat (ali null).
   * @param {{seed?:string|null, order?:'asc'|'desc', game?:string}} [opt]
   */
  async getMyBest({ seed = null, order = hub.scoreOrder, game = hub.gameId } = {}) {
    return hub.backend.getMyBest({ game, seed, asc: order === 'asc' });
  },

  /* ------------------------------- XP --------------------------------- */

  /**
   * Podeli XP (največ 500 na klic in 5000 na dan). Prikaže »+N XP« in nivo navzgor.
   * @param {number} amount
   * @param {string} [reason]
   * @returns {Promise<{xp:number, granted:number}>}
   */
  async awardXp(amount, reason = '') {
    if (!hub._scoring) return { xp: hub.profile?.xp || 0, granted: 0 };
    try {
      const before = U.level(hub.profile.xp).level;
      const res = await hub.backend.awardXp(amount, reason || hub.gameId || '');
      hub.profile = { ...hub.profile, xp: res.xp, ...(res.coins != null ? { coins: res.coins } : {}) };
      hub._emitProfile();
      if (res.granted > 0) {
        const after = U.level(res.xp).level;
        if (after > before) ui.toast(`Nivo ${after}!${res.level_coins && !hub.guest ? ` +${res.level_coins} 🪙` : ''}`, { icon: '⭐' });
      }
      return res;
    } catch (e) {
      console.warn('awardXp:', e.message);
      return { xp: hub.profile.xp, granted: 0 };
    }
  },

  /**
   * Krivulja nivojev.
   * @param {number} [xp] privzeto XP trenutnega profila
   * @returns {{level:number, current:number, next:number, progress:number}}
   */
  level(xp = hub.profile?.xp || 0) { return U.level(xp); },

  /* ----------------------------- dosežki ------------------------------ */

  /**
   * Odkleni dosežek (enkrat na igralca). Ob prvem odklepu pokaže toast.
   * @param {string} key npr. 'pod-200' (male črke, številke, - in _)
   * @param {{title?:string, icon?:string, game?:string}} [opt] title/icon: samo za ključe, ki jih katalog ne pozna
   * @returns {Promise<boolean>} true, če je bil odklenjen zdaj
   */
  async unlock(key, { title, icon, game = hub.gameId } = {}) {
    // naslov in ikona iz kataloga (shared/achievements.js); podana vrednost le za dinamične/neznane ključe
    const d = ACH.def(game, key);
    if (!d && !ACH.isKnown(game, key) && (hub.offline || param('debug') === '1')) {
      console.warn(`[hub] dosežek ${game}:${key} ni v katalogu shared/achievements.js`);
    }
    title = d?.title || title || key;
    icon = d?.icon || icon || '🏆';
    if (!hub._scoring) return false;
    try {
      const fresh = await queueUnlock(() => hub.backend.unlock({ game, key, title, icon }));
      if (fresh) {
        if (hub.guest) ui.toast(`Dosežek: ${title} (kot gost se ne shrani)`, { icon, duration: 3500 });
        else ui.toast(`Dosežek odklenjen: ${title} · +${E.COINS.ACHIEVEMENT} 🪙`, { icon, duration: 3500, href: hub.link('profile.html#dosezki') });
        await hub.refreshProfile();
        await hub._questEvents([{ name: 'ach' }]);
      }
      return fresh;
    } catch (e) {
      console.warn('unlock:', e.message);
      return false;
    }
  },

  /**
   * Moji dosežki.
   * @param {{game?:string|null}} [opt] game: null = vse igre
   */
  async getAchievements({ game = hub.gameId, userId = hub.userId } = {}) {
    return hub.backend.getAchievements({ game, userId });
  },

  /* ------------------------------ ghosti ------------------------------ */

  /**
   * Shrani posnetek vožnje (ghost). Shrani se le, če je čas boljši od mojega prejšnjega.
   * Supabase: tabela <igra>_ghosts in RPC <igra>_save_ghost (glej supabase/games/krogla.sql).
   * order: 'asc' (privzeto, manj je bolje — čas) ali 'desc' (več je bolje — npr. točke skoka v polju timeMs).
   * @param {{level:string, mirror?:boolean, timeMs:number, data:string, order?:'asc'|'desc', game?:string}} g data: base64 niz (≤ 60.000 znakov)
   * @returns {Promise<{saved:boolean}|null>} null ob napaki
   */
  async saveGhost({ level, mirror = false, timeMs, data, order = 'asc', game = hub.gameId }) {
    if (!hub._scoring) return null;
    try {
      return await hub.backend.saveGhost({ game, level, mirror, timeMs, data, order });
    } catch (e) {
      console.warn('saveGhost:', e.message);
      return null;
    }
  },

  /**
   * Najboljši ghosti proge (brez podatkov): [{ user_id, nickname, avatar, equipped, time_ms, created_at }].
   * order: 'asc' (privzeto, najmanjši time_ms prvi) ali 'desc' (največji prvi).
   * @param {{level:string, mirror?:boolean, limit?:number, order?:'asc'|'desc', game?:string}} q
   */
  async getGhosts({ level, mirror = false, limit = 10, order = 'asc', game = hub.gameId }) {
    try { return await hub.backend.getGhosts({ game, level, mirror, limit, order }); }
    catch (e) { console.warn('getGhosts:', e.message); return []; }
  },

  /**
   * Podatki ghosta enega igralca (privzeto moj): { user_id, time_ms, data } ali null.
   * @param {{level:string, mirror?:boolean, userId?:string, game?:string}} q
   */
  async getGhost({ level, mirror = false, userId = hub.userId, game = hub.gameId }) {
    try { return await hub.backend.getGhost({ game, level, mirror, userId }); }
    catch (e) { console.warn('getGhost:', e.message); return null; }
  },

  /* ------------------------- shranjen napredek igre (kariera) ------------------------- */
  // En JSON zapis na (igralec, igra, slot): kariera, nadgradnje, zvezdice … — sledi igralcu na vse naprave.
  // Supabase: skupna tabela game_saves (supabase/schema.sql), branje in pisanje le svojih vrstic.
  // Sinhronizacija lokalnih ključev igre z enim zapisom: shared/progress.js (cloudSync).
  // Offline: localStorage (db:saves). data ≤ 60.000 znakov kot JSON; rev = števec različic (večji je novejši).

  /**
   * Moj shranjen napredek: { data, rev, updated_at } ali null (ni zapisa ali napaka).
   * @param {{slot?:string, game?:string}} [q]
   */
  async loadSave({ slot = 'main', game = hub.gameId } = {}) {
    if (!hub.userId) return null;
    try { return await hub.backend.loadSave({ game, slot }); }
    catch (e) { console.warn('loadSave:', e.message); return null; }
  },

  /**
   * Shrani napredek (prepiše prejšnjega). Vrne true ob uspehu, false ob napaki (npr. brez povezave).
   * @param {any} data JSON (≤ 60.000 znakov)
   * @param {{slot?:string, rev?:number, game?:string}} [opt]
   */
  async writeSave(data, { slot = 'main', rev = 0, game = hub.gameId } = {}) {
    if (!hub.userId) return false;
    try { await hub.backend.writeSave({ game, slot, data, rev }); return true; }
    catch (e) { console.warn('writeSave:', e.message); return false; }
  },

  /* ------------------------- objavljene proge igralcev ------------------------- */
  // Supabase: tabela <igra>_custom_levels, RPC <igra>_publish_level in <igra>_level_played
  // (glej supabase/games/krogla.sql). Lestvica proge: submitScore s seedom 'custom:<id>'.
  // Napake (e.code): invalid_level, level_too_big, too_many_levels, no_profile, not_authenticated.

  /**
   * Objavi progo (ali posodobi mojo objavo z istim hash).
   * @param {{name:string, hash:string, data:Object, devMs:number, replace?:string|null, game?:string}} p
   *   hash: 8 hex znakov (oblika proge), replace: id moje starejše objave, ki jo ta nadomesti
   * @returns {Promise<{id:string, updated:boolean}>}
   */
  async publishLevel({ name, hash, data, devMs, replace = null, game = hub.gameId }) {
    if (!hub.profile) throw Object.assign(new Error('Najprej izberi vzdevek.'), { code: 'no_profile' });
    if (hub.device) throw deviceError();
    return hub.backend.publishLevel({ game, name, hash, data, devMs: Math.round(devMs), replace });
  },

  /**
   * Seznam objavljenih prog (brez podatkov): [{ id, user_id, name, hash, dev_ms, width, depth, plays, created_at,
   * nickname, avatar, equipped }]. sort: 'new' | 'popular' | 'likes' | 'hard' (delež zmag, samo Alu obramba); userId: le proge tega igralca.
   * extra: dodatni stolpci igre (npr. ['theme', 'likes'] pri Motoristu; 'likes' je pogoj za sort 'likes').
   */
  async listLevels({ sort = 'new', limit = 50, userId = null, extra = [], game = hub.gameId } = {}) {
    return hub.backend.listLevels({ game, sort, limit, userId, extra });
  },

  /** Ena objavljena proga s podatki ({ …, data }) ali null. */
  async getLevel(id, { extra = [], game = hub.gameId } = {}) {
    return hub.backend.getLevel({ game, id, extra });
  },

  /** Všečkaj objavljeno progo (Motorist) ali všeček umakni → novo število všečkov (ali null). */
  async likeLevel(id, on = true, { game = hub.gameId } = {}) {
    if (!hub._scoring) return null;
    try { return await hub.backend.likeLevel({ game, id, on }); }
    catch (e) { console.warn('likeLevel:', e.message); return null; }
  },

  /** Id-ji objavljenih prog, ki sem jih všečkal. */
  async myLikes({ game = hub.gameId } = {}) {
    try { return await hub.backend.myLikes({ game }); } catch (e) { console.warn('myLikes:', e.message); return []; }
  },

  /** Id objavljene proge tedna (izbere jo strežnik); null = ta teden uradna proga ali brez strežnika. */
  async weeklyLevel({ game = hub.gameId } = {}) { return hub.backend.weeklyLevel({ game }); },

  /**
   * Konec igre na objavljenem nivoju: poskus in morebitna zmaga (Alu obramba; RPC <igra>_level_result).
   * → { plays, tries, wins } (igralci, vsi poskusi, igralci z zmago) ali null. Avtorjeve igre ne štejejo.
   */
  async levelResult(id, won, { game = hub.gameId } = {}) {
    if (!hub._scoring) return null;
    try { return await hub.backend.levelResult({ game, id, won: !!won }); }
    catch (e) { console.warn('levelResult:', e.message); return null; }
  },

  /** Prijavi neprimeren nivo (enkrat na igralca; po treh prijavah se skrije vsem razen avtorju). → true, če je zabeleženo. */
  async reportLevel(id, { game = hub.gameId } = {}) {
    if (!hub._scoring) return false;
    try { return await hub.backend.reportLevel({ game, id }); }
    catch (e) { console.warn('reportLevel:', e.message); return false; }
  },

  /** Izbriši svojo objavo. */
  async deleteLevel(id, { game = hub.gameId } = {}) {
    return hub.backend.deleteLevel({ game, id });
  },

  /** Zabeleži igranje objavljene proge (vsak igralec šteje enkrat). Napake se ne javijo. */
  async levelPlayed(id, { game = hub.gameId } = {}) {
    if (!hub._scoring) return false;
    try { return await hub.backend.levelPlayed({ game, id }); }
    catch (e) { console.warn('levelPlayed:', e.message); return false; }
  },

  /* ------------------------------ kovanci ----------------------------- */

  /** Trenutno stanje kovancev. */
  get coins() { return hub.profile?.coins || 0; },

  _setCoins(coins) {
    if (coins == null || !hub.profile) return;
    hub.profile = { ...hub.profile, coins };
    hub._emitProfile();
  },

  /**
   * Sporoči odigrano igro: kovanci (igra, zmaga v multiplayerju, niz dni) in napredek nalog.
   * Pokliči PO VSAKI odigrani igri (solo in multiplayer), enkrat na igralca.
   * @param {{won?:boolean, players?:number, score?:number|null, daily?:boolean, game?:string}} [r]
   *   won: zmaga (šteje le pri players ≥ 2) · players: število igralcev · score: rezultat (za naloge)
   *   daily: odigran dnevni izziv
   * @returns {Promise<{coins:number, granted:number, streak:number, streak_bonus:number, capped:boolean}|null>}
   *   capped: nagrado za igro je ustavila dnevna meja igranja
   */
  async reportGame({ won = false, players = 1, score = null, daily = false, game = hub.gameId } = {}) {
    if (!hub._scoring || !game) return null;
    let res = null;
    try {
      // score in koda sobe gresta v dnevnik iger (play_log, letni povzetek)
      const room = hub.room && !hub.room.left ? hub.room.code : null;
      res = await hub.backend.reportGame({ game, won: !!won, players: Math.max(1, players | 0), score, room });
      if (hub.guest) return res;   // gost: lokalno, brez kovancev in nalog v UI
      hub._setCoins(res.coins);
      if (res.streak_bonus > 0) ui.toast(`Niz ${U.plural(res.streak, 'dan', 'dneva', 'dnevi', 'dni')}: +${res.streak_bonus} 🪙`, { icon: '🔥', duration: 3000 });
      const g = (res.game || 0) + (res.win || 0);
      if (g > 0) ui.toast(`+${g} 🪙`, { icon: '🪙', duration: 1800 });
      if (res.capped && S.load('coin-cap-day') !== U.dailySeed()) {
        S.save('coin-cap-day', U.dailySeed());
        ui.toast(`Dosežena dnevna meja kovancev za igranje (${E.COINS.PLAY_PER_DAY}). Naloge še vedno prinašajo kovance.`, { icon: 'ℹ️', duration: 5000 });
      }
    } catch (e) {
      console.warn('reportGame:', e.message);
    }
    await hub._questEvents(Q.gameEvents({ game, won, players, score, daily }));
    return res;
  },

  /**
   * Sporoči poseben dogodek za naloge (npr. hub.reportEvent('reakcija:avg', 231)).
   * @param {string} name 'igra:ime' (male črke, številke, : - _)
   * @param {number} [value]
   * @param {{times?:number}} [opt] times: dogodek se zgodi večkrat (npr. 55 ponovljenih korakov), v enem klicu (≤ 100)
   */
  async reportEvent(name, value = 1, { times = 1 } = {}) {
    if (!hub._scoring || hub.guest || !/^[a-z0-9:_-]{2,40}$/.test(name || '')) return;
    const n = Math.max(0, Math.min(100, times | 0));
    if (!n) return;
    await hub._questEvents(Array.from({ length: n }, () => ({ name, value })));
  },

  /**
   * Bonus kovanci iz igre (največ 100 na klic, skozi dnevno mejo igranja 120).
   * @returns {Promise<{coins:number, granted:number}>}
   */
  async awardCoins(amount, reason = '', ref = null) {
    if (!hub._scoring || hub.guest) return { coins: hub.coins, granted: 0 };
    try {
      const res = await hub.backend.awardCoins(amount, reason || hub.gameId || '', ref);
      hub._setCoins(res.coins);
      return res;
    } catch (e) {
      console.warn('awardCoins:', e.message);
      return { coins: hub.coins, granted: 0 };
    }
  },

  /* ------------------------------ kazino ------------------------------ */
  // Samo s Supabaseom; offline oba klica vržeta napako s kodo 'online_only'.

  /** Žetoni, dnevni dvig, statistika in funkcije v teku: { chips, refill, stats, machines, states, exchange }. */
  kazinoState() { return hub.device ? Promise.reject(deviceError()) : hub.backend.kazinoState(); },

  /**
   * En vrtljaj; izid izračuna strežnik.
   * @throws err.code not_enough_chips · bad_bet · too_fast · daily_limit · unknown_machine · online_only
   */
  kazinoSpin(machine, bet) { return hub.device ? Promise.reject(deviceError()) : hub.backend.kazinoSpin({ machine, bet }); },

  /**
   * Razkrij kamen v čakajočem bonusu; ob zadnjem strežnik izplača.
   * @throws err.code no_bonus · bad_pick · online_only
   */
  kazinoBonusReveal(machine, pick) { return hub.backend.kazinoBonusReveal({ machine, pick }); },

  /**
   * Zamenjaj kovance v žetone (20 → 1.000, 3-krat na dan). Obratne smeri ni.
   * @throws err.code not_enough_coins · exchange_limit · online_only
   */
  async kazinoExchange() {
    await hub._needProfile();
    if (hub.device) throw deviceError();
    const r = await hub.backend.kazinoExchange();
    hub._setCoins(r.coins);
    return r;
  },

  /** Skupni bazen in zadnji zadetek: { pool, last }. */
  kazinoJackpot() { return hub.backend.kazinoJackpot(); },

  /** Lestvica kazina (podatki s strežnika, ne »na časten način«). */
  kazinoLeaderboard() { return hub.backend.kazinoLeaderboard(); },

  /** Nekdo je zadel jackpot (podatke preberi s kazinoJackpot). Vrne odjavo. */
  onKazinoJackpot(cb) { return hub.backend.onKazinoJackpot(cb); },

  /* ------------------------------ arkana (zbirka) ---------------------- */
  // Iskre ✦, paketki, zbirka in prah Arkane: samo s Supabaseom (supabase/games/arkana.sql), offline 'online_only'.

  /**
   * RPC arkana_<fn>: 'state' · 'starter' {p_deck} · 'open_pack' {p_set, p_count} · 'reward' {p_kind, p_level} ·
   * 'dismantle' {p_items} · 'craft' {p_card} · 'album' {p_user} · kampanja: 'campaign_state' ·
   * 'campaign_win' {p_node, p_stars, p_summary} · 'campaign_chest' {p_node} · 'campaign_buy' {p_node} · tržnica (prompt 76):
   * 'market' · 'market_list' {p_card, p_finish, p_price} · 'market_cancel'/'market_buy' {p_listing} · 'trade_state' ·
   * 'trade_offer' {p_to, p_give, p_give_iskre, p_want, p_want_iskre, p_msg, p_parent} · 'trade_accept'/'trade_decline'/'trade_cancel' {p_offer} ·
   * 'mail_seen' · 'traders'. Iskre so zaprt sistem (brez kovancev).
   * @throws err.code locked · already_opened · already_bought · unknown_node · bad_stars · not_enough_iskre · not_enough_prah · too_fast · daily_limit ·
   *   not_owned · not_craftable · craft_max · already_started · online_only …
   */
  async arkana(fn, args = {}) {
    if (fn !== 'album') await hub._needProfile();
    if (hub.device && fn !== 'album') throw deviceError();
    const r = await hub.backend.arkana(fn, args);
    if (r && typeof r.coins === 'number') hub._setCoins(r.coins);
    return r;
  },

  /* ------------------------------ naloge ------------------------------ */

  _games: null,
  _gamesCached() {
    if (!hub._games) hub._games = hub.games().catch(() => []);
    return hub._games;
  },

  /** Današnje definicije nalog (3 dnevne + 2 tedenski). */
  async _questDefs(day = U.dailySeed()) {
    return Q.questsFor(day, await hub._gamesCached());
  },

  /**
   * Naloge s stanjem.
   * @returns {Promise<{id:string, slot:string, text:string, target:number, progress:number, done:boolean, claimed:boolean, reward:number, period:string}[]>}
   */
  async getQuests() {
    const defs = await hub._questDefs();
    if (!hub.profile) return defs.map(q => ({ ...q, progress: 0, data: {}, done: false, claimed: false }));
    const periods = [...new Set(defs.map(q => q.period))];
    let rows = [];
    try { rows = await hub.backend.getQuestProgress(periods); } catch (e) { console.warn('getQuests:', e.message); }
    const by = new Map(rows.map(r => [r.period + '|' + r.quest_id, r]));
    const claimedSlots = new Set(rows.filter(r => r.claimed_at).map(r => r.period + '|' + r.quest_id.split('.')[0]));
    return defs.map(q => {
      const r = by.get(q.period + '|' + q.id);
      const progress = Math.min(q.target, r?.progress || 0);
      const claimed = !!r?.claimed_at || claimedSlots.has(q.period + '|' + q.slot);
      return { ...q, progress: claimed ? q.target : progress, data: r?.data || {}, done: claimed || progress >= q.target, claimed };
    });
  },

  _questQueue: Promise.resolve(),

  /** Posodobi napredek nalog po dogodkih (zaporedno, da se klici ne prehitevajo). */
  _questEvents(events) {
    const run = async () => {
      if (!hub._scoring || hub.guest) return;   // gost in naprava nimata nalog
      let quests;
      try { quests = await hub.getQuests(); } catch { return; }
      for (const q of quests) {
        if (q.claimed || q.done) continue;
        let st = { progress: q.progress, data: q.data };
        let changed = false;
        for (const ev of events) {
          const next = Q.applyEvent(q, st, ev);
          if (next) { st = next; changed = true; }
        }
        if (!changed) continue;
        try {
          await hub.backend.saveQuestProgress({ period: q.period, quest_id: q.id, progress: st.progress, data: st.data });
        } catch (e) { console.warn('quest:', e.message); continue; }
        if (st.progress >= q.target) ui.toast(`Naloga opravljena: ${q.text} · +${q.reward} 🪙 (prevzemi v hubu)`, { icon: '✅', duration: 4200 });
      }
      for (const cb of questListeners) { try { cb(); } catch (e) { console.error(e); } }
      try { await hub._adventEvents(events); } catch (e) { console.warn('advent:', e.message); }
    };
    hub._questQueue = hub._questQueue.then(run, run);
    return hub._questQueue;
  },

  /** Poslušaj spremembe nalog. Vrne odjavo. */
  onQuests(cb) { questListeners.add(cb); return () => questListeners.delete(cb); },

  /**
   * Prevzemi nagrado opravljene naloge.
   * @param {string} id id naloge (npr. 'h.win-1')
   * @returns {Promise<{coins:number, granted:number, reward:number, bonus:number}>}
   * @throws err.code 'claimed' | 'expired' | 'not_done' | 'invalid'
   */
  async claimQuest(id) {
    if (hub.device) throw deviceError();
    if (hub.guest) throw codedError('guest', 'Za kovance in naloge ustvari profil.');
    const q =(await hub.getQuests()).find(x => x.id === id);
    if (!q) throw codedError('invalid', 'Neznana naloga.');
    if (q.claimed) throw codedError('claimed', 'Nagrada je že prevzeta.');
    if (!q.done) throw codedError('not_done', 'Naloga še ni opravljena.');
    const res = await hub.backend.claimQuest(q.period, q.id);
    hub._setCoins(res.coins);
    for (const cb of questListeners) { try { cb(); } catch (e) { console.error(e); } }
    return res;
  },

  /* ------------------------- adventni koledar ------------------------- */
  // 1.–24. 12.: vsak dan izziv iz shared/advent.json (isti dogodki kot naloge). Napredek: game_saves
  // (game 'hub', slot 'advent-<leto>'), prevzem: RPC claim_advent (kovanci iz strežnika, enkrat na dan).
  // Testni datum: ?datum=YYYY-MM-DD deluje SAMO v offline načinu (?offline=1).

  _advList: null,
  _advSave: null,      // { year, rev, data: { days: { [dan]: { progress, data } } }, at }

  /** »Danes« za koledar: ljubljanski datum ali (samo offline) ?datum=. */
  _adventToday() {
    const d = param('datum');
    if (hub.offline && d && A.validDate(d)) return d;
    return U.dailySeed();
  },

  _adventListCached() {
    if (!hub._advList) {
      hub._advList = fetch(new URL('shared/advent.json', hub.root), { cache: 'no-cache' })
        .then(r => r.json())
        .catch(e => { console.warn('advent.json:', e.message); hub._advList = null; return []; });
    }
    return hub._advList;
  },

  /** Validiran zapis napredka (tuj vnos). */
  _adventClean(raw) {
    const days = {};
    const src = raw && typeof raw === 'object' && raw.days && typeof raw.days === 'object' ? raw.days : {};
    for (const [k, v] of Object.entries(src)) {
      const day = +k;
      if (!Number.isInteger(day) || day < 1 || day > A.ADVENT_DAYS || !v || typeof v !== 'object') continue;
      const progress = Math.max(0, Math.min(100, v.progress | 0));
      const data = v.data && typeof v.data === 'object' && !Array.isArray(v.data) && JSON.stringify(v.data).length < 1000 ? v.data : {};
      days[day] = { progress, data };
    }
    return { days };
  },

  /** Napredek koledarja (s strežnika, združen s predpomnilnikom: večji napredek zmaga). */
  async _adventLoad(year, fresh = false) {
    const c = hub._advSave;
    if (c && c.year === year && !fresh && Date.now() - c.at < ADVENT_SAVE_TTL) return c;
    const slot = 'advent-' + year;
    let srv = null;
    try { srv = await hub.backend.loadSave({ game: 'hub', slot }); } catch (e) { console.warn('advent load:', e.message); }
    const data = hub._adventClean(srv?.data);
    let rev = srv?.rev || 0;
    if (c && c.year === year) {
      for (const [d, v] of Object.entries(c.data.days)) if (!data.days[d] || data.days[d].progress < v.progress) data.days[d] = v;
      rev = Math.max(rev, c.rev);
    }
    hub._advSave = { year, rev, data, at: Date.now() };
    return hub._advSave;
  },

  /** Napredek današnjega izziva po dogodkih (iz reportGame / reportEvent / unlock). */
  async _adventEvents(events) {
    if (!hub.profile) return;
    const today = hub._adventToday();
    const day = A.adventDay(today);
    if (!day) return;                                            // izven 1.–24. 12. brez dodatnih klicev
    const ch = A.challengeFor(day, await hub._adventListCached());
    if (!ch) return;
    const year = +today.slice(0, 4);
    const save = await hub._adventLoad(year);
    let st = save.data.days[day] || { progress: 0, data: {} };
    if (st.progress >= ch.target) return;
    let changed = false;
    for (const ev of events) {
      const next = A.applyAdventEvent(ch, st, ev);
      if (next) { st = next; changed = true; }
    }
    if (!changed) return;
    save.data.days[day] = { progress: st.progress, data: st.data };
    save.rev += 1;
    try { await hub.backend.writeSave({ game: 'hub', slot: 'advent-' + year, data: save.data, rev: save.rev }); }
    catch (e) { console.warn('advent save:', e.message); }
    if (st.progress >= ch.target) ui.toast('🎄 Adventni izziv opravljen — prevzemi nagrado v hubu', { icon: '🎄', duration: 4500 });
    hub._emitAdvent();
  },

  _emitAdvent() { for (const cb of adventListeners) { try { cb(); } catch (e) { console.error(e); } } },

  /** Poslušaj spremembe koledarja (napredek, prevzem). Vrne odjavo. */
  onAdvent(cb) { adventListeners.add(cb); return () => adventListeners.delete(cb); },

  /**
   * Adventni koledar s stanjem.
   * @returns {Promise<{year:number, today:string, phase:'soon'|'active'|'after'|'hidden', day:number|null,
   *   days:{day:number, game:string|null, text:string|null, target:number, goal?:number, coins:number|null,
   *   state:'locked'|'open'|'done'|'claimed'|'missed', progress:number}[], opened:number,
   *   milestones:{n:number, items:string[], reached:boolean, left:number}[], friends:number}>}
   *   Prihodnja okenca (locked) ne razkrijejo izziva (game/text/coins = null). friends: koliko drugih je danes že odprlo okence.
   */
  async getAdvent() {
    const today = hub._adventToday();
    const year = +today.slice(0, 4);
    const phase = A.calendarPhase(today);
    const td = A.adventDay(today);
    const list = await hub._adventListCached();
    let claims = [], save = null, friends = 0;
    if (hub.profile && (phase === 'active' || phase === 'after')) {
      [claims, save, friends] = await Promise.all([
        hub.backend.getAdventClaims(year).catch(e => { console.warn('advent claims:', e.message); return []; }),
        hub._adventLoad(year, true),
        td ? hub.backend.adventCount({ today }).catch(() => 0) : 0,
      ]);
    }
    const set = new Set(claims);
    const days = Array.from({ length: A.ADVENT_DAYS }, (_, i) => {
      const day = i + 1;
      const ch = A.challengeFor(day, list);
      const target = ch?.target || 1;
      const pr = save?.data.days[day]?.progress || 0;
      const state = A.dayState(day, today, { claimed: set.has(day), progress: pr, target });
      const show = state !== 'locked';
      return {
        day, state, target, progress: Math.min(pr, target),
        game: show ? ch?.game || null : null, text: show ? ch?.text || null : null, coins: show ? ch?.coins ?? null : null,
      };
    });
    return { year, today, phase, day: td, days, opened: set.size, milestones: A.milestones(set.size), friends };
  },

  /**
   * Prevzemi nagrado današnjega okenca (RPC claim_advent). Ob doseženem mejniku odklene božično kozmetiko.
   * @param {number} day 1–24
   * @returns {Promise<{coins:number, granted:number, reward:number, day:number, opened:number, unlocked:string[]}>}
   * @throws err.code 'claimed' | 'not_done' | 'not_today' | 'invalid'
   */
  async claimAdvent(day) {
    if (hub.device) throw deviceError();
    if (hub.guest) throw codedError('guest', 'Za adventni koledar ustvari profil.');
    await hub._needProfile();
    const adv = await hub.getAdvent();
    const d = adv.days.find(x => x.day === day);
    if (!d) throw codedError('invalid', 'Neveljavno okence.');
    if (d.state === 'claimed') throw codedError('claimed', 'Nagrada je že prevzeta.');
    if (d.state === 'open') throw codedError('not_done', 'Izziv še ni opravljen.');
    if (d.state !== 'done') throw codedError('not_today', 'To okence danes ni odprto.');
    const res = await hub.backend.claimAdvent(day, { today: adv.today });
    hub._setCoins(res.coins);
    const after = res.opened ?? adv.opened + 1;
    const unlocked = [];
    for (const m of A.newMilestones(adv.opened, after)) {
      for (const id of m.items) {
        try { await hub.backend.unlockItem(id); unlocked.push(id); }
        catch (e) { if (e.code !== 'owned') console.warn('advent unlock:', id, e.message); }
      }
    }
    for (const id of unlocked) {
      const it = K.item(id);
      if (it) ui.toast(`Odklenjeno: ${it.name} (adventni koledar) — opremi v garderobi`, { icon: '🎁', duration: 4500 });
    }
    hub._emitAdvent();
    return { ...res, opened: after, unlocked };
  },

  /**
   * Moj dnevnik odigranih iger (za letni povzetek): [{ day, game, players, won, score, room, created_at }].
   * @param {{from?:string}} [opt] from: 'YYYY-MM-DD'
   */
  async getPlayLog({ from = null } = {}) {
    if (!hub.profile) return [];
    try { return await hub.backend.getPlayLog({ from }); }
    catch (e) { console.warn('getPlayLog:', e.message); return []; }
  },

  /* ------------------------- letni povzetek --------------------------- */
  // »Tvoje leto v mini igrah« (recap.html). Supabase: RPC year_recap / group_recap; offline: shared/recap.js.

  /** Igre, kjer je manjši rezultat boljši (scoreOrder 'asc' v games.json) — za mesta na lestvicah. */
  async _ascGames() {
    try { return (await hub.games()).filter(g => g.scoreOrder === 'asc').map(g => g.id); } catch { return []; }
  },

  /**
   * Moj letni povzetek (glej shared/recap.js za obliko). null brez profila ali ob napaki.
   * @param {{year?:number}} [opt]
   */
  async getYearRecap({ year = +hub._adventToday().slice(0, 4) } = {}) {
    if (!hub.profile) return null;
    try { return await hub.backend.yearRecap({ year, asc: await hub._ascGames() }); }
    catch (e) { console.warn('yearRecap:', e.message); return null; }
  },

  /**
   * Javni profil igralca (profile.html): { profile, stats } — stats iz RPC public_profile (ali null ob napaki).
   * stats: { games, days_played, log_start, fav_game: { game, n }, items, achievements, players,
   *          records: [{ game, best, rank, total }], ach_stats: [{ game, key, holders }] } — brez kovancev.
   * @param {string} [id] privzeto jaz
   * @returns {Promise<{profile:Object|null, stats:Object|null}>}
   */
  async getPublicProfile(id = hub.userId) {
    const profile = id ? await hub.backend.getProfile(id).catch(() => null) : null;
    if (!profile) return { profile: null, stats: null };
    let stats = null;
    try { stats = await hub.backend.publicProfile({ id, asc: await hub._ascGames() }); }
    catch (e) { console.warn('publicProfile:', e.message); }
    // kovanci drugih igralcev so zasebni
    const pub = id === hub.userId ? profile : { ...profile, coins: undefined };
    return { profile: pub, stats };
  },

  /** Skupni pregled družbe (igralci z ≥ 5 igrami v letu): nagrade »najbolj zagnan«, »nočna ptica«, »rekorder«. */
  async getGroupRecap({ year = +hub._adventToday().slice(0, 4) } = {}) {
    if (!hub.profile) return null;
    try { return await hub.backend.groupRecap({ year, asc: await hub._ascGames() }); }
    catch (e) { console.warn('groupRecap:', e.message); return null; }
  },

  /** »Danes« za povzetek in pasico: ljubljanski datum ali (samo offline) ?datum=. */
  today() { return hub._adventToday(); },

  /* --------------------------- trgovina ------------------------------- */

  /**
   * Katalog s stanjem za trenutnega igralca.
   * chips: žetoni kazina, iskre: iskre Arkane — ali null (offline, brez profila ali brez strežnika).
   * @returns {Promise<{items:Object[], offer:string[], coins:number, chips:number|null, iskre:number|null, equipped:Object, owned:Set<string>, state:Object}>}
   *   items[i]: predmet + { owned, locked, reason, priceToday, offer, equipped, free }
   */
  async getShop() {
    const offer = K.dailyOffer(U.dailySeed());
    const [inv, st, kz, iskre] = hub.profile
      ? await Promise.all([hub.backend.getInventory(), hub.backend.unlockState(),
        hub.offline ? null : hub.kazinoState().catch(e => { console.warn('kazino_state:', e.message); return null; }),
        hub.backend.arkanaIskre().catch(e => { console.warn('arkana iskre:', e.message); return null; })])
      : [[], { level: 1, achievements: [], streak: 0 }, null, null];
    const owned = new Set(inv.map(i => i.item_id));
    const eq = hub.profile?.equipped || {};
    const items = [...K.CATALOG, ...K.GAME_ITEMS].filter(i => i.active !== false).map(it => {
      const u = K.checkUnlock(it.unlock, st);
      const free = K.isFree(it);
      return {
        ...it, owned: owned.has(it.id) || free, free, locked: !u.ok, reason: u.reason,
        offer: offer.includes(it.id), priceToday: K.priceToday(it, offer), equipped: K.isEquipped(eq, it),
      };
    });
    return { items, offer, coins: hub.coins, chips: kz ? kz.chips : null, iskre, refill: kz?.refill || 0, equipped: eq, owned, state: st };
  },

  /**
   * Kupi predmet (ali odkleni, če je brezplačen s pogojem).
   * Predmeti za žetone (currency 'chips') oz. iskre ('iskre') vrnejo { chips|iskre, price, item, currency } in kovancev ne spremenijo.
   * @throws err.code 'not_enough_coins' | 'not_enough_chips' | 'not_enough_iskre' | 'online_only' | 'locked' | 'owned' | 'unavailable'
   */
  async buy(itemId) {
    await hub._needProfile();
    if (hub.device) throw deviceError();
    if (hub.guest) throw codedError('guest', 'Za kovance in trgovino ustvari profil.');
    const it = K.item(itemId);
    const res = it && it.price === 0 ? await hub.backend.unlockItem(itemId) : await hub.backend.buyItem(itemId);
    if (res.coins != null) hub._setCoins(res.coins);
    return res;
  },

  /**
   * Opremi predmet v slot (null sname).
   * Predmeti za igre: slot '<igra>.<slot>', npr. hub.equip('skoki.suit', 'skoki-suit-neon') → equipped.games.skoki.suit.
   * @param {'emoji'|'bg'|'frame'|'name'|'title'|'badge'|'win'|'banner'|string} slot
   * @param {string|null} itemId
   */
  async equip(slot, itemId = null) {
    await hub._needProfile();
    const equipped = await hub.backend.equip(slot, itemId);
    hub.profile = { ...hub.profile, equipped: equipped || {} };
    hub._emitProfile();
    if (hub.room && !hub.room.left) hub.room._updateProfile(hub.profile);
    for (const r of hub._sideRooms) if (!r.left) r._updateProfile(hub.profile);
    return equipped;
  },

  /**
   * Moj opremljen predmet za igro (ali null): hub.gameItem('skoki', 'suit') → { id, name, value, … }.
   * Za druge igralce: cosmetics.gameItemOf(p.equipped, igra, slot) (equipped je v room.players, lestvicah, ghostih).
   */
  gameItem(game, slot, equipped = hub.profile?.equipped) {
    return K.gameItemOf(equipped, game, slot);
  },

  /* --------------------------- pokal (sezona) --------------------------- */
  // Asinhrono tekmovanje v sezoni (npr. svetovni pokal skokov). Supabase: tabela <igra>_cup_jumps, pogled
  // <igra>_cup_board (zapisi + profil), RPC <igra>_cup_submit (okna postaj v <igra>_cup_events). Offline: localStorage.
  // Napake (e.code): cup_closed, cup_already, cup_no_r1, cup_cut, cup_too_big, cup_impossible, cup_unknown, no_profile.

  /**
   * Oddaj skok/rezultat serije postaje.
   * @param {{season:string, event:number, round:1|2, points:number, dist?:number, inputs:string, paramsVersion?:number,
   *          window?:{opens:number, r2:number, closes:number}, now?:number, cut?:number, maxPoints?:number, game?:string}} o
   *   window/now/cut/maxPoints uporabi le offline adapter (Supabase okna in meje pozna strežnik).
   */
  async cupSubmit({ season, event, round, points, dist = 0, inputs, paramsVersion = 1, window = null, now = Date.now(), cut = 30, maxPoints = 1000, game = hub.gameId }) {
    if (!hub.profile) throw codedError('no_profile', 'Najprej izberi vzdevek.');
    if (hub.device) throw deviceError();
    return hub.backend.cupSubmit({ game, season, event, round, points: Math.round(points * 10) / 10, dist: Math.round(dist * 10) / 10, inputs, paramsVersion, window, now, cut, maxPoints });
  },

  /**
   * Vsi zapisi sezone (brez vnosov): [{ user_id, season, event, round, points, dist, params_version, created_at, nickname, avatar, equipped }].
   * Razvrstitve izračuna igra (shared/sport/season.js).
   */
  async cupStandings({ season, game = hub.gameId }) {
    try { return await hub.backend.cupStandings({ game, season }); }
    catch (e) { console.warn('cupStandings:', e.message); return []; }
  },

  /** En zapis z vnosi (replay, ghost): { user_id, event, round, points, dist, params_version, inputs } ali null. */
  async cupJump({ season, event, round, userId, game = hub.gameId }) {
    try { return await hub.backend.cupJump({ game, season, event, round, userId }); }
    catch (e) { console.warn('cupJump:', e.message); return null; }
  },

  /** Moj inventar: [{ item_id, acquired_at, source }]. */
  async getInventory() {
    if (!hub.profile) return [];
    return hub.backend.getInventory();
  },

  /* ------------------------- seed in naključnost ----------------------- */

  /** Dnevni seed `YYYY-MM-DD` po Europe/Ljubljana (isti za vse cel dan). */
  dailySeed(date) { return U.dailySeed(date); },

  /**
   * Determinističen PRNG (mulberry32). rand() ∈ [0,1), rand.int(a,b), rand.range(a,b), rand.pick(arr), rand.shuffle(arr).
   * @param {string|number} seed
   */
  rng(seed) { return U.rng(seed); },

  /* ------------------------------- sobe ------------------------------- */

  /**
   * Ustvari sobo za trenutno igro in vstopi vanjo. URL dobi ?room=KODA (osvežitev → vrnitev v sobo).
   * @param {{maxPlayers?:number, settings?:Object, isPublic?:boolean}} [opt]
   * @returns {Promise<Room>}
   */
  async createRoom({ maxPlayers = 10, settings = {}, isPublic = true } = {}) {
    await hub._needProfile();
    await hub._guestRoomBlock();
    if (hub.room && !hub.room.left) await hub.room.leave();
    const row = await hub.backend.createRoom({ game: hub.gameId, maxPlayers, settings, isPublic });
    return hub._enter(row);
  },

  /**
   * Stranska soba: druga soba HKRATI s trenutno (npr. dvoboj znotraj turnirskega večera). Ne zapusti in ne zamenja
   * hub.room ter ne spremeni ?room= v naslovu; zanjo skrbi igra (room.leave()). Privzeto ni javna.
   * @param {{maxPlayers?:number, settings?:Object, isPublic?:boolean}} [opt]
   * @returns {Promise<Room>}
   */
  async createSideRoom({ maxPlayers = 10, settings = {}, isPublic = false } = {}) {
    await hub._needProfile();
    await hub._guestRoomBlock();
    const row = await hub.backend.createRoom({ game: hub.gameId, maxPlayers, settings, isPublic });
    return hub._enterSide(row);
  },

  /**
   * Pridruži se stranski sobi (glej createSideRoom). Napake kot joinRoom. Soba, v kateri sem že, se vrne ista.
   * @param {string} code
   * @param {{watch?:boolean}} [opt]
   * @returns {Promise<Room>}
   */
  async joinSideRoom(code, { watch = false } = {}) {
    await hub._needProfile();
    await hub._guestRoomBlock();
    const c = U.normalizeRoomCode(code);
    if (!c) throw codedError('room_not_found', 'Neveljavna koda sobe.');
    for (const r of [hub.room, ...hub._sideRooms]) if (r && !r.left && r.code === c) return r;
    const row = await hub.backend.joinRoom(c, { watch });
    return hub._enterSide(row);
  },

  /** @type {Set<Room>} odprte stranske sobe */
  _sideRooms: new Set(),
  async _enterSide(row) {
    const room = new Room(hub.backend, row, hub.profile);
    await room._connect();
    for (const r of hub._sideRooms) if (r.left) hub._sideRooms.delete(r);
    hub._sideRooms.add(room);
    return room;
  },

  /**
   * Pridruži se sobi s kodo. Napake (err.code): room_not_found, room_full, room_started, wrong_game.
   * Pri wrong_game ima napaka err.game (id prave igre).
   * watch: v sobo, kjer igra že teče, se lahko pridruži gledalec — le če ima soba settings.watch (igra s pogledom
   * gledalca); sicer room_started kot doslej.
   * @param {string} code
   * @param {{watch?:boolean}} [opt]
   * @returns {Promise<Room>}
   */
  async joinRoom(code, { watch = false } = {}) {
    await hub._needProfile();
    await hub._guestRoomBlock();
    const c = U.normalizeRoomCode(code);
    if (!c) throw codedError('room_not_found', 'Neveljavna koda sobe.');
    if (hub.room && !hub.room.left && hub.room.code === c) return hub.room;
    const info = await hub.backend.findRoom(c);
    if (!info) throw codedError('room_not_found', 'Soba s to kodo ne obstaja.');
    if (hub.gameId && info.game !== hub.gameId) {
      const e = codedError('wrong_game', 'Ta soba je za drugo igro.');
      e.game = info.game;
      throw e;
    }
    if (hub.room && !hub.room.left) await hub.room.leave();
    const row = await hub.backend.joinRoom(c, { watch });
    return hub._enter(row);
  },

  /** Koda sobe iz URL-ja (?room=KODA) ali null. */
  roomFromUrl() { return U.normalizeRoomCode(param('room')); },

  /** Poišči sobo po kodi (brez pridružitve): {code, game, status, max_players, players, host_nickname} ali null. */
  findRoom(code) { return hub.backend.findRoom(code); },

  /** Javni lobbyji (status 'lobby', host je aktiven v zadnjih minutah). */
  listLobbies() { return hub.backend.listLobbies(); },

  /** Spremembe sob v realnem času. Vrne odjavo. */
  onLobbiesChange(cb) { return hub.backend.onLobbiesChange(cb); },

  async _enter(row) {
    const room = new Room(hub.backend, row, hub.profile);
    await room._connect();
    hub.room = room;
    try {
      const u = new URL(location.href);
      u.searchParams.set('room', row.code);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    return room;
  },

  async _needProfile() {
    if (!hub.backend) await hub.init();
    if (!hub.profile) await ui.profileModal({ required: true });
  },

  /** Gost ne more biti igralec v sobi (drugi ne vedo, kdo je): okno z izbiro, nato napaka 'guest'. */
  async _guestRoomBlock() {
    if (!hub.guest) return;
    await ui.guestRoomModal();
    throw codedError('guest', 'Za igro v sobi izberi vzdevek ali odpri kot TV.');
  },

  /**
   * Igralci, ki zasedajo sedež (brez naprav/TV) — za sedeže, minPlayers, roster in voznika botov.
   * Enako kot room.seatPlayers().
   * @param {import('./room.js').Player[]} [players]
   */
  seats(players = hub.room?.players || []) { return players.filter(p => !p.device && !p.watching); },

  /* ------------------------------ ostalo ------------------------------ */

  /** Top igralci po XP. */
  topXp(limit = 10) { return hub.backend.topXp(limit); },

  /** Pot do korena huba (za povezave iz iger). */
  root: new URL('../', import.meta.url).href,

  /** Povezava na hub z ohranjenim ?igralec= / ?offline= parametrom. */
  link(path = '') {
    const u = new URL(path, hub.root);
    for (const k of ['igralec', 'offline']) { const v = param(k); if (v) u.searchParams.set(k, v); }
    // vloga zavihka (gost / TV) se ohrani pri navigaciji, kot ?offline
    if (hub.guest) u.searchParams.set('gost', '1');
    if (hub.device) u.searchParams.set('tv', '1');
    // testni datum koledarja (velja samo offline) — ohrani ga pri prehodu v igro in nazaj
    if (param('offline') === '1' && A.validDate(param('datum'))) u.searchParams.set('datum', param('datum'));
    return u.href;
  },

  /** Naloži register iger (games.json). */
  async games() {
    const res = await fetch(new URL('games.json', hub.root), { cache: 'no-cache' });
    return res.json();
  },
};

/** Ključ stikala TV pogleda: pot igre (npr. /mini-games/games/kolo/) — vsaka igra ima svoje. */
function tvKey() {
  try { return location.pathname.replace(/index\.html$/, ''); } catch { return '-'; }
}

function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('časovna omejitev')), ms))]);
}

export { ui, Room, U as util, E as economy, Q as quests, K as cosmetics, A as advent, ACH as achievements };
export default hub;
