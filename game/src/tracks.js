// Uzun parkurlar: denenmiş segment şablonları ileri (-z) doğru zincirlenir.
import { _t, _tf } from './i18n.js';
// Her şablon, oyuncunun durduğu sabit kutunun uzak kenarından (z) ve üst yüzeyinden (y) başlar,
// yeni bir sabit kutuyla biter. Bot için rota noktalarını da üretir.
const B = (x, top, z, w, d, o = {}) => { const h = o.h ?? 0.6; return { t: 'box', x, y: top - h / 2, z, w, h, d, ...o }; };
const T = (t, x, top, z, w, d, o = {}) => B(x, top, z, w, d, { ...o, t });

export const SEG = {
  steps(z, y) { const e = [], r = []; let zc = z;
    for (let i = 0; i < 3; i++) { const x = i % 2 ? -1.5 : 1.5; const top = y + 0.7 * (i + 1); zc = zc - 1.8 - 1.25; e.push(B(x, top, zc, 2.5, 2.5)); r.push([x, top, zc]); zc -= 1.25; }
    const ty = y + 2.1, lz = zc - 2 - 1.5; e.push(B(0, ty, lz, 3, 3)); r.push([0, ty, lz]); return { e, r, z: lz - 1.5, y: ty }; },
  crumbles(z, y) { const e = [], r = []; let zc = z - 1 - 1;
    [0, 1, 0, -1].forEach(x => { e.push(T('crumble', x, y, zc, 2, 2)); r.push([x, y, zc]); zc -= 3; });
    const lz = zc + 1 - 2 - 1.5; e.push(B(0, y, lz, 3, 3)); r.push([0, y, lz]); return { e, r, z: lz - 1.5, y }; },
  moving(z, y) { const mz = z - 2 - 1.25, lz = mz - 1.25 - 2 - 1.5;
    return { e: [T('move', -3, y, mz, 2.5, 2.5, { to: [6, 0, 0], per: 3.5, ph: 0 }), B(0, y, lz, 3, 3)], r: [[0, y, mz, 'f5.6'], [0, y, lz]], z: lz - 1.5, y }; },
  elevator(z, y) { const mz = z - 1.5 - 1.25, lz = mz - 1.25 - 1.5 - 1.5;
    return { e: [T('move', 0, y, mz, 2.5, 2.5, { to: [0, 3, 0], per: 3, ph: 0 }), B(0, y + 3, lz, 3, 3)], r: [[0, y, mz, 'w'], [0, y + 3, lz, 'y' + (y + 2.9).toFixed(2)]], z: lz - 1.5, y: y + 3 }; },
  sweep(z, y) { const fz = z - 7; return { e: [B(0, y, fz, 3, 14), { t: 'sweep', x: -1.6, z: fz, y0: y + 0.15, y1: y + 0.75, len: 6.4, spd: 1.7, cross: 0 }], r: [[0, y, z - 0.6], [0, y, z - 13.5]], z: z - 14, y }; },
  pend(z, y) { const fz = z - 1.5 - 7; return { e: [B(0, y, fz, 2.4, 14), { t: 'pend', x: 0, z: fz + 2.5, py: y + 5.5, len: 4.8, amp: 1.0, per: 2.3, ph: 0 }, { t: 'pend', x: 0, z: fz - 2.5, py: y + 5.5, len: 4.8, amp: 1.0, per: 2.0, ph: 1.6 }],
    r: [[0, y, fz + 6.4], [0, y, fz - 6.4]], z: fz - 7, y }; },
  spikes(z, y) { const fz = z - 1.5 - 6; return { e: [B(0, y, fz, 4, 12), { t: 'spike', x: 0, y, z: fz + 2, w: 4, d: 2, per: 2.4, on0: 0, onD: 1.0 }, { t: 'spike', x: 0, y, z: fz - 2.5, w: 4, d: 2, per: 2.4, on0: 1.2, onD: 1.0 }],
    r: [[0, y, fz + 5.4], [0, y, fz - 5.4]], z: fz - 6, y }; },
  lasers(z, y) { const fz = z - 1.5 - 6; return { e: [B(0, y, fz, 3, 12), { t: 'laser', x: 0, z: fz + 2, y0: y, y1: y + 2.2, w: 3, per: 2, on0: 0, onD: 1 }, { t: 'laser', x: 0, z: fz - 2.5, y0: y + 0.1, y1: y + 0.5, w: 3, per: 0, on0: 0, onD: 0 }],
    r: [[0, y, fz + 5.4], [0, y, fz - 5.4]], z: fz - 6, y }; },
  boost(z, y) { const az = z - 1.5 - 3, bz = az - 1.25; const l = { x: 0, y: y - 0.03, z: bz, w: 1.8, h: 0.08, d: 1.8, t: 'boost', dir: [0, -1], v: 13 }; const lz = az - 3 - 6.5 - 2;
    return { e: [B(0, y, az, 3, 6), l, B(0, y, lz, 3, 4)], r: [[0, y, az + 2], [0, y, bz], [0, y, lz]], z: lz - 2, y }; },
  discs(z, y) { const z1 = z - 2 - 1.8, z2 = z1 - 4.6, lz = z2 - 1.8 - 2 - 1.5;
    return { e: [{ t: 'disc', x: 0, y: y - 0.4, z: z1, r: 1.8, h: 0.8, spd: 1.0 }, { t: 'disc', x: 3, y: y - 0.4, z: z2, r: 1.8, h: 0.8, spd: -1.2 }, B(0, y, lz, 3, 3)], r: [[0, y, z1], [3, y, z2], [0, y, lz]], z: lz - 1.5, y }; },
  pad(z, y) { const az = z - 1.5 - 1.5, hz = az - 1.5 - 2 - 2;
    return { e: [B(0, y, az, 3, 3), { t: 'pad', x: 0, y: y + 0.08, z: az, w: 1.6, h: 0.16, d: 1.6 }, B(0, y + 4, hz, 4, 4)], r: [[0, y, az], [0, y + 4, hz]], z: hz - 2, y: y + 4 }; },
  blink(z, y) { const e = [], r = []; let zc = z - 1.5 - 1.25;
    [0, 1.5, 0].forEach(on0 => { e.push(T('blink', 0, y, zc, 2.5, 2.5, { per: 3, on0, onD: 1.8 })); r.push([0, y, zc, 'w']); zc -= 1.25 + 1.5 + 1.25; });
    const lz = zc + 1.25 - 1.5 - 1.5; e.push(B(0, y, lz, 3, 3)); r.push([0, y, lz]); return { e, r, z: lz - 1.5, y }; },
  sw(z, y) { const e = [], r = []; const nz = z - 1.5 - 1.5; e.push(B(0, y, nz, 3, 3)); r.push([0, y, nz]); let zc = nz - 1.5;
    [1, 0, 1].forEach((c, i) => { zc -= 1.5 + 1.25; const top = y + 0.5 * (i + 1); e.push(T('sw', 0, top, zc, 2.5, 2.5, { c })); r.push([0, top, zc, i === 0 ? 'pre0' : '']); zc -= 1.25; });
    const ty = y + 1.5, lz = zc - 2 - 1.5; e.push(B(0, ty, lz, 3, 3)); r.push([0, ty, lz]); return { e, r, z: lz - 1.5, y: ty }; },
  ice(z, y) { const fz = z - 1.5 - 5, t1 = fz - 5 - 1.5 - 1.25, t2 = t1 - 1.25 - 1.5 - 1.25, lz = t2 - 1.25 - 1.5 - 1.5;
    return { e: [B(0, y, fz, 3, 10, { ice: 1 }), B(0.8, y, t1, 2.5, 2.5, { ice: 1 }), B(-0.8, y, t2, 2.5, 2.5, { ice: 1 }), B(0, y, lz, 3, 3)], r: [[0, y, fz + 4], [0, y, fz - 4.3], [0.8, y, t1], [-0.8, y, t2], [0, y, lz]], z: lz - 1.5, y }; },
  wind(z, y) { const fz = z - 1.5 - 6; return { e: [B(0, y, fz, 2.4, 12), { t: 'wind', x: 0, y: y + 2, z: fz + 3, w: 8, h: 4, d: 5, f: [8, 0, 0], per: 2.6, onD: 1.4, ph: 0 }, { t: 'wind', x: 0, y: y + 2, z: fz - 3, w: 8, h: 4, d: 5, f: [-8, 0, 0], per: 2.6, onD: 1.4, ph: 1.3 }],
    r: [[0, y, fz + 5.4], [0, y, fz - 5.4]], z: fz - 6, y }; },
  updraft(z, y) { const cz = z - 1 - 1.3, hz = cz - 1.3 - 0.8 - 2;
    return { e: [{ t: 'wind', x: 0, y: y + 5, z: cz, w: 2.6, h: 10, d: 2.6, f: [0, 44, 0], up: 1 }, B(0, y + 5, hz, 4, 4)], r: [[0, y + 10, cz, 'hover'], [0, y + 5, hz]], z: hz - 2, y: y + 5 }; },
  inv(z, y) { const pts = [[1.2, 0.4], [-1.2, 0.8], [1, 1.2]]; const e = [], r = []; let zc = z - 1.8 - 1.1;
    pts.forEach(([x, dy]) => { e.push(T('inv', x, y + dy, zc, 2.2, 2.2)); r.push([x, y + dy, zc]); zc -= 1.1 + 1.6 + 1.1; });
    const ty = y + 1.2, lz = zc + 1.1 - 1.8 - 1.5; e.push(B(0, ty, lz, 3, 3)); r.push([0, ty, lz]); return { e, r, z: lz - 1.5, y: ty }; },
  conv(z, y) { const fz = z - 1 - 5, lz = fz - 5 - 2 - 1.5;
    return { e: [B(0, y, fz, 2.5, 10, { conv: [0, 3.5] }), B(0, y + 0.6, fz, 2.5, 0.5, { h: 0.6 }), B(0, y, lz, 3, 3)], r: [[0, y, fz + 4.2], [0, y, fz + 0.9], [0, y + 0.6, fz], [0, y, fz - 4.2], [0, y, lz]], z: lz - 1.5, y }; },
};


