// Premium karakterler. Ortak iskelet ve beden parçaları chars.js'ten gelir.
// Her karakter isteğe bağlı bir tick(t) döndürür: kanat çırpma, ışık nabzı gibi sürekli hareketler için.
import * as THREE from 'three';
import { _t } from './i18n.js';
import { std, G, M, S, limbGeo, lathe, skeleton, body, face } from './chars.js';

const PI = Math.PI;
const glowMat = (c, ei = 2.2) => std(c, { e: c, ei, r: 0.25 });
const feminine = j => { j.chest.scale.set(0.9, 1, 0.94); j.hips.scale.set(1.04, 1, 1); };

// Uzun saç tutamı: başın arkasından aşağı sarkan, uca doğru incelen kapsüller
function strand(parent, mat, p, n, r0, len, curl = 0.18, sx = 0) {
  const g = G('hair', p); parent.add(g); let y = 0, z = 0, a = 0.15;
  for (let i = 0; i < n; i++) {
    const r = r0 * (1 - i / (n + 2)); g.add(M(new THREE.CapsuleGeometry(r, len, 4, 10), mat, [sx * i * 0.004, y, z], [a, 0, 0]));
    y -= len * Math.cos(a) * 0.9; z -= len * Math.sin(a) * 0.9; a += curl;
  }
  return g;
}

// ───────── 5. Yıldız: pop yıldızı ─────────
function star() {
  const { root, j } = skeleton('Yildiz'); feminine(j);
  const skin = std(0xf0c3a4, { r: 0.55 }), jacket = std(0xe94ba8, { m: 0.55, r: 0.28, e: 0x40102c, ei: 0.6, fabric: true }),
    top = std(0xffffff, { r: 0.8, fabric: true }), skirt = std(0x7b3cf0, { m: 0.3, r: 0.35, fabric: true }), legs = std(0x1c1630, { r: 0.7, fabric: true }),
    shoe = std(0xffffff, { r: 0.4 }), sole = glowMat(0xff5ed2, 1.8), hair = std(0x4b1f6b, { r: 0.55 }), tip = std(0xff7ad9, { r: 0.5 }), gold = std(0xffd45a, { m: 0.9, r: 0.25, e: 0x6a4b00, ei: 0.8 });
  body(j, { pelvis: skirt, torso: top, chest: jacket, neck: skin, shoulder: jacket, upper: jacket, elbow: jacket, fore: skin, hand: skin, hipJoint: legs, thigh: legs, knee: legs, shin: legs, shoe, sole });
  j.hips.add(M(new THREE.CylinderGeometry(0.15, 0.22, 0.2, 28, 1, true), skirt, [0, -0.07, 0], [0, 0, 0], [1, 1, 0.82]));
  j.spine.add(M(new THREE.TorusGeometry(0.13, 0.014, 8, 30), gold, [0, -0.02, 0], [PI / 2, 0, 0], [1, 0.72, 1]));
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; j.chest.add(M(new THREE.OctahedronGeometry(0.011), gold, [Math.sin(a) * 0.15, 0.06 + (i % 3) * 0.06, Math.cos(a) * 0.1])); } // payetler
  for (const s of ['L', 'R']) j['fa' + s].add(M(new THREE.TorusGeometry(0.034, 0.008, 6, 16), gold, [0, -0.2, 0], [PI / 2, 0, 0]));
  face(j.head, skin, { iris: 0x6b3fa0, lash: true, eye: 1.15, lips: 0xd8457a, blush: 0xff9aa8, brow: 0x3a1d4a });
  const h = j.head;
  h.add(M(new THREE.SphereGeometry(0.11, 28, 16, 0, PI * 2, 0, PI * 0.5), hair, [0, 0.125, -0.004], [-0.2, 0, 0], [0.95, 1.12, 1.04]));
  for (const sx of [1, -1]) h.add(M(new THREE.CapsuleGeometry(0.03, 0.1, 4, 10), hair, [0.085 * sx, 0.09, 0.02], [0.1, 0, 0.12 * sx])); // yan perçemler
  h.add(M(S(0.045), hair, [0, 0.23, -0.07])); // yüksek at kuyruğu tokası
  h.add(M(new THREE.TorusGeometry(0.03, 0.009, 6, 16), gold, [0, 0.23, -0.07], [0.6, 0, 0]));
  const pony = strand(h, hair, [0, 0.21, -0.11], 6, 0.04, 0.07, 0.2);
  pony.add(M(new THREE.CapsuleGeometry(0.02, 0.06, 4, 8), tip, [0, -0.37, -0.17], [1.2, 0, 0]));
  for (const sx of [1, -1]) h.add(M(new THREE.OctahedronGeometry(0.016), gold, [0.1 * sx, 0.06, 0.0])); // yıldız küpeler
  h.add(M(new THREE.TorusGeometry(0.105, 0.006, 6, 30, PI), std(0x222222, { m: 0.6, r: 0.3 }), [0, 0.13, 0], [0, PI / 2, 0])); // kulaklık bandı
  h.add(M(limbGeo(0.08, 0.004, 0.004, 6), std(0x222222), [0.1, 0.1, 0.02], [-1.2, 0, 0])); h.add(M(S(0.012), std(0x222222), [0.1, 0.075, 0.09]));
  return { root, j, ad: _t('Yıldız'), not: _t('Sahnenin yıldızı; her adımı parıldar.'), tick: t => { sole.emissiveIntensity = 1.4 + Math.sin(t * 6) * 0.6; } };
}

