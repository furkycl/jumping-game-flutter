// Gerçek oranlı insansı karakterler: dirsek, diz, bilek, omurga ve boyun eklemleri
import { _t, _tf } from './i18n.js';
import * as THREE from 'three';
import { tex } from './textures.js';

const PI = Math.PI;
export const DIM = { foot: 0.075, shin: 0.42, thigh: 0.43, spine: 0.2, chest: 0.27, neck: 0.075, hipW: 0.095, shX: 0.185, ua: 0.29, fa: 0.25 };
export const HIP_Y = DIM.foot + DIM.shin + DIM.thigh;

export function std(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.6, metalness: o.m ?? 0, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1 });
  if (o.fabric) { const t = tex('fabric', 256); m.normalMap = t.normalMap; m.normalScale = new THREE.Vector2(0.35, 0.35); m.normalMap.repeat.set(3, 3); }
  if (o.brushed) { const t = tex('metal', 256); m.roughnessMap = t.roughnessMap; m.normalMap = t.normalMap; m.normalScale = new THREE.Vector2(0.15, 0.15); }
  return m;
}
export const G = (name, p = [0, 0, 0]) => { const g = new THREE.Group(); g.name = name; g.position.set(...p); return g; };
export function M(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); m.castShadow = true; m.receiveShadow = true; return m;
}
export const S = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
// tepeden aşağı uzanan konik uzuv
export const limbGeo = (len, r0, r1, seg = 18) => { const g = new THREE.CylinderGeometry(r0, r1, len, seg, 4); g.translate(0, -len / 2, 0); return g; };
// profil eğrisinden döndürülmüş gövde (pts: [r, y])
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

export function skeleton(name) {
  const j = {};
  const root = G(name);
  j.hips = G('hips', [0, HIP_Y, 0]); root.add(j.hips);
  j.spine = G('spine', [0, 0.04, 0]); j.hips.add(j.spine);
  j.chest = G('chest', [0, DIM.spine, 0]); j.spine.add(j.chest);
  j.neck = G('neck', [0, DIM.chest, -0.01]); j.chest.add(j.neck);
  j.head = G('head', [0, DIM.neck, 0.01]); j.neck.add(j.head);
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    j['ua' + s] = G('upperArm' + s, [DIM.shX * sx, DIM.chest - 0.05, -0.01]); j.chest.add(j['ua' + s]);
    j['fa' + s] = G('foreArm' + s, [0, -DIM.ua, 0]); j['ua' + s].add(j['fa' + s]);
    j['hd' + s] = G('hand' + s, [0, -DIM.fa, 0]); j['fa' + s].add(j['hd' + s]);
    j['th' + s] = G('thigh' + s, [DIM.hipW * sx, -0.02, 0]); j.hips.add(j['th' + s]);
    j['sn' + s] = G('shin' + s, [0, -DIM.thigh, 0]); j['th' + s].add(j['sn' + s]);
    j['ft' + s] = G('foot' + s, [0, -DIM.shin, 0]); j['sn' + s].add(j['ft' + s]);
  }
  return { root, j };
}

