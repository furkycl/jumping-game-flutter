// Gerçekçi ortam: fiziksel gökyüzü, güneş, ortam yansıması, arazi, ağaçlar, bulutlar, sis, bloom
import { _t, _tf } from './i18n.js';
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, tex } from './textures.js';

export const WORLDS = [
  { name: _t("Yeşil Vadi"), sky: { elev: 38, azim: 145, turb: 3.5, ray: 1.4, mie: 0.004, g: 0.8 }, sun: 0xfff2dc, sunI: 3.0, hemi: [0xcfe6ff, 0x5a6b3a, 0.6], fog: 0xa9c4d8, exp: 0.5,
    top: 'grass', side: 'rock', ground: [[0.22, 0.34, 0.12], [0.36, 0.42, 0.2], [0.45, 0.43, 0.4], [0.95, 0.96, 0.98]], trees: 'pine', terrainY: -46 },
  { name: _t("Kızıl Kanyon"), sky: { elev: 9, azim: 235, turb: 7, ray: 2.2, mie: 0.008, g: 0.86 }, sun: 0xffc48a, sunI: 3.4, hemi: [0xffd9b8, 0x7a3a22, 0.55], fog: 0xd9a27c, exp: 0.52,
    top: 'sand', side: 'sandstone', ground: [[0.66, 0.42, 0.26], [0.74, 0.46, 0.27], [0.58, 0.28, 0.16], [0.8, 0.55, 0.35]], trees: 'rock', terrainY: -44 },
  { name: _t("Buz Kalesi"), sky: { elev: 5, azim: 200, turb: 1.6, ray: 3.2, mie: 0.003, g: 0.75 }, sun: 0xffd2b5, sunI: 2.6, hemi: [0xbcd4ff, 0x4a5a78, 0.75], fog: 0x9fb3d0, exp: 0.56,
    top: 'snow', side: 'icestone', ground: [[0.8, 0.85, 0.92], [0.9, 0.93, 0.97], [0.45, 0.5, 0.58], [0.97, 0.98, 1.0]], trees: 'snowpine', terrainY: -46, stars: 1 },
  { name: _t("Neon Gece"), sky: { elev: -4, azim: 200, turb: 0.6, ray: 0.5, mie: 0.002, g: 0.7 }, sun: 0xa8c0ff, sunI: 1.1, hemi: [0x4a5a90, 0x0c0f18, 0.7], fog: 0x0b1222, exp: 0.95,
    top: 'rock', side: 'bricks', ground: [[0.08, 0.1, 0.12], [0.12, 0.14, 0.16], [0.16, 0.17, 0.2], [0.5, 0.55, 0.65]], trees: 'pine', terrainY: -46, stars: 1, night: 1, neon: 1, moon: { elev: 32, azim: 150 } },
  { name: _t("Okyanus Adaları"), sky: { elev: 26, azim: 160, turb: 2.2, ray: 1.3, mie: 0.003, g: 0.8 }, sun: 0xfff1dc, sunI: 3.0, hemi: [0xd2ecff, 0x2b6070, 0.7], fog: 0xa9cde2, exp: 0.5,
    top: 'sand', side: 'rock', ground: [[0.76, 0.68, 0.5], [0.3, 0.48, 0.2], [0.42, 0.4, 0.36], [0.9, 0.9, 0.9]], trees: 'pine', terrainY: -20, sea: -7 },
  // Premium: gün batımında altın tapınak
  { name: _t("Altın Tapınak"), sky: { elev: 7, azim: 250, turb: 4.5, ray: 1.9, mie: 0.006, g: 0.86 }, sun: 0xffc27a, sunI: 3.3, hemi: [0xffe3b8, 0x6b4a22, 0.62], fog: 0xe5b47a, exp: 0.54,
    top: 'marble', side: 'sandstone', ground: [[0.7, 0.52, 0.26], [0.78, 0.6, 0.32], [0.55, 0.38, 0.2], [0.92, 0.8, 0.55]], trees: 'rock', terrainY: -24, sea: -7, neon: 'gold' },
];