// ───────── 6. Peri ─────────
function fairy() {
  const { root, j } = skeleton('Peri'); feminine(j);
  const skin = std(0xf6d6c4, { r: 0.5 }), dress = std(0x3fd1b5, { r: 0.6, fabric: true }), petal = std(0x9af0dc, { r: 0.5, fabric: true }),
    hair = std(0xf2d27a, { r: 0.5 }), shoe = std(0xc8f5ea, { r: 0.5 }), sole = std(0x7ac6b6, { r: 0.6 });
  body(j, { pelvis: dress, torso: dress, chest: dress, neck: skin, shoulder: skin, upper: skin, elbow: skin, fore: skin, hand: skin, hipJoint: skin, thigh: skin, knee: skin, shin: skin, shoe, sole });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; j.hips.add(M(new THREE.ConeGeometry(0.07, 0.26, 10, 1, true), i % 2 ? petal : dress, [Math.sin(a) * 0.1, -0.1, Math.cos(a) * 0.08], [PI + Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35])); }
  face(j.head, skin, { iris: 0x2aa58c, lash: true, eye: 1.18, lips: 0xe0708a, blush: 0xffb3c1, brow: 0xb89650 });
  const h = j.head;
  h.add(M(new THREE.SphereGeometry(0.112, 28, 16, 0, PI * 2, 0, PI * 0.55), hair, [0, 0.125, -0.006], [-0.15, 0, 0], [0.96, 1.12, 1.05]));
  for (const [x, c] of [[-0.06, 0.2], [0, 0.22], [0.06, 0.2]]) strand(h, hair, [x, 0.12, -0.08], 7, 0.032, 0.065, 0.06 + c * 0.1, x > 0 ? 1 : -1);
  const flowers = [0xff7aa8, 0xffe066, 0xb58cff, 0xffffff, 0xff9f5a];
  for (let i = 0; i < 9; i++) { const a = -PI * 0.55 + i / 8 * PI * 1.1; h.add(M(S(0.017, 10, 8), std(flowers[i % 5], { r: 0.5, e: flowers[i % 5], ei: 0.25 }), [Math.sin(a) * 0.1, 0.2 + Math.cos(a) * 0.02, Math.cos(a) * 0.08 - 0.01])); }
  // kanatlar: yarı saydam, gökkuşağı yansımalı, çırpar
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xd6fff6, transparent: true, opacity: 0.45, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, side: THREE.DoubleSide, emissive: 0x58ffd6, emissiveIntensity: 0.35, depthWrite: false });
  const wings = [];
  for (const sx of [1, -1]) {
    const w = G('wing', [0.03 * sx, 0.16, -0.11]); j.chest.add(w); wings.push([w, sx]);
    const up = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), wingMat); up.scale.set(0.9, 1.5, 1); up.position.set(0.16 * sx, 0.16, 0); up.rotation.z = -0.6 * sx; w.add(up);
    const lo = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), wingMat); lo.scale.set(0.9, 1.4, 1); lo.position.set(0.12 * sx, -0.08, 0); lo.rotation.z = 0.7 * sx; w.add(lo);
  }
  return { root, j, ad: _t('Peri'), not: _t('Işıl ışıl kanatlarıyla süzülür.'), tick: t => { for (const [w, sx] of wings) w.rotation.y = sx * (0.5 + Math.sin(t * 14) * 0.35); wingMat.emissiveIntensity = 0.3 + Math.sin(t * 3) * 0.15; } };
}

