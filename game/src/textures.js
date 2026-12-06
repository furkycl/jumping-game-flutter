// Prosedürel, kenarları birleşen (tile) PBR dokuları: renk + normal + pürüzlülük
import * as THREE from 'three';

function makeNoise(seed) {
  const perm = new Uint8Array(512); const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = seed * 9301 + 49297;
  for (let i = 255; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const fade = t => t * t * (3 - 2 * t);
  // periyodik değer gürültüsü (P hücre)
  return (x, y, P) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => perm[(perm[((a % P) + P) % P] + (((b % P) + P) % P)) & 511] / 255;
    const u = fade(xf), v = fade(yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const N1 = makeNoise(7), N2 = makeNoise(31), N3 = makeNoise(77);
export const fbm = (x, y, P, oct = 4, n = N1) => { let s = 0, a = 0.5, f = 1, tot = 0; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f, P * f); tot += a; a *= 0.5; f *= 2; } return s / tot; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const mixc = (c1, c2, t) => [mix(c1[0], c2[0], t), mix(c1[1], c2[1], t), mix(c1[2], c2[2], t)];

// fn(u,v) -> {c:[r,g,b] 0..1, h:0..1, r:roughness 0..1, e?:emissive}
function bake(size, fn, opts = {}) {
  const col = document.createElement('canvas'); col.width = col.height = size;
  const g = col.getContext('2d'); const img = g.createImageData(size, size);
  const H = new Float32Array(size * size), Rg = new Uint8ClampedArray(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size); const i = y * size + x;
    img.data[i * 4] = o.c[0] * 255; img.data[i * 4 + 1] = o.c[1] * 255; img.data[i * 4 + 2] = o.c[2] * 255; img.data[i * 4 + 3] = 255;
    H[i] = o.h ?? 0.5; Rg[i] = (o.r ?? 0.8) * 255;
  }
  g.putImageData(img, 0, 0);
  // normal map (Sobel, kenarlar sarılır)
  const nc = document.createElement('canvas'); nc.width = nc.height = size; const ng = nc.getContext('2d'); const nim = ng.createImageData(size, size);
  const rc = document.createElement('canvas'); rc.width = rc.height = size; const rg = rc.getContext('2d'); const rim = rg.createImageData(size, size);
  const str = opts.bump ?? 3;
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * str, dy = (at(x, y + 1) - at(x, y - 1)) * str;
    let nx = -dx, ny = dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4;
    nim.data[i] = (nx * 0.5 + 0.5) * 255; nim.data[i + 1] = (ny * 0.5 + 0.5) * 255; nim.data[i + 2] = (nz * 0.5 + 0.5) * 255; nim.data[i + 3] = 255;
    const r = Rg[y * size + x]; rim.data[i] = r; rim.data[i + 1] = r; rim.data[i + 2] = r; rim.data[i + 3] = 255;
  }
  ng.putImageData(nim, 0, 0); rg.putImageData(rim, 0, 0);
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(col, true), normalMap: mk(nc, false), roughnessMap: mk(rc, false), canvas: col };
}