// ── yaratıcı set parçaları
Object.assign(SEG, {
  // merkezdeki taş sütunun etrafında 540° dönen merdiven
  spiral(z, y) { const R = 4.5, n = 19, zc = z - 1.2 - 0.9 - R, e = [{ t: 'disc', x: 0, y: y + 2.5, z: zc, r: 2.4, h: 17, spd: 0, pillar: 1 }], r = [];
    for (let k = 0; k < n; k++) { const th = Math.PI / 2 - k * Math.PI / 6, x = +(R * Math.cos(th)).toFixed(3), zz = +(zc + R * Math.sin(th)).toFixed(3), top = y + 0.6 * k; e.push(B(x, top, zz, 1.8, 1.8)); r.push([x, top, zz]); }
    const ty = y + 0.6 * (n - 1), lz = zc - R - 0.9 - 1.5 - 1.5; e.push(B(0, ty, lz, 3, 3)); r.push([0, ty, lz]); return { e, r, z: lz - 1.5, y: ty }; },
  // dar kirişlerden kıvrılan yol; bir sarkaç ve zamanlı diken
  serpent(z, y) { const zA = z - 1.5 - 1, e = [], r = [];
    const box = (x, zz, w = 2, d = 2) => e.push(B(x, y, zz, w, d));
    box(0, zA); e.push(B(4.5, y, zA, 7, 1)); box(9, zA); e.push(B(9, y, zA - 4, 1, 6)); box(9, zA - 8); e.push(B(0, y, zA - 8, 16, 1)); box(-9, zA - 8);
    e.push(B(-9, y, zA - 12, 1, 6)); box(-9, zA - 16); e.push(B(-4.75, y, zA - 16, 6.5, 1)); box(0, zA - 16, 3, 3);
    e.push({ t: 'pend', x: 9, z: zA - 4, py: y + 5.5, len: 4.8, amp: 0.9, per: 2.4, ph: 0 });
    e.push({ t: 'spike', x: 0, y, z: zA - 8, w: 1.6, d: 1.2, per: 2.2, on0: 0, onD: 0.9 });
    r.push([0, y, zA], [9, y, zA], [9, y, zA - 8], [-9, y, zA - 8], [-9, y, zA - 16], [0, y, zA - 16]); return { e, r, z: zA - 16 - 1.5, y }; },
  // yaylı adalar zinciri
  tramp(z, y) { const e = [], r = []; let zc = z - 1.5 - 1;
    [0, 2, -2, 0].forEach((x, k) => { e.push(B(x, y, zc, 2, 2), { t: 'pad', x, y: y + 0.08, z: zc, w: 1.6, h: 0.16, d: 1.6 }); r.push([x, y, zc]); if (k < 3) zc -= 6; });
    const hz = zc - 1 - 2 - 2; e.push(B(0, y + 4, hz, 4, 4)); r.push([0, y + 4, hz]); return { e, r, z: hz - 2, y: y + 4 }; },
  // dönen dev çark ve üstünde süpürge
  wheel(z, y) { const zc = z - 1.5 - 5, lz = zc - 5 - 2 - 1.5;
    return { e: [{ t: 'disc', x: 0, y: y - 0.4, z: zc, r: 5, h: 0.8, spd: 0.45 }, { t: 'sweep', x: 0, z: zc, y0: y + 0.15, y1: y + 0.75, len: 9, spd: 1.3, cross: 0 }, B(0, y, lz, 3, 3)],
      r: [[0, y, zc + 4], [2.6, y, zc], [0, y, zc - 4], [0, y, lz]], z: lz - 1.5, y }; },
  // ayrılan yol: solda uzun ve kolay, sağda hız pedi ile kısa ve riskli
  fork(z, y) { const zS = z - 1.5 - 1.5, e = [B(0, y, zS, 11, 3)];
    for (let k = 0; k < 4; k++) e.push(B(-4, y, zS - 1.5 - 1.5 - 1.25 - k * 4, 2.5, 2.5));
    e.push(B(4, y, zS - 7, 3, 8), { t: 'boost', x: 4, y: y - 0.03, z: zS - 9.5, w: 1.8, h: 0.08, d: 1.8, dir: [0, -1], v: 13 });
    const mz = zS - 19.5; e.push(B(0, y, mz, 11, 3)); const lz = mz - 1.5 - 1.5 - 1.5; e.push(B(0, y, lz, 3, 3));
    return { e, r: [[4, y, zS], [4, y, zS - 4], [4, y, zS - 9.5], [4, y, mz], [0, y, lz]], z: lz - 1.5, y }; },
});

