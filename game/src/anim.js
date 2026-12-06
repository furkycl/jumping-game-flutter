// Prosedürel animasyon: koşu döngüsü, zıplama, düşme, iniş sönümü, savrulma, buz kayması, rüzgâra eğilme, sevinç
import { HIP_Y } from './chars.js';

const JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'hdL', 'uaR', 'faR', 'hdR', 'thL', 'snL', 'ftL', 'thR', 'snR', 'ftR'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = x => x * x * (3 - 2 * x);

export class Animator {
  constructor(ch, style = {}) {
    this.j = ch.j; this.t = 0; this.ph = 0; this.land = 0; this.landI = 0; this.cur = {}; this.hy = 0; this.lean = 0; this.side = 0;
    this.st = { heavy: style.heavy ?? 0, arm: style.arm ?? 1 }; // ağır karakter: daha kısa adım, daha az kol
    for (const k of JOINTS) this.cur[k] = [0, 0, 0];
    this.onStep = null; this.lastFoot = 0;
  }
  impact(vy) { const I = clamp((-vy - 3) / 16, 0, 1); if (I > 0.05) { this.land = 1; this.landI = Math.max(this.landI * this.land, I); } return I; }
  // s: {speed, max, g (yerde), vy, slide, hit, win, wind:[x,z] yerel, turn, swim}
  update(dt, s) {
    this.t += dt; const T = {}, t = this.t, heavy = this.st.heavy;
    for (const k of JOINTS) T[k] = [0, 0, 0];
    let hy = 0;
    const k = clamp(s.speed / 7, 0, 1.4), walk = clamp(s.speed / 2.2, 0, 1);
    // ── yer: dur / yürü / koş
    if (s.g && !s.hit) {
      const stride = 0.55 + 0.55 * Math.min(k, 1) - heavy * 0.1;
      this.ph += dt * Math.PI * s.speed / stride;
      const p = this.ph, sp = Math.sin(p), cp = Math.cos(p);
      const A = (0.25 + 0.5 * Math.min(k, 1.2)) * walk;
      T.thL[0] = -sp * A - 0.05 * k; T.thR[0] = sp * A - 0.05 * k;
      const knee = (a) => 0.08 + walk * (0.2 + 1.1 * Math.min(k, 1.2)) * Math.pow(Math.max(0, a), 1.6);
      T.snL[0] = knee(Math.cos(p + 0.5)) + 0.12 * walk; T.snR[0] = knee(Math.cos(p + Math.PI + 0.5)) + 0.12 * walk;
      T.ftL[0] = -(T.thL[0] + T.snL[0]) * 0.75 + 0.1 * walk * Math.max(0, -cp);
      T.ftR[0] = -(T.thR[0] + T.snR[0]) * 0.75 + 0.1 * walk * Math.max(0, cp);
      const arm = (0.18 + 0.55 * Math.min(k, 1.2)) * walk * this.st.arm;
      T.uaL[0] = sp * arm; T.uaR[0] = -sp * arm;
      T.faL[0] = -(0.2 + 1.0 * k * walk) - 0.35 * k * Math.max(0, -sp); T.faR[0] = -(0.2 + 1.0 * k * walk) - 0.35 * k * Math.max(0, sp);
      T.uaL[2] = 0.07 + 0.05 * k; T.uaR[2] = -0.07 - 0.05 * k;
      hy -= walk * (0.012 + 0.045 * Math.min(k, 1.2)) * Math.abs(sp) - 0.01 * walk;
      T.hips[1] = -0.12 * k * sp * walk; T.spine[1] = 0.1 * k * sp * walk; T.chest[1] = 0.12 * k * sp * walk;
      T.hips[2] = 0.04 * walk * cp;
      T.spine[0] = 0.04 + 0.16 * Math.min(k, 1.3) + this.lean; T.head[0] = -T.spine[0] * 0.7;
      // ayak sesi / toz
      const foot = sp > 0 ? 1 : -1; if (foot !== this.lastFoot && walk > 0.5 && this.onStep) this.onStep(foot, k); this.lastFoot = foot;
      // durma: nefes, ağırlık aktarma
      const idle = 1 - walk;
      if (idle > 0) {
        const br = Math.sin(t * 1.7);
        T.chest[0] += idle * (0.025 * br); T.spine[0] += idle * 0.01; T.head[0] += idle * (-0.02 * br);
        T.uaL[2] += idle * (0.1 + 0.02 * br); T.uaR[2] += idle * (-0.1 - 0.02 * br); T.faL[0] += idle * -0.12; T.faR[0] += idle * -0.12;
        T.hips[2] += idle * 0.03 * Math.sin(t * 0.5); T.thL[2] += idle * 0.03; T.thR[2] += idle * -0.01; T.snL[0] += idle * 0.05;
        T.head[1] += idle * 0.35 * Math.sin(t * 0.37) * Math.max(0, Math.sin(t * 0.21));
      }
      // buzda kayma: geniş duruş, kollar açık
      if (s.slide > 0) { const w = s.slide; T.thL[2] += 0.22 * w; T.thR[2] -= 0.22 * w; T.snL[0] += 0.3 * w; T.snR[0] += 0.3 * w; T.uaL[2] += 0.9 * w; T.uaR[2] -= 0.9 * w; T.faL[0] += 0.4 * w; T.faR[0] += 0.4 * w; T.spine[0] -= 0.1 * w; hy -= 0.06 * w; }
    }
    // ── havada
    if (!s.g && !s.hit) {
      const up = clamp(s.vy / 8, -1, 1);
      if (up > 0) { // yükselme: öndeki diz yukarı
        const a = up;
        T.thL[0] = -1.0 * a; T.snL[0] = 1.3 * a; T.ftL[0] = 0.2;
        T.thR[0] = 0.35 * a; T.snR[0] = 0.9 * a; T.ftR[0] = 0.3;
        T.uaL[0] = 0.5 * a; T.uaR[0] = -0.9 * a; T.uaL[2] = 0.3; T.uaR[2] = -0.3; T.faL[0] = -0.5; T.faR[0] = -0.8;
        T.spine[0] = 0.12; T.head[0] = -0.05;
      } else { // düşüş: bacaklar inişe hazır, kollar dengede
        const f = clamp(-up, 0, 1), fl = Math.sin(t * 13);
        T.thL[0] = -0.45 + 0.25 * f; T.snL[0] = 0.55 - 0.2 * f; T.thR[0] = -0.1; T.snR[0] = 0.35;
        T.ftL[0] = 0.15; T.ftR[0] = 0.1;
        T.uaL[2] = 0.45 + 0.45 * f + 0.15 * fl * f; T.uaR[2] = -0.45 - 0.45 * f - 0.15 * fl * f; T.uaL[0] = -0.55 - 0.1 * fl * f; T.uaR[0] = -0.55 + 0.1 * fl * f;
        T.faL[0] = -0.9; T.faR[0] = -0.9; T.uaL[1] = -0.3; T.uaR[1] = 0.3; T.spine[0] = 0.05 - 0.1 * f; T.head[0] = 0.12 * f;
      }
      this.lastFoot = 0;
    }
    // ── savrulma
    if (s.hit) {
      const w = Math.sin(t * 9);
      T.spine[0] = -0.45; T.chest[0] = -0.2; T.head[0] = -0.3;
      T.uaL[2] = 1.6 + 0.2 * w; T.uaR[2] = -1.6 - 0.2 * w; T.faL[0] = -0.3; T.faR[0] = -0.3;
      T.thL[0] = -0.6; T.snL[0] = 1.0; T.thR[0] = 0.3; T.snR[0] = 0.6; T.thL[2] = 0.3; T.thR[2] = -0.3;
    }
    // ── sevinç
    if (s.win) {
      const b = Math.abs(Math.sin(t * 5.5)), w = Math.sin(t * 11);
      T.uaL[2] = 2.7 + 0.15 * w; T.uaR[2] = -2.7 - 0.15 * w; T.faL[0] = -0.25; T.faR[0] = -0.25; T.hdL[2] = 0.3 * w; T.hdR[2] = -0.3 * w;
      T.thL[0] = -0.5 * b; T.snL[0] = 0.9 * b; T.thR[0] = -0.5 * b; T.snR[0] = 0.9 * b; T.ftL[0] = 0.3 * b; T.ftR[0] = 0.3 * b;
      T.spine[0] = -0.1; T.head[0] = -0.25; hy += 0.18 * b;
    }
    // ── iniş sönümü (yay)
    if (this.land > 0) {
      const c = sstep(this.land) * this.landI;
      hy -= 0.2 * c; T.thL[0] -= 0.75 * c; T.thR[0] -= 0.65 * c; T.snL[0] += 1.45 * c; T.snR[0] += 1.35 * c;
      T.ftL[0] -= 0.65 * c; T.ftR[0] -= 0.65 * c; T.spine[0] += 0.4 * c; T.head[0] -= 0.25 * c;
      T.uaL[0] -= 0.5 * c; T.uaR[0] -= 0.5 * c; T.uaL[2] += 0.25 * c; T.uaR[2] -= 0.25 * c;
      this.land = Math.max(0, this.land - dt * (2.6 + 2 * (1 - this.landI)));
    }
    // ── rüzgâra eğilme (yerel x: sağ/sol)
    if (s.wind) { T.spine[2] += clamp(-s.wind * 0.04, -0.3, 0.3); T.hips[2] += clamp(-s.wind * 0.015, -0.1, 0.1); }
    // ── dönüşte iç tarafa yatma
    T.spine[2] += clamp(-s.turn * 0.06 * k, -0.25, 0.25);
    // uygula (yumuşatma)
    const a = 1 - Math.exp(-dt * (s.g ? 20 : 12));
    for (const name of JOINTS) {
      const c = this.cur[name], tt = T[name];
      for (let i = 0; i < 3; i++) c[i] += (tt[i] - c[i]) * a;
      const jj = this.j[name]; jj.rotation.set(c[0], c[1], c[2]);
    }
    this.hy += (hy - this.hy) * Math.min(1, dt * 25);
    this.j.hips.position.y = HIP_Y + this.hy;
  }
}