// ───────── 7. Kaykaycı ─────────
function skater() {
  const { root, j } = skeleton('Kaykayci'); feminine(j);
  const skin = std(0x8a5a3c, { r: 0.55 }), denim = std(0x3f67b5, { r: 0.85, fabric: true }), tee = std(0xffd23f, { r: 0.85, fabric: true }),
    shorts = std(0x26303d, { r: 0.85, fabric: true }), sock = std(0xffffff, { r: 0.9, fabric: true }), stripe = std(0xff4d6d, { r: 0.8 }),
    shoe = std(0xff4d6d, { r: 0.6 }), sole = std(0xf2f2f2, { r: 0.7 }), hair = std(0x1b1210, { r: 0.75 }), pad = std(0x1f1f24, { r: 0.6 });
  body(j, { pelvis: shorts, torso: tee, chest: denim, neck: skin, shoulder: denim, upper: denim, elbow: denim, fore: skin, hand: skin, hipJoint: shorts, thigh: skin, knee: pad, shin: sock, shoe, sole });
  for (const s of ['L', 'R']) {
    j['th' + s].add(M(new THREE.CylinderGeometry(0.085, 0.095, 0.16, 16), shorts, [0, -0.07, 0]));
    j['sn' + s].add(M(new THREE.TorusGeometry(0.052, 0.012, 6, 16), stripe, [0, -0.2, 0], [PI / 2, 0, 0]));
    j['sn' + s].add(M(new THREE.TorusGeometry(0.05, 0.012, 6, 16), stripe, [0, -0.25, 0], [PI / 2, 0, 0]));
    j['sn' + s].add(M(S(0.065), pad, [0, -0.01, 0.025], [0, 0, 0], [1, 1, 0.8]));
    j['ua' + s].add(M(new THREE.CylinderGeometry(0.07, 0.075, 0.2, 16), denim, [0, -0.1, 0]));
  }
  j.chest.add(M(new THREE.BoxGeometry(0.12, 0.2, 0.01), tee, [0, 0.1, 0.11], [-0.1, 0, 0]));
  face(j.head, skin, { iris: 0x2a1a10, lash: true, eye: 1.12, lips: 0x9a4a4a, brow: 0x140c08 });
  const h = j.head;
  h.add(M(new THREE.SphereGeometry(0.11, 28, 16, 0, PI * 2, 0, PI * 0.5), hair, [0, 0.125, -0.004], [-0.15, 0, 0], [0.96, 1.12, 1.05]));
  for (const sx of [1, -1]) { h.add(M(S(0.05), hair, [0.07 * sx, 0.24, -0.02])); h.add(M(new THREE.TorusGeometry(0.04, 0.008, 6, 16), stripe, [0.07 * sx, 0.215, -0.02], [PI / 2, 0, 0])); } // iki topuz
  h.add(M(new THREE.TorusGeometry(0.106, 0.012, 6, 30), stripe, [0, 0.17, 0.0], [PI / 2 + 0.25, 0, 0], [1, 1.05, 1])); // saç bandı
  // sırtta kaykay
  const sb = G('board', [0, 0.1, -0.14]); sb.rotation.set(0.15, 0, 0.35); j.chest.add(sb);
  sb.add(M(new THREE.CapsuleGeometry(0.1, 0.5, 6, 14), std(0x7a3cff, { r: 0.5 }), [0, 0, 0], [0, 0, 0], [1, 1, 0.12]));
  for (const y of [-0.24, 0.24]) for (const x of [-0.07, 0.07]) sb.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), std(0x39ffb0, { r: 0.4 }), [x, y, -0.03], [0, 0, PI / 2]));
  return { root, j, ad: _t('Kaykaycı'), not: _t('Sokakların en cesuru; korku nedir bilmez.') };
}