// ortak beden parçaları
export function body(j, m) {
  // pelvis
  j.hips.add(M(lathe([[0.001, -0.09], [0.12, -0.08], [0.15, -0.02], [0.145, 0.05], [0.13, 0.09], [0.001, 0.1]]), m.pelvis, [0, 0, 0], [0, 0, 0], [1, 1, 0.72]));
  // karın + göğüs
  j.spine.add(M(lathe([[0.001, -0.02], [0.13, -0.01], [0.128, 0.08], [0.135, DIM.spine], [0.001, DIM.spine + 0.01]]), m.torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.7]));
  j.chest.add(M(lathe([[0.001, -0.02], [0.14, -0.01], [0.165, 0.1], [0.172, 0.18], [0.15, 0.24], [0.08, DIM.chest + 0.01], [0.001, DIM.chest + 0.02]]), m.chest, [0, 0, 0], [0, 0, 0], [1, 1, 0.66]));
  j.neck.add(M(limbGeo(0.09, 0.045, 0.052), m.neck, [0, 0.085, 0]));
  for (const s of ['L', 'R']) {
    j['ua' + s].add(M(S(0.062), m.shoulder, [0, -0.005, 0], [0, 0, 0], [1.05, 1, 1]));
    j['ua' + s].add(M(limbGeo(DIM.ua, 0.052, 0.04), m.upper));
    j['fa' + s].add(M(S(0.042), m.elbow));
    j['fa' + s].add(M(limbGeo(DIM.fa, 0.04, 0.03), m.fore));
    // el: avuç + başparmak + parmaklar
    const hd = j['hd' + s], sx = s === 'L' ? 1 : -1;
    hd.add(M(S(0.032), m.hand, [0, -0.005, 0]));
    hd.add(M(new THREE.BoxGeometry(0.075, 0.085, 0.03), m.hand, [0, -0.045, 0.0]));
    hd.add(M(limbGeo(0.07, 0.015, 0.012, 8), m.hand, [0, -0.08, 0.0], [-0.25, 0, 0], [2.4, 1, 1]));
    hd.add(M(limbGeo(0.05, 0.013, 0.011, 8), m.hand, [-0.035 * sx, -0.03, 0.015], [-0.4, 0, -0.5 * sx]));
    j['th' + s].add(M(S(0.08), m.hipJoint, [0, -0.01, 0]));
    j['th' + s].add(M(limbGeo(DIM.thigh, 0.078, 0.055), m.thigh));
    j['sn' + s].add(M(S(0.056), m.knee));
    j['sn' + s].add(M(lathe([[0.05, 0], [0.058, -0.1], [0.05, -0.25], [0.035, -DIM.shin]]), m.shin));
    // ayakkabı
    const ft = j['ft' + s];
    ft.add(M(S(0.045), m.shoe, [0, -0.01, 0]));
    ft.add(M(new THREE.CapsuleGeometry(0.045, 0.15, 6, 12), m.shoe, [0, -0.04, 0.06], [PI / 2, 0, 0], [1.05, 1, 0.75]));
    ft.add(M(new THREE.BoxGeometry(0.1, 0.022, 0.25), m.sole, [0, -0.066, 0.06]));
  }
}
export function face(head, skin, o = {}) {
  head.add(M(S(0.105, 32, 24), skin, [0, 0.11, 0.005], [0, 0, 0], [0.92, 1.12, 1.0]));
  head.add(M(S(0.06), skin, [0, 0.045, 0.035], [0, 0, 0], [1.0, 0.85, 1.0])); // çene
  head.add(M(new THREE.ConeGeometry(0.018, 0.045, 10), skin, [0, 0.1, 0.105], [PI / 2 - 0.25, 0, 0])); // burun
  const eyeW = std(0xf2efe8, { r: 0.3 }), iris = std(o.iris ?? 0x4a3420, { r: 0.2 });
  const ey = o.eye ?? 1;
  for (const sx of [1, -1]) {
    head.add(M(S(0.016 * ey), eyeW, [0.036 * sx, 0.13, 0.088]));
    head.add(M(S(0.0085 * ey), iris, [0.036 * sx, 0.13, 0.101 + 0.002 * (ey - 1) * 4]));
    if (o.lash) for (let k = 0; k < 3; k++) head.add(M(new THREE.BoxGeometry(0.004, 0.012, 0.003), std(0x15100c, { r: 0.9 }), [(0.036 + 0.012 * (k - 1)) * sx + 0.006 * sx, 0.146, 0.1], [0.3, 0, (0.4 + k * 0.25) * sx]));
    if (o.blush) head.add(M(S(0.018), std(o.blush, { r: 0.9 }), [0.058 * sx, 0.092, 0.075], [0, 0, 0], [1, 0.6, 0.35]));
    head.add(M(new THREE.BoxGeometry(0.035, 0.007, 0.012), std(o.brow ?? 0x2a1d14, { r: 0.9 }), [0.037 * sx, 0.155, 0.098], [0, 0, -0.12 * sx]));
    head.add(M(S(0.018), skin, [0.098 * sx, 0.11, 0.0], [0, 0, 0], [0.5, 1, 0.8])); // kulak
  }
  head.add(M(new THREE.TorusGeometry(0.022, 0.0045, 6, 14, PI * 0.8), std(o.lips ?? 0x8a4a42, { r: 0.45 }), [0, 0.066, 0.094], [0.2, 0, PI + PI * 0.1]));
}

