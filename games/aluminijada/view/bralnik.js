/* ALUMINIJADA — bralnik.js: besedila za bralnik zaslona (aria-live) — izid strela in kdo je na vrsti v enem stavku ob menjavi poteze, na koncu zmagovalec. Med letom molči. */
import { OBRAT, STRANI } from '../data/obrati.js';
import { isTeamGame } from '../engine/turn.js';
import { imeEkipe } from '../play/podelitev.js';

const tock = n => `${n} ${n % 100 === 1 ? 'točko' : n % 100 === 2 ? 'točki' : [3, 4].includes(n % 100) ? 'točke' : 'točk'}`;
export const vetrovno = v => (v ? `Veter ${Math.abs(v)} v ${v < 0 ? 'levo' : 'desno'}.` : 'Brez vetra.');

export class Bralnik {
  constructor() { this.pocisti(); }
  pocisti() { this.skoda = new Map(); this.ven = new Set(); this.strel = false; }
  kdo(s, u) { const q = s.units[u]; return `${q.name}, ${imeEkipe(s.teams[q.team])}`; }
  /** Kaj je naredila zadnja poteza; '' če ni bilo strela in škode. */
  izid(s) {
    const deli = [...this.skoda].filter(([u]) => !this.ven.has(u)).map(([u, n]) => `${this.kdo(s, u)}: izgubi ${tock(n)}, ostane ${Math.max(0, s.units[u].hp)}.`);
    for (const u of this.ven) deli.push(`${this.kdo(s, u)}: izločen.`);
    const t = deli.length > 5 ? `Zadetih ${this.skoda.size}, izločenih ${this.ven.size}.` : deli.join(' ') || (this.strel ? 'Strel mimo.' : ''); this.pocisti(); return t;
  }
  /** Dogodki koraka → besedilo ali ''. o: { clovek: na vrsti je igralec te naprave, napis: svoj napis poteze (dnevni izziv) } */
  dogodki(s, ev, { clovek = false, napis = '' } = {}) {
    let out = '';
    for (const e of ev) switch (e.e) {
      case 'strel': case 'zarek': case 'zamah': case 'odlozeno': this.strel = true; break;
      case 'skoda': this.skoda.set(e.u, (this.skoda.get(e.u) || 0) + e.n); break;
      case 'izlocen': case 'voda': this.ven.add(e.u); break;
      case 'poteza': { const u = s.units[e.u]; out = `${this.izid(s)} ${napis ? `${napis}.` : `${clovek ? 'Na vrsti si' : 'Na vrsti je'}: ${this.kdo(s, e.u)}, zdravje ${u.hp}. ${vetrovno(s.wind)}`}`.trim(); break; }
      case 'konec': {
        const w = s.winner, t = w >= 0 ? s.teams.filter(q => q.stran === w) : [];
        out = `${this.izid(s)} Konec. ${s.misija ? (s.misija.izid === 'uspeh' ? 'Misija je uspela.' : 'Misija ni uspela.') : !t.length ? 'Izenačeno.' : isTeamGame(s) ? `Zmaga stran ${STRANI[w].znak}.` : `Zmaga ${t[0].ime || OBRAT[t[0].obrat].ime}.`}`.trim(); break;
      }
      default:
    }
    return out;
  }
}
