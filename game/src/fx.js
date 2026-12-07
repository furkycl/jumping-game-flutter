// Işıltı efektleri (Premium): karakterin arkasında iz bırakan parçacıklar.
// Online yarışta rakipler de görür (efekt numarası varlık bilgisiyle gönderilir).
import * as THREE from 'three';
import { _t } from './i18n.js';

export const FX = [
  { ad: _t('Efekt yok') },
  { ad: _t('Yıldız Tozu'), shape: 'star', colors: [0xfff3b0, 0xffd45a, 0xffffff], rise: 0.4, size: 0.16 },
  { ad: _t('Kalpler'), shape: 'heart', colors: [0xff5c9a, 0xff8fb8, 0xffc2d6], rise: 0.9, size: 0.2 },
  { ad: _t('Neon İz'), shape: 'dot', colors: [0x39ff9e, 0x2ee6ff, 0xb04bff], rise: 0, size: 0.2, dense: 1.6 },
  { ad: _t('Alev'), shape: 'dot', colors: [0xffd04a, 0xff7a1a, 0xff3b1a], rise: 1.8, size: 0.22, shrink: true },
  { ad: _t('Gökkuşağı'), shape: 'dot', rainbow: true, rise: 0.2, size: 0.18, dense: 1.4 },
  { ad: _t('Kar Taneleri'), shape: 'snow', colors: [0xffffff, 0xcfefff, 0x9fd8ff], rise: -0.3, size: 0.17 },
];
export const fxIndex = i => Math.max(0, Math.min(FX.length - 1, (+i | 0)));

const SPRITES = {};
function sprite(shape) {
  if (SPRITES[shape]) return SPRITES[shape];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.translate(32, 32); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  if (shape === 'heart') {
    g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-30, -2, -18, -26, 0, -10); g.bezierCurveTo(18, -26, 30, -2, 0, 18); g.fill();
  } else if (shape === 'star') {
    g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 28, a = i / 8 * Math.PI * 2; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.fill();
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 14); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(-32, -32, 64, 64);
  } else if (shape === 'snow') {
    g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.moveTo(0, -14); g.lineTo(-7, -21); g.moveTo(0, -14); g.lineTo(7, -21); g.stroke(); g.restore(); }
  } else {
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 30); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.7)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(-32, -32, 64, 64);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (SPRITES[shape] = t);
}

const VERT = `attribute float size; attribute float alpha; attribute vec3 tint; varying float vA; varying vec3 vC;
void main(){ vA = alpha; vC = tint; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * (520.0 / -mv.z); gl_Position = projectionMatrix * mv; }`;
const FRAG = `uniform sampler2D map; varying float vA; varying vec3 vC;
void main(){ vec4 t = texture2D(map, gl_PointCoord); if (t.a * vA < 0.01) discard; gl_FragColor = vec4(vC * 1.6, t.a * vA); }`;

export class Trail {
  constructor(scene, max = 220) {
    this.scene = scene; this.max = max; this.kind = 0; this.acc = 0; this.t = 0; this.n = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.ttl = new Float32Array(max);
    this.sz = new Float32Array(max); this.al = new Float32Array(max); this.col = new Float32Array(max * 3); this.base = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.al, 1)); g.setAttribute('tint', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: sprite('dot') } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; this.pts.visible = false; scene.add(this.pts);
    this.tmp = new THREE.Color();
  }
  set(kind) { kind = fxIndex(kind); if (kind === this.kind) return; this.kind = kind; this.life.fill(0); this.al.fill(0); if (kind) this.mat.uniforms.map.value = sprite(FX[kind].shape); this.pts.visible = !!kind; }
  emit(pos, k, spread = 0.25) {
    const f = FX[this.kind]; if (!f.size) return;
    for (let n = 0; n < k; n++) {
      const i = this.n = (this.n + 1) % this.max;
      this.p[i * 3] = pos.x + (Math.random() - 0.5) * spread; this.p[i * 3 + 1] = pos.y + 0.15 + Math.random() * 1.1; this.p[i * 3 + 2] = pos.z + (Math.random() - 0.5) * spread;
      this.v[i * 3] = (Math.random() - 0.5) * 0.6; this.v[i * 3 + 1] = f.rise * (0.6 + Math.random() * 0.8); this.v[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
      this.ttl[i] = this.life[i] = 0.55 + Math.random() * 0.6; this.base[i] = f.size * (0.6 + Math.random() * 0.8);
      if (f.rainbow) this.tmp.setHSL((this.t * 0.35 + Math.random() * 0.08) % 1, 1, 0.6); else this.tmp.setHex(f.colors[(Math.random() * f.colors.length) | 0]);
      this.col[i * 3] = this.tmp.r; this.col[i * 3 + 1] = this.tmp.g; this.col[i * 3 + 2] = this.tmp.b;
    }
  }
  /** Anlık patlama: zıplama, iniş, bitiş. */
  burst(pos, k = 24) { if (this.kind) this.emit(pos, k, 0.8); }
  update(dt, pos, speed = 0) {
    this.t += dt; if (!this.kind) return;
    const f = FX[this.kind]; this.acc += dt * (speed > 0.5 ? 60 : 26) * (f.dense || 1);
    const k = this.acc | 0; if (k) { this.acc -= k; this.emit(pos, Math.min(k, 8)); }
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.al[i] = 0; continue; }
      this.life[i] -= dt; const r = Math.max(0, this.life[i] / this.ttl[i]);
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      this.al[i] = Math.min(1, r * 1.6) * (0.75 + 0.25 * Math.sin(this.t * 30 + i));
      this.sz[i] = this.base[i] * (f.shrink ? r : 0.5 + 0.5 * r);
    }
    const g = this.pts.geometry; for (const a of ['position', 'size', 'alpha', 'tint']) g.attributes[a].needsUpdate = true;
  }
  dispose() { this.scene.remove(this.pts); this.pts.geometry.dispose(); this.mat.dispose(); }
}