// ── Altın Tapınak parçaları (Premium dünyası)
Object.assign(SEG, {
  // yukarı kıvrılan çöken taşlar
  crumbleUp(z, y) { const e = [], r = []; let zc = z - 1.5 - 1;
    [1, -1, 1, -1].forEach((x, k) => { const top = y + 0.7 * (k + 1); e.push(T('crumble', x, top, zc, 2, 2)); r.push([x, top, zc]); zc -= 3; });
    const ty = y + 2.8, lz = zc + 1 - 2 - 1.5; e.push(B(0, ty, lz, 3, 3)); r.push([0, ty, lz]); return { e, r, z: lz - 1.5, y: ty }; },
});

const BOT_T = [21.5, 34.3, 36.4, 32.1, 40.2, 76.3, 41.1, 38.9, 33.4, 31.9, 106.8]; // botun bitirme süreleri (madalya ayarı)
const TRACKS = [
  { name: _t("Hızlı Tur"), w: 0, tip: _t("Kısa ve hızlı bir tur. Online yarışların ısınma parkuru."), segs: ['steps', 'moving', 'pad', 'boost', 'discs', 'crumbles'] },
  { name: _t("Kanyon Maratonu"), w: 1, tip: _t("Uzun bir kanyon koşusu. Kontrol noktalarına güven, acele etme."),
    segs: ['steps', 'pend', 'spikes', 'boost', 'discs', 'crumbles', 'moving', 'sweep', 'elevator', 'pend', 'spikes', 'boost'] },
  { name: _t("Buzul Geçidi"), w: 2, tip: _t("Buz, rüzgâr ve renk blokları. Zıplamalarını say."), segs: ['ice', 'sw', 'wind', 'blink', 'inv', 'lasers', 'ice', 'sw', 'pend', 'updraft'] },
  { name: _t("Gök Kulesi"), w: 0, tip: _t("Sürekli yukarı. Aşağı bakma."), segs: ['steps', 'elevator', 'pad', 'updraft', 'steps', 'elevator', 'crumbles', 'pad', 'updraft', 'steps'] },
  { name: _t("Sonsuz Köprü"), w: 2, tip: _t("Dar köprüler, baltalar, lazerler. Sabır kazandırır."),
    segs: ['sweep', 'pend', 'lasers', 'conv', 'sweep', 'pend', 'spikes', 'blink', 'sw', 'lasers', 'pend', 'boost', 'discs'] },
  { name: _t("Ölüm Koşusu"), w: 1, tip: _t("En uzun ve en zor parkur. Bitirebilen az."),
    segs: ['steps', 'crumbles', 'pend', 'moving', 'spikes', 'boost', 'sweep', 'blink', 'elevator', 'lasers', 'discs', 'conv', 'pend', 'sw', 'crumbles', 'wind', 'updraft', 'spikes', 'pend', 'inv', 'boost', 'discs'] },
  { name: _t("Sarmal Kule"), w: 3, tip: _t("Gece. Taş sütunun etrafında dönerek tırman; neon ışıklar yolu gösterir."), segs: ['steps', 'spiral', 'tramp', 'spiral', 'updraft', 'crumbles'] },
  { name: _t("Yılan Yolu"), w: 4, tip: _t("Okyanus üstünde kıvrılan dar kirişler. Denize düşme."), segs: ['serpent', 'discs', 'pend', 'serpent', 'boost', 'wheel', 'serpent'] },
  { name: _t("Trambolin Adaları"), w: 4, tip: _t("Adadan adaya zıpla. Ayrılan yolda kısa ama riskli tarafı seçebilirsin."), segs: ['tramp', 'inv', 'tramp', 'fork', 'discs', 'tramp', 'boost', 'fork'] },
  { name: _t("Dev Çark"), w: 3, tip: _t("Çarkların üstünde dönen kollar var. Çark seni taşırken doğru anı kolla."), segs: ['wheel', 'sw', 'wheel', 'spikes', 'spiral', 'lasers', 'wheel'] },
  { name: _t("Gece Maratonu"), w: 3, tip: _t("Çok uzun bir gece koşusu: her şeyden biraz, hepsi art arda."),
    segs: ['steps', 'serpent', 'tramp', 'wheel', 'crumbles', 'spiral', 'pend', 'fork', 'sw', 'blink', 'lasers', 'serpent', 'discs', 'updraft', 'wheel', 'spikes', 'tramp', 'inv', 'boost', 'spiral', 'conv', 'wheel'] },
];