// ───────── 1. Şövalye ─────────
function knight() {
  const { root, j } = skeleton('Sovalye');
  const steel = std(0xb9c0c8, { m: 0.95, r: 0.28, brushed: true }), dark = std(0x3a3e45, { m: 0.8, r: 0.45 }),
    mail = std(0x6c7178, { m: 0.85, r: 0.5, fabric: true }), cloth = std(0x1d3f8f, { r: 0.85, fabric: true }), leather = std(0x4a2e1c, { r: 0.75 }),
    gold = std(0xd4a63a, { m: 0.95, r: 0.3 });
  body(j, { pelvis: mail, torso: mail, chest: steel, neck: mail, shoulder: steel, upper: mail, elbow: steel, fore: steel, hand: dark, hipJoint: mail, thigh: mail, knee: steel, shin: steel, shoe: steel, sole: dark });
  // pelerin önlüğü (tabard) ve kemer
  j.spine.add(M(new THREE.BoxGeometry(0.2, 0.42, 0.012), cloth, [0, -0.04, 0.105], [0.05, 0, 0]));
  j.spine.add(M(new THREE.BoxGeometry(0.22, 0.42, 0.012), cloth, [0, -0.04, -0.1], [-0.05, 0, 0]));
  j.spine.add(M(new THREE.TorusGeometry(0.135, 0.016, 8, 32), leather, [0, 0.0, 0], [PI / 2, 0, 0], [1, 0.72, 1]));
  j.spine.add(M(new THREE.BoxGeometry(0.05, 0.04, 0.02), gold, [0, 0.0, 0.1]));
  j.chest.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 20), gold, [0, 0.14, 0.115], [PI / 2 - 0.3, 0, 0]));
  for (const s of ['L', 'R']) { const sx = s === 'L' ? 1 : -1;
    j['ua' + s].add(M(new THREE.SphereGeometry(0.095, 20, 12, 0, PI * 2, 0, PI / 2), steel, [0.01 * sx, 0.01, 0], [0, 0, -0.35 * sx], [1, 0.75, 1.05]));
    j['fa' + s].add(M(limbGeo(0.12, 0.05, 0.045), steel, [0, -0.13, 0]));
    j['th' + s].add(M(limbGeo(0.2, 0.085, 0.07), steel, [0, -0.2, 0.01], [0, 0, 0], [1, 1, 0.9]));
  }
  // miğfer (great helm)
  const h = j.head;
  h.add(M(new THREE.CylinderGeometry(0.115, 0.12, 0.2, 28), steel, [0, 0.105, 0.005]));
  h.add(M(new THREE.SphereGeometry(0.115, 28, 12, 0, PI * 2, 0, PI / 2), steel, [0, 0.205, 0.005]));
  h.add(M(new THREE.BoxGeometry(0.17, 0.016, 0.03), std(0x050506, { r: 0.9 }), [0, 0.14, 0.11]));
  h.add(M(new THREE.BoxGeometry(0.016, 0.1, 0.02), gold, [0, 0.13, 0.122]));
  for (let i = 0; i < 6; i++) h.add(M(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 6), std(0x050506), [-0.04 + i * 0.016, 0.075, 0.113], [PI / 2, 0, 0]));
  const plume = std(0xb3202a, { r: 0.9, fabric: true });
  for (let i = 0; i < 5; i++) h.add(M(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), plume, [0, 0.33 - i * 0.015, -0.03 - i * 0.045], [-0.4 - i * 0.28, 0, 0]));
  // sırtta kalkan, belde kılıç
  const sh = G('shield', [0, 0.12, -0.14]); j.chest.add(sh);
  sh.add(M(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 32), cloth, [0, 0, 0], [PI / 2, 0, 0], [1, 1, 1.25]));
  sh.add(M(new THREE.TorusGeometry(0.2, 0.012, 8, 40), steel, [0, 0, 0], [0, 0, 0], [1, 1.25, 1]));
  sh.add(M(new THREE.BoxGeometry(0.03, 0.42, 0.01), gold, [0, 0, -0.015])); sh.add(M(new THREE.BoxGeometry(0.34, 0.03, 0.01), gold, [0, 0.05, -0.015]));
  const sw = G('sword', [-0.15, -0.02, 0.02]); sw.rotation.set(0.25, 0, -0.18); j.hips.add(sw);
  sw.add(M(limbGeo(0.6, 0.03, 0.022), leather, [0, 0, 0])); sw.add(M(new THREE.BoxGeometry(0.16, 0.02, 0.03), gold, [0, 0.02, 0]));
  sw.add(M(limbGeo(0.11, 0.014, 0.014, 8), leather, [0, 0.13, 0])); sw.add(M(S(0.022), gold, [0, 0.14, 0]));
  return { root, j, ad: _t("Şövalye"), not: _t("Ağır zırhlı, sağlam adımlı.") };
}