// ───────── 8. Astronot ─────────
function astronaut() {
  const { root, j } = skeleton('Astronot');
  const suit = std(0xf1f3f5, { r: 0.75, fabric: true }), joint = std(0xc9ced4, { r: 0.6 }), orange = std(0xff7a1a, { r: 0.6 }),
    visor = std(0xe3b04b, { m: 1, r: 0.08 }), boot = std(0x9aa3ad, { r: 0.6 }), sole = std(0x2b2f35, { r: 0.8 }), thr = glowMat(0x58b8ff, 2.5);
  body(j, { pelvis: suit, torso: suit, chest: suit, neck: joint, shoulder: suit, upper: suit, elbow: joint, fore: suit, hand: std(0xe6e9ec, { r: 0.7 }), hipJoint: suit, thigh: suit, knee: joint, shin: suit, shoe: boot, sole });
  for (const s of ['L', 'R']) { j['ua' + s].add(M(new THREE.TorusGeometry(0.05, 0.01, 6, 16), orange, [0, -0.1, 0], [PI / 2, 0, 0])); j['sn' + s].add(M(new THREE.TorusGeometry(0.06, 0.012, 6, 16), orange, [0, -0.08, 0], [PI / 2, 0, 0])); }
  j.chest.add(M(new THREE.BoxGeometry(0.16, 0.1, 0.04), joint, [0, 0.1, 0.11]));
  for (let i = 0; i < 3; i++) j.chest.add(M(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 10), glowMat([0xff4040, 0x40ff80, 0x40a0ff][i], 2), [-0.04 + i * 0.04, 0.11, 0.132], [PI / 2, 0, 0]));
  j.chest.add(M(new THREE.CylinderGeometry(0.025, 0.025, 0.005, 16), std(0x2a5bd7), [0.12, 0.17, 0.1], [PI / 2 - 0.3, 0, 0.4])); // arma
  const h = j.head;
  h.add(M(S(0.15, 32, 24), suit, [0, 0.12, 0]));
  h.add(M(new THREE.SphereGeometry(0.152, 32, 16, PI * 0.15, PI * 0.7, PI * 0.25, PI * 0.42), visor, [0, 0.12, 0.002], [0, PI, 0]));
  h.add(M(new THREE.TorusGeometry(0.11, 0.022, 8, 30), joint, [0, -0.01, 0], [PI / 2, 0, 0]));
  const pack = G('pack', [0, 0.1, -0.15]); j.chest.add(pack);
  pack.add(M(new THREE.BoxGeometry(0.28, 0.34, 0.12), suit));
  pack.add(M(new THREE.BoxGeometry(0.22, 0.05, 0.02), orange, [0, 0.1, -0.065]));
  const flames = [];
  for (const sx of [1, -1]) { pack.add(M(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 14), joint, [0.08 * sx, -0.2, -0.02]));
    const f = M(new THREE.ConeGeometry(0.03, 0.12, 12), thr, [0.08 * sx, -0.28, -0.02], [PI, 0, 0]); f.castShadow = false; pack.add(f); flames.push(f); }
  return { root, j, ad: _t('Astronot'), not: _t('Yerçekimiyle arası hiç iyi olmadı.'), tick: t => { for (const f of flames) f.scale.y = 0.8 + Math.random() * 0.5; thr.emissiveIntensity = 2 + Math.sin(t * 20) * 0.5; } };
}

// ───────── 9. Samuray ─────────
function samurai() {
  const { root, j } = skeleton('Samuray');
  const red = std(0xa3121c, { r: 0.25, m: 0.2 }), black = std(0x15161a, { r: 0.35, m: 0.3 }), cloth = std(0x24262c, { r: 0.9, fabric: true }),
    gold = std(0xd6a84a, { m: 0.95, r: 0.3 }), skin = std(0xe0b08a, { r: 0.6 }), lace = std(0x2e5bd8, { r: 0.7 });
  body(j, { pelvis: cloth, torso: red, chest: red, neck: skin, shoulder: red, upper: cloth, elbow: black, fore: black, hand: skin, hipJoint: cloth, thigh: cloth, knee: cloth, shin: black, shoe: black, sole: black });
  j.hips.add(M(new THREE.CylinderGeometry(0.16, 0.24, 0.38, 24, 1, true), cloth, [0, -0.17, 0], [0, 0, 0], [1, 1, 0.8])); // hakama
  for (let i = 0; i < 4; i++) j.chest.add(M(new THREE.TorusGeometry(0.16 - i * 0.004, 0.007, 4, 30), lace, [0, 0.02 + i * 0.05, 0], [PI / 2, 0, 0], [1, 0.68, 1]));
  for (const s of ['L', 'R']) { const sx = s === 'L' ? 1 : -1;
    for (let i = 0; i < 3; i++) j['ua' + s].add(M(new THREE.BoxGeometry(0.16, 0.04, 0.14), red, [0.03 * sx, -0.02 - i * 0.045, 0], [0, 0, -0.35 * sx]));
    for (let i = 0; i < 3; i++) j.hips.add(M(new THREE.BoxGeometry(0.12, 0.04, 0.02), red, [0.09 * sx, -0.04 - i * 0.05, 0.12], [0.15, 0, 0]));
  }
  face(j.head, skin, { iris: 0x1a120c, brow: 0x0e0a08 });
  const h = j.head;
  h.add(M(new THREE.SphereGeometry(0.13, 28, 14, 0, PI * 2, 0, PI * 0.5), black, [0, 0.13, 0])); // kabuto
  for (let i = 0; i < 3; i++) h.add(M(new THREE.CylinderGeometry(0.17 + i * 0.025, 0.19 + i * 0.025, 0.03, 28, 1, true), black, [0, 0.11 - i * 0.03, -0.03], [-0.25, 0, 0]));
  h.add(M(new THREE.TorusGeometry(0.08, 0.012, 6, 24, PI), gold, [0, 0.3, 0.07], [0.2, 0, 0])); // altın hilal
  h.add(M(new THREE.BoxGeometry(0.11, 0.05, 0.03), red, [0, 0.05, 0.1])); // mempo
  const kat = G('katana', [-0.16, 0.0, 0.03]); kat.rotation.set(0.3, 0, -0.25); j.hips.add(kat);
  kat.add(M(limbGeo(0.7, 0.017, 0.015, 10), black, [0, 0.1, 0])); kat.add(M(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 16), gold, [0, 0.11, 0]));
  kat.add(M(limbGeo(0.18, 0.014, 0.014, 8), std(0xf0ece0, { r: 0.8 }), [0, 0.29, 0]));
  return { root, j, ad: _t('Samuray'), not: _t('Sessiz, disiplinli ve keskin.') };
}