const G = {
  grass: (u, v) => { const n = fbm(u * 8, v * 8, 8, 5), n2 = fbm(u * 32, v * 32, 32, 3, N2), bl = N3(u * 96, v * 96, 96);
    const c = mixc([0.20, 0.36, 0.10], [0.42, 0.56, 0.18], n * 0.8 + bl * 0.3); const dry = clamp((fbm(u * 3, v * 3, 3, 3, N3) - 0.58) * 4);
    return { c: mixc(mixc(c, [0.55, 0.52, 0.28], dry * 0.6), [0.12, 0.2, 0.06], (1 - n2) * 0.25), h: n * 0.4 + bl * 0.6, r: 0.92 }; },
  rock: (u, v) => { const n = fbm(u * 4, v * 4, 4, 6), cr = Math.abs(fbm(u * 6, v * 6, 6, 4, N2) - 0.5); const crack = clamp(1 - cr * 18);
    const strata = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 6 + n * 6);
    const c = mixc([0.36, 0.33, 0.30], [0.55, 0.51, 0.46], n * 0.7 + strata * 0.2);
    return { c: mixc(c, [0.16, 0.14, 0.12], crack * 0.7), h: n - crack * 0.4 + strata * 0.1, r: 0.88 }; },
  dirt: (u, v) => { const n = fbm(u * 6, v * 6, 6, 5), p = N2(u * 64, v * 64, 64);
    return { c: mixc([0.30, 0.22, 0.14], [0.46, 0.35, 0.22], n), h: n * 0.6 + (p > 0.8 ? 0.4 : 0), r: 0.95 }; },
  sand: (u, v) => { const n = fbm(u * 6, v * 6, 6, 4), rip = 0.5 + 0.5 * Math.sin((v * 10 + n * 2.5) * Math.PI * 2), gr = N3(u * 128, v * 128, 128);
    return { c: mixc([0.78, 0.6, 0.4], [0.9, 0.74, 0.52], n * 0.6 + gr * 0.25), h: rip * 0.5 + gr * 0.3, r: 0.95 }; },
  sandstone: (u, v) => { const n = fbm(u * 3, v * 3, 3, 5), bands = 0.5 + 0.5 * Math.sin((v * 9 + n * 1.4) * Math.PI * 2), fine = fbm(u * 24, v * 24, 24, 3, N2);
    const c = mixc([0.62, 0.30, 0.18], [0.86, 0.55, 0.34], bands * 0.65 + fine * 0.35);
    return { c, h: bands * 0.5 + fine * 0.5, r: 0.9 }; },
  snow: (u, v) => { const n = fbm(u * 6, v * 6, 6, 5), s = N2(u * 128, v * 128, 128);
    return { c: mixc([0.82, 0.87, 0.94], [0.97, 0.98, 1.0], n * 0.7 + s * 0.3), h: n * 0.7 + s * 0.3, r: 0.75 }; },
  icestone: (u, v) => { const n = fbm(u * 4, v * 4, 4, 5), cr = Math.abs(fbm(u * 5, v * 5, 5, 4, N3) - 0.5);
    return { c: mixc([0.42, 0.56, 0.70], [0.68, 0.80, 0.90], n), h: n - clamp(1 - cr * 14) * 0.3, r: 0.55 }; },
  ice: (u, v) => { const n = fbm(u * 3, v * 3, 3, 5), cr = clamp(1 - Math.abs(fbm(u * 4, v * 4, 4, 3, N2) - 0.5) * 30);
    return { c: mixc(mixc([0.62, 0.82, 0.92], [0.85, 0.95, 1.0], n), [1, 1, 1], cr * 0.5), h: 0.5 + cr * 0.2, r: 0.08 + cr * 0.3 }; },
  bricks: (u, v) => { const rows = 8, cols = 4, ry = v * rows, row = Math.floor(ry), off = (row % 2) * 0.5, rx = u * cols + off;
    const fx = rx - Math.floor(rx), fy = ry - row, mortar = fx < 0.04 || fx > 0.96 || fy < 0.07 || fy > 0.93;
    const n = fbm(u * 16, v * 16, 16, 4), tint = N2(Math.floor(rx) * 7.3, row * 3.1, 64);
    const c = mortar ? [0.55, 0.53, 0.5] : mixc([0.45, 0.44, 0.43], [0.66, 0.64, 0.61], tint * 0.6 + n * 0.4);
    return { c, h: mortar ? 0.1 : 0.6 + n * 0.3, r: 0.9 }; },
  wood: (u, v) => { const planks = 5, pu = u * planks, pi = Math.floor(pu), fu = pu - pi, gap = fu < 0.03 || fu > 0.97;
    const grain = fbm(u * 2 + pi * 3.7, v * 24, 24, 4), ring = 0.5 + 0.5 * Math.sin((grain * 8 + pi) * 3);
    const c = gap ? [0.12, 0.08, 0.05] : mixc([0.40, 0.25, 0.13], [0.62, 0.42, 0.24], ring * 0.6 + N2(pi * 9, 1, 32) * 0.4);
    return { c, h: gap ? 0 : 0.6 + ring * 0.2, r: 0.7 }; },
  metal: (u, v) => { const br = fbm(u * 2, v * 128, 128, 2, N2), n = fbm(u * 6, v * 6, 6, 3);
    return { c: mixc([0.55, 0.57, 0.6], [0.72, 0.74, 0.77], br * 0.6 + n * 0.4), h: br * 0.3, r: 0.32 + n * 0.15 }; },
  hazard: (u, v) => { const s = ((u + v) * 6) % 1, y = s < 0.5; const n = fbm(u * 8, v * 8, 8, 3);
    const wear = clamp((fbm(u * 5, v * 5, 5, 4, N3) - 0.62) * 5);
    const c = mixc(y ? [0.95, 0.72, 0.1] : [0.08, 0.08, 0.09], [0.45, 0.42, 0.38], wear * 0.8);
    return { c, h: 0.5 + n * 0.1 - wear * 0.2, r: 0.5 + wear * 0.3 }; },
  rubber: (u, v) => { const ch = ((v * 6) % 1), ridge = Math.abs(ch - 0.5) < 0.12 + Math.abs(u - 0.5) * 0.3 && Math.abs(u - 0.5) < 0.42;
    const n = N2(u * 64, v * 64, 64);
    return { c: ridge ? [0.32, 0.33, 0.35] : [0.13, 0.13, 0.14], h: ridge ? 0.9 : 0.3 + n * 0.1, r: 0.85 }; },
  clay: (u, v) => { const n = fbm(u * 5, v * 5, 5, 5), cr = clamp(1 - Math.abs(fbm(u * 3, v * 3, 3, 4, N2) - 0.5) * 22), cr2 = clamp(1 - Math.abs(fbm(u * 7, v * 7, 7, 3, N3) - 0.5) * 30);
    const k = Math.max(cr, cr2 * 0.8);
    return { c: mixc(mixc([0.62, 0.48, 0.34], [0.78, 0.64, 0.46], n), [0.22, 0.15, 0.1], k), h: n * 0.4 - k * 0.6, r: 0.95 }; },
  marble: (u, v) => { const n = fbm(u * 3, v * 3, 3, 6), vein = clamp(1 - Math.abs(Math.sin((u * 3 + n * 4) * Math.PI)) * 6);
    const tiles = (Math.abs(((u * 2) % 1) - 0.5) > 0.49 || Math.abs(((v * 2) % 1) - 0.5) > 0.49);
    return { c: tiles ? [0.6, 0.6, 0.62] : mixc([0.92, 0.91, 0.89], [0.62, 0.62, 0.66], vein * 0.6), h: tiles ? 0.2 : 0.7, r: tiles ? 0.8 : 0.18 }; },
  fabric: (u, v) => { const w = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 64) + 0.25 * Math.sin(v * Math.PI * 2 * 64), n = fbm(u * 8, v * 8, 8, 3);
    return { c: mixc([0.8, 0.8, 0.8], [1, 1, 1], n * 0.5 + w * 0.2), h: w, r: 0.95 }; },
  lava: (u, v) => { const n = fbm(u * 4, v * 4, 4, 6), crust = clamp((n - 0.45) * 5);
    return { c: mixc([1.0, 0.45, 0.05], [0.12, 0.06, 0.05], crust), h: crust, r: 0.6 + crust * 0.3 }; },
  water: (u, v) => { const n = fbm(u * 4, v * 4, 4, 5), n2 = fbm(u * 9 + 3, v * 9, 9, 3, N2);
    return { c: mixc([0.08, 0.28, 0.38], [0.2, 0.5, 0.6], n), h: n * 0.6 + n2 * 0.4, r: 0.05 }; },
};

const cache = {};
export function tex(name, size = 256, bump) {
  const k = name + size;
  if (!cache[k]) cache[k] = bake(size, G[name], { bump: bump ?? (name === 'ice' || name === 'marble' ? 1.2 : 3) });
  return cache[k];
}
export function pbr(name, o = {}) {
  const t = tex(name, o.size || 256);
  const M = o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  return new M({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: o.roughness ?? 1, metalness: o.metalness ?? 0,
    color: o.color ?? 0xffffff, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), ...(o.extra || {}) });
}
// kutunun UV'lerini dünya ölçüsüne göre ayarlar → doku her kutuda aynı yoğunlukta
export function texBox(w, h, d, scale = 2) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / scale, uv.getY(k) * dims[f][1] / scale); }
  return g;
}
export function texCyl(r, h, scale = 2, seg = 40) {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1); const uv = g.attributes.uv, pos = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(nrm.getY(i)) > 0.5) uv.setXY(i, pos.getX(i) / scale, pos.getZ(i) / scale);
    else uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / scale, uv.getY(i) * h / scale);
  }
  return g;
}