// ───────── 2. Android ─────────
function android() {
  const { root, j } = skeleton('Android');
  const white = std(0xe9edf1, { r: 0.22, m: 0.15 }), joint = std(0x2a2f36, { r: 0.4, m: 0.6 }), glow = std(0x6ff3ff, { e: 0x2ad8ff, ei: 2.2, r: 0.2 }),
    accent = std(0xff6a2a, { r: 0.35, m: 0.2 }), glass = std(0x0b0f14, { r: 0.05, m: 0.9 });
  body(j, { pelvis: joint, torso: joint, chest: white, neck: joint, shoulder: white, upper: white, elbow: joint, fore: white, hand: joint, hipJoint: joint, thigh: white, knee: joint, shin: white, shoe: white, sole: joint });
  j.spine.add(M(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 24), white, [0, 0.12, 0], [0, 0, 0], [1, 1, 0.75]));
  j.chest.add(M(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24), glow, [0, 0.13, 0.115], [PI / 2 - 0.25, 0, 0]));
  for (const sx of [1, -1]) j.chest.add(M(new THREE.BoxGeometry(0.06, 0.012, 0.01), accent, [0.08 * sx, 0.2, 0.1], [0, 0, 0.3 * sx]));
  for (const s of ['L', 'R']) { j['fa' + s].add(M(new THREE.BoxGeometry(0.03, 0.08, 0.01), glow, [0, -0.12, 0.038])); j['sn' + s].add(M(new THREE.BoxGeometry(0.02, 0.14, 0.01), accent, [0, -0.17, 0.055])); }
  const h = j.head;
  h.add(M(S(0.11, 32, 24), white, [0, 0.12, 0], [0, 0, 0], [0.9, 1.1, 1.0]));
  h.add(M(new THREE.SphereGeometry(0.1, 32, 16, PI * 0.08, PI * 0.84, PI * 0.28, PI * 0.38), glass, [0, 0.12, 0.012], [0, 0, 0], [0.95, 1.1, 1.05]));
  h.add(M(new THREE.BoxGeometry(0.11, 0.012, 0.01), glow, [0, 0.135, 0.103]));
  for (const sx of [1, -1]) h.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), joint, [0.1 * sx, 0.12, 0], [0, 0, PI / 2]));
  h.add(M(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), joint, [0.06, 0.25, -0.02], [0, 0, -0.2]));
  h.add(M(S(0.01), accent, [0.068, 0.29, -0.02]));
  return { root, j, ad: 'Android', not: _t("Hafif ve çevik; LED gözlü.") };
}

// ───────── 3. Parkurcu ─────────
function runner() {
  const { root, j } = skeleton('Parkurcu');
  const skin = std(0xc98f6b, { r: 0.55 }), hoodie = std(0xd9542b, { r: 0.92, fabric: true }), pants = std(0x2b3038, { r: 0.9, fabric: true }),
    shoe = std(0xf2f2f2, { r: 0.6 }), sole = std(0x1a1a1a, { r: 0.9 }), hair = std(0x1e1611, { r: 0.8 });
  body(j, { pelvis: pants, torso: hoodie, chest: hoodie, neck: skin, shoulder: hoodie, upper: hoodie, elbow: hoodie, fore: hoodie, hand: skin, hipJoint: pants, thigh: pants, knee: pants, shin: pants, shoe, sole });
  j.spine.add(M(new THREE.BoxGeometry(0.17, 0.08, 0.04), hoodie, [0, 0.06, 0.09])); // kanguru cebi
  j.spine.add(M(new THREE.TorusGeometry(0.128, 0.02, 8, 30), hoodie, [0, -0.01, 0], [PI / 2, 0, 0], [1, 0.72, 1]));
  for (const s of ['L', 'R']) { j['fa' + s].add(M(new THREE.TorusGeometry(0.032, 0.01, 6, 16), hoodie, [0, -0.22, 0], [PI / 2, 0, 0])); j['sn' + s].add(M(new THREE.TorusGeometry(0.038, 0.012, 6, 16), pants, [0, -0.39, 0], [PI / 2, 0, 0])); }
  for (const sx of [1, -1]) j.chest.add(M(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), std(0xeeeeee), [0.035 * sx, 0.2, 0.11], [0.1, 0, 0])); // kapüşon ipi
  face(j.head, skin, { iris: 0x3a2a1a });
  j.head.add(M(new THREE.SphereGeometry(0.108, 28, 16, 0, PI * 2, 0, PI * 0.42), hair, [0, 0.122, -0.002], [-0.25, 0, 0], [0.94, 1.12, 1.03]));
  j.head.add(M(new THREE.SphereGeometry(0.135, 28, 16, PI * 0.8, PI * 1.4, 0, PI * 0.62), hoodie, [0, 0.11, -0.02], [-0.15, 0, 0], [0.95, 1.1, 1.05])); // kapüşon (arkadan)
  // sırt çantası
  const bp = G('pack', [0, 0.12, -0.13]); j.chest.add(bp);
  bp.add(M(new THREE.CapsuleGeometry(0.075, 0.12, 6, 12), std(0x2c4a3a, { r: 0.85, fabric: true }), [0, 0, 0], [0, 0, 0], [1.2, 1, 0.6]));
  return { root, j, ad: _t('Parkurcu'), not: _t("Sokak koşucusu; atletik ve hızlı.") };
}

