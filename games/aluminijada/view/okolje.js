/* ALUMINIJADA — okolje.js: nebo, tri plasti tovarne s paralakso (risane v kodi, napis Impol iz datoteke) in voda z valovi ter krogi pljuskov. */
import * as THREE from 'three';
import { U, LUCI, material, plosca } from './serija.js';
import { PROSTORI } from './prostori.js';
import { naloziOzadje } from './ozadja.js';
import { ozracje } from './ozracje.js';

const VISINA = 512;
/** Platno, ki se vodoravno ponovi: risar dobi g in širino; kar gre čez desni rob, se nariše tudi levo. */
function trak(w, f, k = 1) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = VISINA * k;
  const g = c.getContext('2d'); g.scale(k, k);
  for (const dx of [0, -w]) { g.save(); g.translate(dx, 0); f(g, w, rnd(77)); g.restore(); }
  return c;
}
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const TLA = 470;

function daljna(g, w, r) {
  g.fillStyle = '#5b5686';
  for (let x = 0; x < w; x += 118) {
    const h = 70 + r() * 90, b = 96 + r() * 40, vrsta = r();
    if (vrsta < 0.5) { g.beginPath(); g.moveTo(x, VISINA); g.lineTo(x, TLA - h); const n = 4; for (let i = 0; i < n; i++) { g.lineTo(x + b * i / n, TLA - h - 20); g.lineTo(x + b * (i + 1) / n, TLA - h); } g.lineTo(x + b, VISINA); g.fill(); }
    else if (vrsta < 0.72) { g.beginPath(); g.moveTo(x, VISINA); g.lineTo(x, TLA - h * 0.8); g.arc(x + b / 2, TLA - h * 0.8, b / 2, Math.PI, 0); g.lineTo(x + b, VISINA); g.fill(); }
    else { g.fillRect(x, TLA - h * 1.3, b * 0.7, VISINA); g.fillRect(x + 10, TLA - h * 1.3 - 14, 20, 14); }
    if (r() < 0.62) { const d = x + 20 + r() * 60, v = h + 110 + r() * 110; g.beginPath(); g.moveTo(d - 9, VISINA); g.lineTo(d - 5, TLA - v); g.lineTo(d + 5, TLA - v); g.lineTo(d + 9, VISINA); g.fill(); g.fillStyle = '#6b6292'; for (let q = 0; q < 3; q++) g.fillRect(d - 6, TLA - v + 12 + q * 16, 12, 6); g.fillStyle = '#5b5686'; }
  }
  const m = g.createLinearGradient(0, TLA - 190, 0, VISINA); m.addColorStop(0, 'rgba(236,150,116,0)'); m.addColorStop(1, 'rgba(240,160,118,.8)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(0, 0, w, VISINA); g.globalCompositeOperation = 'source-over';
}
/** Srednja plast: hale z osvetljenimi okni, cevovodi, silosi in napisa podjetij. */
function srednja(g, w, r, logo) {
  const hala = (x, b, h, zob) => {
    const q = g.createLinearGradient(0, TLA - h, 0, VISINA); q.addColorStop(0, '#3b3f68'); q.addColorStop(1, '#5a4a6c'); g.fillStyle = q;
    g.beginPath(); g.moveTo(x, VISINA); g.lineTo(x, TLA - h);
    if (zob) for (let i = 0; i < zob; i++) { g.lineTo(x + b * (i + 0.72) / zob, TLA - h - 34); g.lineTo(x + b * (i + 1) / zob, TLA - h); } else { g.lineTo(x, TLA - h - 6); g.lineTo(x + b, TLA - h - 6); }
    g.lineTo(x + b, VISINA); g.fill();
    g.strokeStyle = 'rgba(255,190,140,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, TLA - h); if (zob) for (let i = 0; i < zob; i++) { g.lineTo(x + b * (i + 0.72) / zob, TLA - h - 34); g.lineTo(x + b * (i + 1) / zob, TLA - h); } else g.lineTo(x + b, TLA - h - 6); g.stroke();
    g.strokeStyle = 'rgba(20,22,48,.22)'; g.lineWidth = 1; for (let i = x + 8; i < x + b; i += 8) { g.beginPath(); g.moveTo(i, TLA - h + 4); g.lineTo(i, VISINA); g.stroke(); }
  };
  const okna = (x, y, n, vr, dx = 17) => { for (let j = 0; j < vr; j++) for (let i = 0; i < n; i++) { const on = r() < 0.66; g.fillStyle = on ? (r() < 0.8 ? '#ffc976' : '#ffe9b8') : '#2c2f55'; g.fillRect(x + i * dx, y + j * 20, dx - 5, 12); if (on) { g.fillStyle = 'rgba(255,190,100,.16)'; g.fillRect(x + i * dx - 3, y + j * 20 - 3, dx + 1, 18); } } };
  const cev = (x, h, b) => { const q = g.createLinearGradient(x - b, 0, x + b, 0); q.addColorStop(0, '#8a6a7c'); q.addColorStop(0.35, '#4d4a74'); q.addColorStop(1, '#2d2f55'); g.fillStyle = q; g.beginPath(); g.moveTo(x - b, VISINA); g.lineTo(x - b * 0.62, TLA - h); g.lineTo(x + b * 0.62, TLA - h); g.lineTo(x + b, VISINA); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#d8d5e2' : '#c0533f'; g.fillRect(x - b * 0.68, TLA - h + 8 + i * 13, b * 1.36, 13); } };
  const silos = (x, b, h) => { const q = g.createLinearGradient(x, 0, x + b, 0); q.addColorStop(0, '#9c8593'); q.addColorStop(0.3, '#686690'); q.addColorStop(1, '#343760'); g.fillStyle = q; g.beginPath(); g.moveTo(x, VISINA); g.lineTo(x, TLA - h); g.quadraticCurveTo(x + b / 2, TLA - h - 26, x + b, TLA - h); g.lineTo(x + b, VISINA); g.fill(); g.fillStyle = 'rgba(20,22,48,.3)'; for (let y = TLA - h + 14; y < VISINA; y += 24) g.fillRect(x, y, b, 2); };
  /** Podrobnosti fasade: venec, cokel, stenske svetilke z lijem svetlobe, vrata in prezračevalne cevi. */
  const fasada = (x, b, h) => {
    g.fillStyle = 'rgba(18,20,44,.34)'; g.fillRect(x, TLA - 26, b, 80); g.fillRect(x, TLA - h + 2, b, 5); g.fillStyle = 'rgba(255,205,160,.16)'; g.fillRect(x, TLA - 28, b, 2);
    for (let i = x + 46; i < x + b - 20; i += 104) { const y = TLA - h + 22, l = g.createRadialGradient(i, y, 2, i, y + 30, 58); l.addColorStop(0, 'rgba(255,214,140,.75)'); l.addColorStop(0.3, 'rgba(255,186,110,.26)'); l.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(i - 4, y); g.lineTo(i + 4, y); g.lineTo(i + 44, y + 90); g.lineTo(i - 44, y + 90); g.fill(); g.fillStyle = '#20234a'; g.fillRect(i - 7, y - 5, 14, 4); g.fillStyle = '#fff0c8'; g.fillRect(i - 5, y - 1, 10, 3); }
    for (const k of [0.3, 0.82]) { const c = x + b * k; g.strokeStyle = '#2f3260'; g.lineWidth = 6; g.beginPath(); g.moveTo(c, VISINA); g.lineTo(c, TLA - h + 14); g.stroke(); g.strokeStyle = 'rgba(255,196,150,.3)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(c - 2, VISINA); g.lineTo(c - 2, TLA - h + 14); g.stroke(); g.fillStyle = '#2a2c56'; for (let y = TLA - h + 30; y < VISINA; y += 46) g.fillRect(c - 5, y, 10, 4); }
    const vx = x + b * 0.56; g.fillStyle = '#ffbf74'; g.fillRect(vx, TLA - 8, 46, 60); g.fillStyle = 'rgba(40,30,60,.55)'; for (let y = TLA - 8; y < VISINA; y += 7) g.fillRect(vx, y, 46, 2);
  };
  /** Rdeča opozorilna luč na vrhu. */
  const luc = (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, 16); q.addColorStop(0, 'rgba(255,120,90,.95)'); q.addColorStop(0.25, 'rgba(255,80,60,.4)'); q.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = q; g.fillRect(x - 16, y - 16, 32, 32); };
  const lestev = (x, h) => { g.strokeStyle = 'rgba(24,26,56,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, TLA - h); g.lineTo(x, VISINA); g.moveTo(x + 9, TLA - h); g.lineTo(x + 9, VISINA); for (let y = TLA - h; y < VISINA; y += 7) { g.moveTo(x, y); g.lineTo(x + 9, y); } g.stroke(); };
  cev(120, 330, 15); cev(178, 280, 13); hala(20, 420, 150, 5); fasada(20, 420, 150); luc(120, TLA - 334); luc(178, TLA - 284); okna(44, TLA - 118, 22, 1); okna(44, TLA - 64, 22, 2);
  silos(470, 58, 205); silos(536, 58, 225); silos(602, 58, 190); lestev(492, 200); lestev(622, 186); luc(565, TLA - 240);
  g.strokeStyle = '#3a3c66'; g.lineWidth = 9; g.beginPath(); g.moveTo(430, TLA - 120); g.lineTo(690, TLA - 120); g.moveTo(560, TLA - 220); g.lineTo(560, TLA - 262); g.lineTo(760, TLA - 262); g.lineTo(760, TLA - 150); g.stroke(); g.strokeStyle = 'rgba(255,190,140,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(430, TLA - 124); g.lineTo(690, TLA - 124); g.moveTo(564, TLA - 266); g.lineTo(756, TLA - 266); g.stroke();
  hala(700, 470, 176, 0); fasada(700, 470, 176); okna(726, TLA - 60, 25, 2);
  // tabla z logotipom na strehi
  const tabla = (x, y, b, h) => { g.fillStyle = '#2d2f55'; for (let i = 0.12; i < 1; i += 0.25) g.fillRect(x + b * i, y + h, 5, 30); g.fillStyle = 'rgba(255,240,214,.18)'; g.beginPath(); g.roundRect(x - 9, y - 9, b + 18, h + 18, 14); g.fill(); g.fillStyle = '#f7f3ea'; g.beginPath(); g.roundRect(x, y, b, h, 6); g.fill(); };
  tabla(800, TLA - 304, 262, 98);
  if (logo) g.drawImage(logo, 812, TLA - 299, 238, 238 * logo.height / logo.width); else { g.fillStyle = '#004482'; g.font = 'italic 800 64px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Impol', 931, TLA - 232); }
  cev(1236, 350, 16); hala(1190, 330, 126, 4); fasada(1190, 330, 126); luc(1236, TLA - 354); okna(1210, TLA - 96, 18, 3);
  // steklena stavba Alcada
  const q = g.createLinearGradient(1560, 0, 1730, 0); q.addColorStop(0, '#6d6a96'); q.addColorStop(1, '#343964'); g.fillStyle = q; g.fillRect(1560, TLA - 236, 176, 300);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.fillStyle = r() < 0.5 ? '#8fe6c8' : r() < 0.5 ? '#ffd993' : '#3d4675'; g.globalAlpha = 0.75; g.fillRect(1568 + x * 18.4, TLA - 192 + y * 21, 14, 14); g.globalAlpha = 1; }
  g.fillStyle = '#20264c'; g.fillRect(1574, TLA - 230, 148, 32); g.fillStyle = '#9dff8a'; g.font = '800 27px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('ALCAD', 1648, TLA - 205);
  hala(1770, 250, 138, 3); fasada(1770, 250, 138); okna(1790, TLA - 104, 13, 3); cev(1850, 260, 12);
  const m = g.createLinearGradient(0, TLA - 120, 0, VISINA); m.addColorStop(0, 'rgba(170,96,110,0)'); m.addColorStop(1, 'rgba(190,110,112,.62)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(0, 0, w, VISINA); g.globalCompositeOperation = 'source-over';
}
/** Bližnja konstrukcija: žerjavna proga na stebrih in cevi; malo neostra. */
function bliznja(g, w) {
  g.filter = 'blur(1.6px)'; g.strokeStyle = g.fillStyle = '#23254a'; g.lineCap = 'butt';
  const paj = (x0, y0, x1, y1, d, n) => { const dx = (x1 - x0) / n, dy = (y1 - y0) / n, L = Math.hypot(dx, dy), nx = -dy / L * d, ny = dx / L * d; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.stroke(); g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(x0 + dx * i, y0 + dy * i); g.lineTo(x0 + dx * (i + 1) + nx, y0 + dy * (i + 1) + ny); g.lineTo(x0 + dx * (i + 1), y0 + dy * (i + 1)); } g.stroke(); };
  paj(90, 120, 90, VISINA, 34, 10); paj(980, 120, 980, VISINA, 34, 10); paj(40, 118, 1080, 118, -34, 28);
  g.fillRect(420, 96, 92, 40);
  paj(1500, 210, 1500, VISINA, 30, 8); paj(1380, 208, 1960, 178, -26, 16);
  g.lineWidth = 16; g.beginPath(); g.moveTo(1120, VISINA); g.lineTo(1120, 400); g.quadraticCurveTo(1120, 376, 1146, 376); g.lineTo(1420, 376); g.stroke(); g.fillRect(1236, 356, 14, 40); g.fillRect(1330, 356, 14, 40); g.filter = 'none'; void w;
}

const NEBO = `uniform vec4 uPogled, uLuc[4]; uniform vec3 uLucB[4]; uniform sampler2D uSum; uniform float uCas, uVeter; uniform vec4 uKam; uniform vec3 uIzgled; varying vec2 vW;
void main(){ vec2 s = (vW - uPogled.xy) * uPogled.zw; float y = .5 - s.y * .5 + (uKam.y - 420.) * .00035, r = uKam.z;
  vec3 c = mix(vec3(.12,.17,.38), vec3(.40,.40,.66), smoothstep(-.05,.40,y)); c = mix(c, vec3(.93,.56,.48), smoothstep(.28,.66,y)); c = mix(c, vec3(.98,.70,.50), smoothstep(.52,.70,y)); c = mix(c, vec3(.66,.44,.50), smoothstep(.68,.95,y));
  vec2 so = vec2((s.x - .34 + (uKam.x - 800.) * .00016) * r, y - .70); float d = length(so * vec2(.5, 1.)); c += vec3(1.,.62,.32) * exp(-d * 5.) * .42 * smoothstep(.98,.70,y);
  vec2 q = vec2(s.x * r * .5 + uKam.x * .00022, y); float t = uCas * (.004 + abs(uVeter) * .0006) * (uVeter < 0. ? -1. : 1.);
  float o = texture2D(uSum, q * vec2(.32,.85) - vec2(t, 0.)).r * .62 + texture2D(uSum, q * vec2(.9,2.3) - vec2(t * 1.7, .3)).r * .38, o2 = texture2D(uSum, q * vec2(.32,.85) - vec2(t + .012, .022)).r * .62 + texture2D(uSum, q * vec2(.9,2.3) - vec2(t * 1.7 + .012, .33)).r * .38;
  float m = smoothstep(.5,.78,o) * smoothstep(1.,.45,y); c = mix(c, mix(vec3(.36,.31,.52), vec3(1.,.70,.55), clamp((o - o2) * 5. + .45 + y * .3, 0., 1.)), m * .75);
  float z = texture2D(uSum, q * vec2(2.2,2.6)).a; c += step(.9965, z) * smoothstep(.34,.0,y) * .5 * (1. - m);
  for(int i=0;i<4;i++){ float k = max(0., 1. - length(vW - uLuc[i].xy) / (uLuc[i].z * 1.8)); c += uLucB[i] * k * k * .10; }
  gl_FragColor = vec4(c * uIzgled, 1.); }`;
const PLAST = `uniform sampler2D uTex; uniform vec4 uPogled, uKam, uL, uMegla, uLuc[4]; uniform float uMoc; uniform vec3 uLucB[4], uIzgled; varying vec2 vW;
void main(){ vec2 l = (vW - uPogled.xy) * uL.x + vec2(uKam.x, uKam.y - 430.) * uL.y; vec2 t = vec2(l.x / uL.z, (l.y + uL.w) / (uL.z * .25) );
  if(t.y < 0.) discard; vec4 c = texture2D(uTex, vec2(t.x, min(t.y, .995))); if(c.a < .004) discard;
  vec3 a = vec3(0.); for(int i=0;i<4;i++){ float k = max(0., 1. - length(vW - uLuc[i].xy) / (uLuc[i].z * 1.4)); a += uLucB[i] * k * k; } c.rgb = mix(c.rgb, uMegla.rgb * c.a, uMegla.a) * uIzgled + c.rgb * a * .35; gl_FragColor = c * uMoc; }`;
const VODA = `uniform vec4 uPogled, uPljusk[4]; uniform sampler2D uSum; uniform float uCas, uPx, uGladina, uZadaj, uTalina; varying vec2 vW; ${LUCI}
float val(float x){ float h = sin(x * .031 + uCas * 1.7) * 1.7 + sin(x * .073 - uCas * 2.3) * .9
#if VALOV > 2
 + sin(x * .011 + uCas * .8) * 1.6 + sin(x * .19 + uCas * 3.1) * .32
#endif
 ; for(int i=0;i<4;i++){ float t = uPljusk[i].y; if(t <= 0.) continue; float d = abs(x - uPljusk[i].x), f = t * 120.; h -= uPljusk[i].z * sin((d - f) * .16) * exp(-abs(d - f) * .035) * exp(-t * 1.6) * 5.; } return h; }
void main(){ float x = vW.x + uZadaj * 37., y = vW.y - uGladina + uZadaj * 5., h = val(x) * (1. - uZadaj * .3), d = y - h; float al = smoothstep(-uPx, uPx, d); if(al < .004) discard;
  float n = texture2D(uSum, vec2(vW.x / 330. + uCas * .013, vW.y / 90. - uCas * .02)).r, n2 = texture2D(uSum, vec2(vW.x / 140. - uCas * .02, vW.y / 34.)).r;
  vec3 c = mix(vec3(.24,.56,.70), vec3(.045,.13,.30), smoothstep(0., 70., d)); c += vec3(1.,.62,.36) * smoothstep(.60,.80,n * .5 + n2 * .5) * exp(-d * .055) * .55; c += vec3(.25,.5,.6) * smoothstep(.62,.9,n) * .16;
  // svetlobni prameni in lomljene lise pod gladino
  c += vec3(.20,.42,.50) * smoothstep(.52, .86, texture2D(uSum, vec2((x + y * .4) / 170. + uCas * .006, .63)).r) * exp(-d * .016) * smoothstep(0., 9., d) * .75; c += vec3(.45,.80,.85) * smoothstep(.055, .0, abs(n - n2)) * exp(-d * .035) * .28;
  float p = smoothstep(2.6 + n2 * 2.4, .4, d); c = mix(c, vec3(.90,.97,1.), p * .85); c += luci(vec2(vW.x, uGladina), vec3(0.,0.,1.)) * exp(-d * .03) * (.12 + n2 * .35);
  if(uTalina > .5){ // talina: svetla žila pod temno skorjo, ki se počasi premika
    float sk = texture2D(uSum, vec2(vW.x / 210. + uCas * .006, y / 60. + uCas * .008)).r * .6 + n2 * .4, z = smoothstep(.62, .36, sk); c = mix(vec3(.42,.07,.02), vec3(1.25,.42,.05), z); c = mix(c, vec3(1.9,1.15,.32), pow(z, 3.) * .8 + smoothstep(7., 0., d) * .75); c *= mix(1., .62, smoothstep(10., 80., d)); al *= 1.; if(uZadaj > .5) c = mix(c, vec3(.55,.16,.08), .5); gl_FragColor = vec4(c * al, al); return; }
  if(uZadaj > .5) c = mix(c, vec3(.45,.42,.55), .45);
  float a = al * mix(uZadaj > .5 ? .85 : .70, .97, smoothstep(0., 60., d)); gl_FragColor = vec4(c * a, a); }`;

/** Žar nad talino: topla svetloba, ki pojema z višino. */
const ZAR = `uniform float uGladina, uCas; varying vec2 vW;
void main(){ float h = (uGladina - vW.y) / 150.; float k = exp(-h * 3.2) * (.9 + .1 * sin(uCas * 1.7 + vW.x * .02)) * smoothstep(1., .7, h); gl_FragColor = vec4(vec3(1., .36, .08) * k * .55, 0.); }`;

/** Zemlja nad jamo: strop se nadaljuje čez rob sveta. */
const NADSTROP = `uniform sampler2D uSum; varying vec2 vW;
void main(){ vec4 a = texture2D(uSum, vW / 260.), b = texture2D(uSum, vW / 71. + .31); vec3 c = mix(vec3(.225, .125, .085), vec3(.15, .085, .066), a.r) * (.8 + .4 * b.r);
  gl_FragColor = vec4(c * mix(1., .35, smoothstep(0., 420., -vW.y)), 1.); }`;

export class Okolje {
  /** o: videz iz karte — izgled = odtenek ozadja [r, g, b], strop = zemlja nad svetom, talina, prostor = id iz prostori.js, slike = false pusti klasično ozadje */
  constructor(scena, gladina, { izgled = [1, 1, 1], strop = false, talina = false, prostor = '', slike = true } = {}) {
    const P = PROSTORI[prostor], plast1 = P ? P.daljna : daljna, plast2 = P ? P.srednja : srednja; this.prostor = P ? prostor : ''; this.brez = !!P?.brez; if (P) izgled = izgled.map(c => (c + 1) / 2);   // hale so že obarvane
    this.uKam = { value: new THREE.Vector4(800, 400, 1.6, 0) }; this.scena = scena; this.gladina = { value: gladina }; this.pljuski = Array.from({ length: 4 }, () => new THREE.Vector4());
    const skupno = { uIzgled: { value: new THREE.Vector3(...izgled) }, uPogled: U.uPogled, uKam: this.uKam, uLuc: U.uLuc, uLucB: U.uLucB };
    this.nebo = plosca(material({ uniforms: { ...skupno, ...(P?.nebo ? { uIzgled: { value: new THREE.Vector3(...P.nebo) } } : {}), uSum: U.uSum, uCas: U.uCas, uVeter: U.uVeter }, fragmentShader: NEBO }), 0);
    const tex = c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.premultiplyAlpha = true; t.anisotropy = 2; return t; };
    // [platno, paralaksa, širina ene ponovitve, koliko nad izhodiščem je zgornji rob]
    this.plasti = [[trak(2048, plast1), 0.16, 1500, 330, P ? [0.5, 0.42, 0.5, 0.12] : [0.55, 0.4, 0.5, 0.25], 1], [trak(2048, (g, w, r) => plast2(g, w, r, null), 1.5), 0.34, 1620, 312, P ? [0.4, 0.34, 0.44, 0.16] : [0.5, 0.36, 0.48, 0.34], 1], [trak(2048, bliznja), 0.62, 2300, 420, [0.2, 0.2, 0.36, 0.3], 0.5]].map(([c, k, w, h, m, a], i) => plosca(material({ uniforms: { ...skupno, uTex: { value: tex(c) }, uL: { value: new THREE.Vector4(1, k, w, h) }, uMegla: { value: new THREE.Vector4(...m) }, uMoc: { value: a } }, fragmentShader: PLAST }), 1 + i * 2));
    const voda = (zadaj, red) => plosca(material({ defines: { VALOV: 4 }, uniforms: { uPogled: U.uPogled, uSum: U.uSum, uCas: U.uCas, uPx: U.uPx, uLuc: U.uLuc, uLucB: U.uLucB, uPljusk: { value: this.pljuski }, uGladina: this.gladina, uZadaj: { value: zadaj }, uTalina: { value: talina ? 1 : 0 } }, fragmentShader: VODA }), red);
    this.vodi = [voda(1, 8), voda(0, 30)];
    this.strop = strop ? plosca(material({ uniforms: { uPogled: U.uPogled, uSum: U.uSum }, fragmentShader: NADSTROP }), 9) : null;
    this.zar = talina ? plosca(material({ uniforms: { uPogled: U.uPogled, uCas: U.uCas, uGladina: this.gladina }, fragmentShader: ZAR }), 9) : null;
    this.zrak = ozracje(this.prostor, this.uKam, this.gladina, strop && !P);
    this.vse = [this.nebo, this.zrak, ...this.plasti, ...this.vodi, ...(strop ? [this.strop] : []), ...(talina ? [this.zar] : [])];
    scena.add(...this.vse);
    // pravi logotip Impola; brez datoteke ostane napis
    const im = new Image(); im.onload = () => { if (this.mrtvo) return; const m = this.plasti[1].material, t = tex(trak(2048, (g, w, r) => plast2(g, w, r, im), 1.5)); m.uniforms.uTex.value.dispose(); m.uniforms.uTex.value = t; }; im.src = new URL('../../pinball/assets/logos/impol.png', import.meta.url).href;
    // slika prizorišča se zlije čez nebo ter daljno in srednjo plast; do takrat (in ob napaki) ostane rezerva
    this.preklici = slike && P ? naloziOzadje(prostor, this.uKam, p => { this.slika = p; this.vse.push(p); scena.add(p); p.visible = true; if (this.q) this.kakovost(this.q); }) : null;
  }
  kakovost(q) { this.q = q; this.zrak.visible = q.plasti > 1; const cela = this.slika?.material.uniforms.uMoc.value >= 1; this.nebo.visible = !cela; this.plasti.forEach((p, i) => { p.visible = (i < 2 && cela) || (i === 2 && this.brez) ? false : q.plasti === 1 ? i === 1 || (i === 0 && !!this.prostor) : i < q.plasti; });        /* ena sama plast je srednja: tovarna z napisom */ for (const v of this.vodi) { if (v.material.defines.VALOV !== q.valov) { v.material.defines.VALOV = q.valov; v.material.needsUpdate = true; } } }
  pljusk(x, moc) { const p = this.pljuski.reduce((a, b) => ((b.y || 99) > (a.y || 99) ? b : a)); p.set(x, 0.001, moc, 0); }
  korak(dt, cam, v, gladina) {
    this.uKam.value.set(cam.x, cam.y, cam.w / cam.h, 0); this.gladina.value = gladina;
    for (const p of this.pljuski) if (p.y > 0) { p.y += dt; if (p.y > 4) p.y = 0; }
    this.nebo.postavi(v.x0, v.y0, v.x1, v.y1); if (this.zrak.visible) this.zrak.postavi(v.x0, v.y0, v.x1, v.y1);
    // ozadje se pri povečavi poveča manj kot teren
    this.plasti.forEach((p, i) => { p.material.uniforms.uL.value.x = Math.pow(cam.z / 1.6, 0.5 - i * 0.13) * (cam.h > cam.w ? 1.15 : 1); p.postavi(v.x0, v.y0, v.x1, v.y1); });
    if (this.strop) { this.strop.visible = v.y0 < 3; if (this.strop.visible) this.strop.postavi(v.x0, v.y0, v.x1, 3); }
    if (this.slika) { const u = this.slika.material.uniforms; u.uMer.value = Math.pow(cam.z / 1.6, 0.4) * (cam.h > cam.w ? 1.1 : 1); this.slika.postavi(v.x0, v.y0, v.x1, v.y1); if (u.uMoc.value < 1) { u.uMoc.value = Math.min(1, u.uMoc.value + Math.max(dt, 0.016) * 2.5); if (u.uMoc.value >= 1) this.kakovost(this.q); } }
    if (this.zar) { this.zar.visible = v.y1 > gladina - 150; if (this.zar.visible) this.zar.postavi(v.x0, gladina - 150, v.x1, gladina + 4); }
    const vidna = v.y1 > gladina - 14;
    for (const w of this.vodi) { w.visible = vidna; if (vidna) w.postavi(v.x0, gladina - 14, v.x1, Math.max(v.y1, gladina)); }
  }
  dispose() { this.mrtvo = true; this.preklici?.(); for (const m of this.vse) { m.removeFromParent(); m.material.uniforms.uTex?.value?.dispose(); m.material.dispose(); m.geometry.dispose(); } }
}