export function assemble(segs, startW) {
  const ents = [B(0, 0, 0, 4, 4, { start: 1 })], route = []; let z = -2, y = 0, n = 0;
  segs.forEach((name, i) => {
    const s = SEG[name](z, y); ents.push(...s.e); route.push(...s.r); z = s.z; y = s.y; n++;
    const last = s.r[s.r.length - 1];
    if (n % 3 === 0 && i < segs.length - 1) ents.push({ t: 'cp', x: last[0], y: last[1], z: last[2] });
  });
  const gz = z - 2 - 2; ents.push(B(0, y, gz, 4, 4, { gold: 1 }), { t: 'goal', x: 0, y, z: gz }); route.push([0, y, gz]);
  return { ents, route, len: Math.round(-gz) };
}
export function makeTracks() {
  return TRACKS.map((tr, ti) => {
    const a = assemble(tr.segs);
    return { name: tr.name, w: tr.w, grp: 3, track: 1, tip: tr.tip, medals: [Math.ceil(BOT_T[ti] * 1.3 + 2), Math.ceil(BOT_T[ti] * 1.8 + 4), Math.ceil(BOT_T[ti] * 2.6 + 8)], ...a };
  });
}
// tohumlu rastgele (herkese aynı günlük parkur)
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const POOL_EASY = ['steps', 'crumbles', 'moving', 'pad', 'discs', 'boost', 'blink', 'tramp', 'elevator'];
const POOL_MID = ['pend', 'spikes', 'sweep', 'lasers', 'ice', 'conv', 'serpent', 'spiral', 'fork', 'inv', 'updraft'];
const POOL_HARD = ['sw', 'wind', 'wheel'];
export function dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function makeDaily(key = dayKey()) {
  let h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = rng(h), pick = a => a[Math.floor(r() * a.length)], segs = [];
  for (let i = 0; i < 14; i++) { const pool = i < 3 ? POOL_EASY : i < 9 ? [...POOL_EASY, ...POOL_MID] : [...POOL_MID, ...POOL_HARD]; let s; do { s = pick(pool); } while (s === segs[segs.length - 1]); segs.push(s); }
  const a = assemble(segs);
  return { name: _t("Günün Parkuru"), w: Math.floor(r() * 5), daily: key, track: 1, tip: _t("Bugün herkes bu parkurda yarışıyor. Yarın yepyeni bir parkur gelecek."), medals: [999, 999, 999], ...a };
}
// sonsuz koşu: oyuncu ilerledikçe yeni segmentler üretilir; zorluk mesafeyle artar
export function makeEndless(seed = Date.now()) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)];
  const L = { name: _t("Sonsuz Koşu"), w: Math.floor(r() * 5), endless: 1, track: 1, tip: _t("Ne kadar uzağa gidebilirsin? 3 canın var."), medals: [999, 999, 999], ents: [B(0, 0, 0, 4, 4, { start: 1 })], route: [], frontZ: -2, frontY: 0, n: 0, last: '' };
  L.stream = () => {
    const d = -L.frontZ, pool = d < 120 ? POOL_EASY : d < 350 ? [...POOL_EASY, ...POOL_MID] : [...POOL_MID, ...POOL_HARD, 'pend', 'spikes'];
    let name; do { name = pick(pool); } while (name === L.last); L.last = name;
    const s = SEG[name](L.frontZ, L.frontY); const last = s.r[s.r.length - 1];
    s.e.push({ t: 'cp', x: last[0], y: last[1], z: last[2] }); L.route.push(...s.r); L.frontZ = s.z; L.frontY = s.y; L.n++; return s.e;
  };
  for (let i = 0; i < 3; i++) L.ents.push(...L.stream());
  return L;
}