// ───────── 10. Siber Ninja ─────────
function cyberNinja() {
  const { root, j } = skeleton('SiberNinja');
  const suit = std(0x101317, { r: 0.45, m: 0.4 }), plate = std(0x2a2f37, { r: 0.3, m: 0.7 }), neon = glowMat(0x39ff9e, 2.4), scarfM = std(0xd81b4f, { r: 0.8, fabric: true });
  body(j, { pelvis: suit, torso: suit, chest: plate, neck: suit, shoulder: plate, upper: suit, elbow: plate, fore: suit, hand: suit, hipJoint: suit, thigh: suit, knee: plate, shin: suit, shoe: plate, sole: suit });
  for (const s of ['L', 'R']) {
    j['ua' + s].add(M(new THREE.BoxGeometry(0.012, 0.2, 0.012), neon, [0, -0.15, 0.05]));
    j['fa' + s].add(M(new THREE.BoxGeometry(0.012, 0.16, 0.012), neon, [0, -0.12, 0.04]));
    j['th' + s].add(M(new THREE.BoxGeometry(0.012, 0.3, 0.012), neon, [0, -0.2, 0.075]));
    j['sn' + s].add(M(new THREE.BoxGeometry(0.012, 0.26, 0.012), neon, [0, -0.2, 0.057]));
  }
  j.chest.add(M(new THREE.BoxGeometry(0.012, 0.18, 0.012), neon, [0, 0.12, 0.12], [-0.2, 0, 0]));
  const h = j.head;
  h.add(M(S(0.112, 32, 24), suit, [0, 0.12, 0], [0, 0, 0], [0.94, 1.12, 1.02]));
  h.add(M(new THREE.BoxGeometry(0.15, 0.022, 0.03), neon, [0, 0.135, 0.095])); // vizör yarığı
  h.add(M(new THREE.TorusGeometry(0.108, 0.012, 6, 30), scarfM, [0, 0.19, 0], [PI / 2, 0, 0]));
  const tails = [];
  for (const sx of [1, -1]) { const t = G('band', [0.03 * sx, 0.19, -0.1]); h.add(t); tails.push(t);
    t.add(M(new THREE.BoxGeometry(0.03, 0.006, 0.22), scarfM, [0, 0, -0.11])); }
  j.neck.add(M(new THREE.TorusGeometry(0.07, 0.03, 8, 20), scarfM, [0, 0.04, 0], [PI / 2, 0, 0]));
  for (const sx of [1, -1]) { const b = G('blade', [0, 0.12, -0.13]); b.rotation.set(0, 0, 0.6 * sx); j.chest.add(b);
    b.add(M(new THREE.BoxGeometry(0.02, 0.55, 0.005), std(0xcfd8e0, { m: 1, r: 0.15 }), [0, 0.1, 0])); b.add(M(new THREE.BoxGeometry(0.06, 0.02, 0.02), neon, [0, -0.18, 0])); }
  return { root, j, ad: _t('Siber Ninja'), not: _t('Neon ışıkların arasında bir gölge.'), tick: t => { neon.emissiveIntensity = 2 + Math.sin(t * 4) * 0.8; tails.forEach((b, i) => { b.rotation.x = 0.3 + Math.sin(t * 9 + i) * 0.2; }); } };
}

export const PREMIUM_BUILDERS = [star, fairy, skater, astronaut, samurai, cyberNinja];
export const PREMIUM_STYLE = [{ heavy: -0.15, arm: 1.1 }, { heavy: -0.25, arm: 1.05 }, { heavy: -0.05, arm: 1.2 }, { heavy: 0.35, arm: 0.85 }, { heavy: 0.3, arm: 0.9 }, { heavy: -0.1, arm: 1.2 }];