export class Env {
  constructor(R, scene, cam, quality) {
    this.R = R; this.scene = scene; this.cam = cam; this.pmrem = new THREE.PMREMGenerator(R);
    this.sky = new Sky(); this.sky.scale.setScalar(4000); scene.add(this.sky);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6); scene.add(this.hemi);
    this.sunDir = new THREE.Vector3(); this.group = null; this.wi = -1; this.envRT = null;
    this.setQuality(quality);
  }
  setQuality(q) {
    this.q = q; const R = this.R;
    R.setPixelRatio(Math.min(devicePixelRatio, q === 2 ? 2 : q === 1 ? 1.5 : 1));
    R.shadowMap.enabled = true; R.shadowMap.type = q === 0 ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    const ms = q === 2 ? 2048 : q === 1 ? 1536 : 1024; this.sun.shadow.mapSize.set(ms, ms);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    Object.assign(this.sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.025;
    if (this.composer) { this.composer.dispose?.(); this.composer = null; }
    if (q >= 1) {
      const size = R.getDrawingBufferSize(new THREE.Vector2());
      const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q === 2 ? 4 : 0 });
      this.composer = new EffectComposer(R, rt);
      this.composer.addPass(new RenderPass(this.scene, this.cam));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.16, 0.5, 0.96); this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
  }
  resize(w, h) { this.R.setSize(w, h, false); if (this.composer) { this.composer.setPixelRatio(this.R.getPixelRatio()); this.composer.setSize(w, h); } }
  render() { if (this.composer) this.composer.render(); else this.R.render(this.scene, this.cam); }
  set(wi, zLen = 70) {
    if (wi === this.wi) return; this.wi = wi; const W = WORLDS[wi], u = this.sky.material.uniforms;
    u.turbidity.value = W.sky.turb; u.rayleigh.value = W.sky.ray; u.mieCoefficient.value = W.sky.mie; u.mieDirectionalG.value = W.sky.g;
    const phi = THREE.MathUtils.degToRad(90 - W.sky.elev), th = THREE.MathUtils.degToRad(W.sky.azim);
    this.sunDir.setFromSphericalCoords(1, phi, th); u.sunPosition.value.copy(this.sunDir);
    this.lightDir = this.sunDir.clone(); if (W.moon) this.lightDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - W.moon.elev), THREE.MathUtils.degToRad(W.moon.azim));
    this.sun.color.set(W.sun); this.sun.intensity = W.sunI; this.hemi.color.set(W.hemi[0]); this.hemi.groundColor.set(W.hemi[1]); this.hemi.intensity = W.hemi[2];
    this.R.toneMappingExposure = W.exp;
    // ortam yansıması: gökyüzünden PMREM
    const tmp = new THREE.Scene(); const sk = new Sky(); sk.scale.setScalar(1000); Object.keys(u).forEach(k => { if (sk.material.uniforms[k]) sk.material.uniforms[k].value = u[k].value; }); tmp.add(sk);
    if (this.envRT) this.envRT.dispose(); this.envRT = this.pmrem.fromScene(tmp, 0, 0.1, 2000); this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.9;
    this.scene.fog = new THREE.Fog(W.fog, W.night ? 60 : 110, W.night ? 420 : 750); this.gz = 0; this.water = null;
    if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); }); }
    this.group = new THREE.Group(); this.scene.add(this.group);
    this.terrain(W, zLen); if (!W.night) this.clouds(W); if (W.stars) this.stars(); if (W.moon) this.moonSprite(); if (W.sea != null) this.sea(W);
  }
  heightAt(x, z, W) {
    const cz = z + 35, d = Math.hypot(x, cz);
    const n = fbm(x * 0.006 + 10, z * 0.006 + 10, 1e6, 5), r = fbm(x * 0.02, z * 0.02, 1e6, 3);
    let h = W.terrainY + (n - 0.5) * 18 + r * 4;
    h += Math.max(0, d - 120) * 0.45 * (0.6 + n); // uzak dağlar
    if (this.wi === 1) h += Math.max(0, Math.abs(x) - 45) * 0.9 * (0.5 + n) - Math.max(0, 25 - Math.abs(x)) * 0.3; // kanyon duvarları
    return h;
  }
  terrain(W, zLen) {
    const seg = this.q === 0 ? 110 : 170, size = 900;
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(0, 0, -35);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, this.heightAt(x, z, W)); }
    g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), slope = 1 - nr.getY(i), n = fbm(pos.getX(i) * 0.05, pos.getZ(i) * 0.05, 1e6, 3);
      let c = W.ground[0].map((v, k) => v + (W.ground[1][k] - v) * n);
      const rock = Math.min(1, Math.max(0, (slope - 0.18) * 4)); c = c.map((v, k) => v + (W.ground[2][k] - v) * rock);
      const snow = Math.min(1, Math.max(0, (y - (W.terrainY + 45)) / 12)); c = c.map((v, k) => v + (W.ground[3][k] - v) * snow);
      col.set(c, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = false; this.group.add(m);
    // bitki örtüsü / kayalar (instanced)
    const n = this.q === 0 ? 220 : this.q === 1 ? 420 : 650; const rnd = mulberry(wiSeed(this.wi));
    let parts;
    if (W.trees === 'rock') {
      const rg = new THREE.IcosahedronGeometry(1, 1); const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.75 + 0.5 * fbm(p.getX(i) * 2 + 5, p.getZ(i) * 2 + p.getY(i), 1e6, 2); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.7, p.getZ(i) * s); } rg.computeVertexNormals();
      parts = [[rg, new THREE.MeshStandardMaterial({ color: 0x9a5236, roughness: 0.95, flatShading: true })]];
    } else {
      const trunk = new THREE.CylinderGeometry(0.12, 0.2, 1.6, 6); trunk.translate(0, 0.8, 0);
      const cones = [0, 1, 2].map(i => { const c = new THREE.ConeGeometry(1.25 - i * 0.3, 1.9, 11); c.translate(0, 1.7 + i * 1.0, 0); return c; });
      const fol = mergeGeometries(cones);
      parts = [[trunk, new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.9 })], [fol, new THREE.MeshStandardMaterial({ color: W.trees === 'snowpine' ? 0x6f8a86 : 0x2e4f2a, roughness: 0.9 })]];
      if (W.trees === 'snowpine') { const caps = [0, 1, 2].map(i => { const c = new THREE.ConeGeometry(0.9 - i * 0.25, 0.9, 8); c.translate(0, 2.2 + i * 1.0, 0); return c; }); parts.push([mergeGeometries(caps), new THREE.MeshStandardMaterial({ color: 0xf2f6fb, roughness: 0.7 })]); }
    }
    const mats = []; const dummy = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      let x, z, y, tries = 0; do { const a = rnd() * Math.PI * 2, r = 55 + Math.pow(rnd(), 0.8) * 280; x = Math.cos(a) * r; z = -35 + Math.sin(a) * r; y = this.heightAt(x, z, W); tries++; } while (((W.trees === 'rock' && y > W.terrainY + 12) || (W.sea != null && y < W.sea + 1.2)) && tries < 12);
      if (W.sea != null && y < W.sea + 1.2) y = -9999;
      const s = (W.trees === 'rock' ? 1 + rnd() * 2.5 : 2 + rnd() * 2.6);
      dummy.position.set(x, y - 0.3, z); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(s, s * (0.85 + rnd() * 0.4), s); dummy.updateMatrix(); mats.push(dummy.matrix.clone());
    }
    const tint = new THREE.Color();
    for (const [geo, mat] of parts) { const im = new THREE.InstancedMesh(geo, mat, n); mats.forEach((mm, i) => { im.setMatrixAt(i, mm); tint.setHSL(0, 0, 0.8 + ((i * 7919) % 100) / 400); im.setColorAt(i, tint); }); im.castShadow = false; this.group.add(im); }
    if (W.trees === 'rock') { // kanyon sütunları (mesa)
      const mg = new THREE.CylinderGeometry(1, 1.25, 1, 9, 6); const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.85 + 0.3 * fbm(p.getX(i) * 3 + 2, p.getY(i) * 4 + p.getZ(i) * 3, 1e6, 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } mg.translate(0, 0.5, 0); mg.computeVertexNormals();
      const mm = new THREE.MeshStandardMaterial({ color: 0xb4603a, roughness: 0.95, flatShading: true }); const cnt = 26; const im = new THREE.InstancedMesh(mg, mm, cnt);
      for (let i = 0; i < cnt; i++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 200, x = Math.cos(a) * r, z = -35 + Math.sin(a) * r; dummy.position.set(x, this.heightAt(x, z, W) - 2, z); const w = 6 + rnd() * 14; dummy.scale.set(w, 25 + rnd() * 45, w * (0.7 + rnd() * 0.6)); dummy.rotation.set(0, rnd() * 6, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }
      this.group.add(im); }
  }
  clouds(W) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const x = 30 + Math.random() * 68, y = 45 + Math.random() * 40, r = 14 + Math.random() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const tint = new THREE.Color(this.wi === 1 ? 0xffd2b0 : this.wi === 2 ? 0xd8e2f5 : 0xffffff);
    for (let i = 0; i < 26; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: tint, transparent: true, opacity: 0.75, depthWrite: false, fog: true }));
      const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 220; sp.position.set(Math.cos(a) * r, 25 + Math.random() * 50, -35 + Math.sin(a) * r);
      const s = 60 + Math.random() * 90; sp.scale.set(s, s * 0.45, 1); this.group.add(sp);
    }
  }
  stars() {
    const n = 700, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().setFromSphericalCoords(1500, Math.random() * 1.2, Math.random() * Math.PI * 2); p.set([v.x, Math.abs(v.y) + 200, v.z], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false })));
  }
  moonSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.32, 'rgba(240,244,255,1)'); gr.addColorStop(0.36, 'rgba(180,200,255,0.35)'); gr.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true })); sp.position.copy(this.lightDir).multiplyScalar(1400); sp.scale.setScalar(260); this.group.add(sp);
  }
  sea(W) {
    const n = tex('water'); const nm = n.normalMap.clone(); nm.repeat.set(220, 220); nm.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshPhysicalMaterial({ color: 0x0e4a63, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, normalMap: nm, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, W.sea, -35); this.group.add(m); this.water = nm;
  }
  follow(target, dt = 0.016) {
    this.sun.position.copy(target).addScaledVector(this.lightDir || this.sunDir, 45); this.sun.target.position.copy(target);
    if (this.water) { this.water.offset.x += dt * 0.004; this.water.offset.y += dt * 0.006; }
    if (this.group && Math.abs(target.z - this.gz) > 260) { this.gz = Math.round(target.z / 260) * 260; this.group.position.z = this.gz; }
  }
}
function wiSeed(w) { return 1234 + w * 777; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