// ───────── 4. Büyücü ─────────
function wizard() {
  const { root, j } = skeleton('Buyucu');
  const skin = std(0xe2b799, { r: 0.6 }), robe = std(0x3b2a6e, { r: 0.9, fabric: true }), trim = std(0xc9a34a, { m: 0.8, r: 0.35 }),
    beard = std(0xd9d6cf, { r: 0.95, fabric: true }), boot = std(0x3a2618, { r: 0.7 }), wood = std(0x5e3d22, { r: 0.8 });
  body(j, { pelvis: robe, torso: robe, chest: robe, neck: skin, shoulder: robe, upper: robe, elbow: robe, fore: robe, hand: skin, hipJoint: robe, thigh: robe, knee: robe, shin: robe, shoe: boot, sole: boot });
  j.hips.add(M(new THREE.CylinderGeometry(0.15, 0.2, 0.26, 28, 1, true), robe, [0, -0.13, 0], [0, 0, 0], [1, 1, 0.8])); // etek
  j.hips.add(M(new THREE.TorusGeometry(0.2, 0.012, 6, 32), trim, [0, -0.26, 0], [PI / 2, 0, 0], [1, 0.8, 1]));
  for (const s of ['L', 'R']) {
    j['th' + s].add(M(new THREE.CylinderGeometry(0.09, 0.11, 0.42, 18, 1, true), robe, [0, -0.25, 0]));
    j['sn' + s].add(M(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 18, 1, true), robe, [0, -0.08, 0]));
    j['fa' + s].add(M(new THREE.CylinderGeometry(0.05, 0.085, 0.2, 18, 1, true), robe, [0, -0.15, 0]));
    j['fa' + s].add(M(new THREE.TorusGeometry(0.085, 0.008, 6, 24), trim, [0, -0.25, 0], [PI / 2, 0, 0]));
  }
  j.spine.add(M(new THREE.TorusGeometry(0.135, 0.016, 8, 32), trim, [0, 0.02, 0], [PI / 2, 0, 0], [1, 0.72, 1]));
  face(j.head, skin, { iris: 0x4a6a8a, brow: 0xcfcac2 });
  const h = j.head;
  h.add(M(new THREE.ConeGeometry(0.085, 0.24, 18), beard, [0, -0.02, 0.07], [PI + 0.35, 0, 0], [1, 1, 0.6]));
  for (const sx of [1, -1]) h.add(M(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), beard, [0.03 * sx, 0.075, 0.1], [0, 0, (PI / 2 - 0.4) * sx]));
  h.add(M(new THREE.SphereGeometry(0.13, 28, 16, PI * 0.8, PI * 1.4, 0, PI * 0.6), robe, [0, 0.12, -0.015], [-0.1, 0, 0], [0.95, 1.12, 1.05])); // kukuleta
  // sırtta asa
  const st = G('staff', [0.05, 0.1, -0.14]); st.rotation.set(0, 0, 0.45); j.chest.add(st);
  st.add(M(limbGeo(1.3, 0.016, 0.02, 10), wood, [0, 0.55, 0]));
  st.add(M(S(0.035), std(0x8ff6ff, { e: 0x26d9ff, ei: 2.5, r: 0.1 }), [0, 0.6, 0]));
  st.add(M(new THREE.TorusGeometry(0.045, 0.008, 6, 20), trim, [0, 0.6, 0]));
  return { root, j, ad: _t("Büyücü"), not: _t("Bilge ve sakin; cübbesi rüzgârda dalgalanır.") };
}

export function buildCharacter(i) { const c = [knight, android, runner, wizard][i](); c.name = c.root.name; return c; }
export function buildCharacters() {
  return [knight(), android(), runner(), wizard()].map(c => { c.name = c.root.name; return c; });
}
