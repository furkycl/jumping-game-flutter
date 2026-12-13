// Kasaba Parkuru 2 — oyun motoru: fizik, mekanikler, görseller, kamera
import { _t, _tf, LANG } from './i18n.js';
import * as THREE from 'three';
import { Env, WORLDS } from './world.js';
import { ROSTER, buildChar, charIndex } from './roster.js';
import { Trail, FX } from './fx.js';
import { Animator } from './anim.js';
import { tex, pbr, texBox, texCyl } from './textures.js';
import { makeLevels } from './levels.js';
import { makeTracks } from './tracks.js';
import { makePremium } from './premium.js';

export const LEVELS = [...makeLevels(), ...makeTracks(), ...makePremium()];

const GRAV = 28, FALL = 1.12, JUMP = 10, SPEED = 6.5, PADV = 17.5, PR = 0.3, PH = 1.6, DT = 1 / 120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const phaseOn = (t, per, on0, onD) => per <= 0 ? true : ((((t - on0) % per) + per) % per) < onD;
const phaseLeft = (t, per, on0, onD) => onD - ((((t - on0) % per) + per) % per);

export function createGame({ canvas, quality = 1, coarse = false, onEvent = () => {} }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: quality === 0, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const trail = new Trail(scene); let clock = 0;
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 3000);
  const env = new Env(R, scene, cam, quality);

  // ── karakterler (oyuncu + hayalet)
  // Karakterler gerektiğinde kurulur ve saklanır (oyuncu ve yarı saydam hayalet ayrı kopyalar)
  const CH = [], GH = [];
  const getCh = i => { i = charIndex(i); if (!CH[i]) { const c = buildChar(i); c.an = new Animator(c, ROSTER[i].style); hookSteps(c); CH[i] = c; } return CH[i]; };
  const getGh = i => { i = charIndex(i); if (!GH[i]) { const c = buildChar(i); c.an = new Animator(c, ROSTER[i].style);
    c.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.3; o.material.depthWrite = false; o.castShadow = false; } }); GH[i] = c; } return GH[i]; };
  let hookSteps = () => {};
  let charIdx = 0, player = null;

  // ── ses (sentez)
  let AC = null, noiseBuf = null, windNode = null, master = null, soundOn = true;
  const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); if (!master) { master = AC.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(AC.destination); }
    if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return AC; } catch { return null; } };
  const tone = (f, d, type = 'sine', f2 = null, vol = 0.06) => { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.02); };
  const noise = (d, fq, vol = 0.08, type = 'lowpass', q = 1) => { const a = ac(); if (!a) return; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
    s.buffer = noiseBuf; f.type = type; f.frequency.value = fq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); };
  const SFX = {
    step: k => { const w = L ? L.w : 0; noise(0.09, w === 2 ? 2400 : w === 1 ? 1500 : 700, 0.035 + 0.03 * k, w === 2 ? 'highpass' : 'lowpass'); },
    jump: () => { noise(0.18, 900, 0.05, 'bandpass', 0.7); tone(220, 0.12, 'sine', 330, 0.025); },
    land: I => { noise(0.22, 300 + 200 * I, 0.06 + 0.12 * I); tone(70, 0.18, 'sine', 40, 0.08 * I); },
    pad: () => { tone(180, 0.4, 'triangle', 820, 0.08); noise(0.2, 2500, 0.03, 'highpass'); },
    boost: () => { noise(0.5, 1200, 0.08, 'bandpass', 0.5); tone(300, 0.4, 'sawtooth', 1200, 0.025); },
    die: () => { tone(330, 0.5, 'sawtooth', 60, 0.05); noise(0.4, 500, 0.08); },
    cp: () => { tone(660, 0.12, 'triangle', null, 0.06); setTimeout(() => tone(990, 0.2, 'triangle', null, 0.06), 100); },
    key: () => [784, 988, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'triangle', null, 0.06), i * 80)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', null, 0.07), i * 120)),
    click: () => tone(1200, 0.05, 'square', null, 0.02), bad: () => tone(150, 0.35, 'sawtooth', 90, 0.05),
    hit: () => { noise(0.25, 400, 0.12); tone(120, 0.2, 'square', 50, 0.05); },
    portal: () => { tone(400, 0.5, 'sine', 1600, 0.05); noise(0.5, 3000, 0.03, 'highpass'); },
    swap: () => tone(880, 0.06, 'sine', 660, 0.03), lamp: k => tone([392, 523, 659, 784][k] || 440, 0.35, 'triangle', null, 0.06),
  };
  function ambience(w) { const a = ac(); if (!a) return; if (windNode) { try { windNode.s.stop(); } catch {} }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = w === 1 ? 500 : w === 2 ? 900 : 350; g.gain.value = 0.012;
    s.connect(f).connect(g).connect(master); s.start(); windNode = { s, g }; }

  // ── malzemeler
  const matCache = {};
  const MC = (k, f) => matCache[k] || (matCache[k] = f());
  const worldMats = w => MC('w' + w, () => ({ top: pbr(WORLDS[w].top, { ns: 0.9 }), side: pbr(WORLDS[w].side, { ns: 1 }) }));
  const M = {
    marble: () => MC('marble', () => pbr('marble', { extra: { envMapIntensity: 1.2 } })),
    clay: () => MC('clay', () => pbr('clay')), hazard: () => MC('hazard', () => pbr('hazard', { metalness: 0.4 })),
    metal: () => MC('metal', () => pbr('metal', { metalness: 0.95 })), wood: () => MC('wood', () => pbr('wood')), bricks: () => MC('bricks', () => pbr('bricks')),
    ice: () => MC('ice', () => pbr('ice', { physical: true, extra: { clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 } })),
    gold: () => MC('gold', () => new THREE.MeshStandardMaterial({ color: 0xffc94d, metalness: 1, roughness: 0.22 })),
    darkmetal: () => MC('dm', () => new THREE.MeshStandardMaterial({ color: 0x2a2e35, metalness: 0.85, roughness: 0.4 })),
    rubber: () => MC('rubber', () => new THREE.MeshStandardMaterial({ color: 0xe0581f, roughness: 0.7 })),
    steel: () => MC('steel', () => new THREE.MeshStandardMaterial({ color: 0xd6dbe0, metalness: 1, roughness: 0.18 })),
  };
  function boxMesh(w, h, d, top, side, sc = 2) { const m = new THREE.Mesh(texBox(w, h, d, sc), [side, side, top, side, side, side]); m.castShadow = true; m.receiveShadow = true; return m; }
  function softTex() { return MC('soft', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; }); }
  function textPlane(text) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const g = c.getContext('2d');
    g.fillStyle = '#f3efe6'; g.beginPath(); g.roundRect(8, 8, 1008, 204, 30); g.fill(); g.lineWidth = 10; g.strokeStyle = '#4a3222'; g.stroke();
    g.fillStyle = '#1d1a16'; let fs = 84; do { g.font = "700 " + fs + "px system-ui, sans-serif"; fs -= 4; } while (g.measureText(text).width > 940 && fs > 30);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 116);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.38), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  }

  // ── durum
  let L = null, li = 0, world = null, ents = [], t = 0, runT = 0, started = false, finished = false, mode = 'menu', paused = false;
  let deaths = 0, spawn = new THREE.Vector3(), spawnParity = 0, hasKey = false, parity = 0, riseT0 = 0, riseY = -1e9;
  const P = { p: new THREE.Vector3(), v: new THREE.Vector3(), g: false, gEnt: null, lastG: -9, jb: 0, held: false, stun: 0, padB: false, face: Math.PI, prevY: 0, platV: new THREE.Vector3(), boostT: 0, boostD: [0, 0], boostV: 0, portalCd: 0, windX: 0, turn: 0, lastFace: 0, landSlow: 0 };
  let rec = [], recT = 0, ghost = null, ghostChar = null, ghostPrev = null;
  let doorTimers = {}, cSeq = 0, solved = false, memPath = [], reveal = -1, shadowReal = 0, simonSeq = [], hubCorrect = 0, shake = 0;
  const DEATH = [_t("Yerçekimi 1 – Sen 0"), _t("Az kalmıştı…"), _t("Zemin orada değildi."), _t("Plan buydu, değil mi?"), _t("Bir daha!"), _t("Hayaletin gülüyor."), _t("Bunu kimse görmedi."), _t("Isınma turuydu.")];
  const ev = (type, d = {}) => onEvent({ type, ...d });

  // toz parçacıkları
  const dust = []; const dustMat = () => MC('dustm' + (L ? L.w : 0), () => new THREE.SpriteMaterial({ map: softTex(), color: [0xb9a98a, 0xd9a878, 0xf4f8ff][L ? L.w : 0], transparent: true, depthWrite: false, opacity: 0.6 }));
  function puff(pos, n, spd, size = 0.35) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(dustMat()); s.material = dustMat().clone(); s.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.4)); s.scale.setScalar(size);
    s.userData = { v: new THREE.Vector3((Math.random() - 0.5) * spd, Math.random() * spd * 0.5, (Math.random() - 0.5) * spd), life: 0.6 + Math.random() * 0.4, age: 0, size }; world.add(s); dust.push(s); } }
  hookSteps = c => { c.an.onStep = (f, k) => { if (c === player && mode === 'play' && P.g) { SFX.step(k); if (k > 0.6 && Math.random() < 0.7) puff(P.p, 1, 0.8, 0.25); } }; };
  player = getCh(0);

  function clearWorld() { if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } world = new THREE.Group(); scene.add(world); ents = []; dust.length = 0; }

  // ───────────────── seviye kurulumu ─────────────────
  let wm = null, minTop = 0;
  function build(i) {
    clearWorld(); li = typeof i === 'number' ? i : -1; L = typeof i === 'number' ? LEVELS[i] : i;
    let zMin = 0; for (const s of L.ents) zMin = Math.min(zMin, s.z ?? 0);
    env.set(L.w, -zMin);
    wm = worldMats(L.w); minTop = 0;
    for (const s of L.ents) addEnt(s);
    finishBuild(zMin);
  }
  const NEON = gold => gold ? MC('neong', () => { const m = new THREE.LineBasicMaterial({ toneMapped: false }); m.color.setRGB(3.0, 2.1, 0.55); return m; })
    : MC('neon', () => { const m = new THREE.LineBasicMaterial({ toneMapped: false }); m.color.setRGB(0.6, 2.4, 3.2); return m; });
  function appendEnts(list) { for (const s of list) addEnt(s); }
  function addEnt(s) {
    {
      const e = { s, cx: s.x, cy: s.y, cz: s.z, w: s.w, h: s.h, d: s.d, dx: 0, dy: 0, dz: 0, solid: false, m: null, st: 0, tm: 0 };
      let m = null;
      switch (s.t) {
        case 'box': {
          let top = wm.top, side = wm.side;
          if (s.start) { top = M.marble(); side = M.marble(); } else if (s.gold) { top = M.marble(); side = M.gold(); } else if (s.ice) { top = M.ice(); side = M.ice(); }
          else if (s.wall) { top = M.bricks(); side = M.bricks(); } else if (s.conv) { top = MC('conv' + s.z, () => { const mm = pbr('rubber'); mm.map = mm.map.clone(); mm.map.needsUpdate = true; return mm; }); side = M.darkmetal(); }
          m = boxMesh(s.w, s.h, s.d, top, side); if (s.conv) e.tex = top.map;
          if (s.gold) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 48), M.gold()); ring.rotation.x = Math.PI / 2; ring.position.y = s.h / 2 + 0.01; m.add(ring); }
          e.solid = true; break; }
        case 'move': m = boxMesh(s.w, s.h, s.d, M.metal(), M.hazard(), 1.2); e.solid = true; break;
        case 'crumble': m = boxMesh(s.w, s.h, s.d, M.clay(), M.clay()); e.solid = true; break;
        case 'blink': { const mt = new THREE.MeshPhysicalMaterial({ color: 0x7fe9ff, emissive: 0x1aa7d6, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0, transparent: true, clearcoat: 1 });
          m = boxMesh(s.w, s.h, s.d, mt, mt); break; }
        case 'pad': { m = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.1, 32), M.darkmetal()); base.position.y = -0.03; m.add(base);
          const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.75, 0.08, 32), M.rubber()); top.position.y = 0.05; m.add(top); e.padTop = top;
          for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), M.steel()); sp.position.set(Math.cos(k) * 0.6, 0.0, Math.sin(k) * 0.6); sp.rotation.x = Math.PI / 2; m.add(sp); }
          m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); e.solid = true; break; }
        case 'boost': { m = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.8), M.darkmetal()); m.add(base);
          const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#081a2a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#38bdf8'; g.lineWidth = 12; g.lineCap = 'round';
          for (const y of [30, 70]) { g.beginPath(); g.moveTo(30, y + 30); g.lineTo(64, y); g.lineTo(98, y + 30); g.stroke(); }
          const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapT = THREE.RepeatWrapping;
          const top = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: tx, emissive: 0x38bdf8, emissiveMap: tx, emissiveIntensity: 1.6, roughness: 0.4 }));
          top.rotation.x = -Math.PI / 2; top.position.y = 0.045; m.add(top); e.tex = tx; m.rotation.y = Math.atan2(-s.dir[0], -s.dir[1]);
          m.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); e.solid = true; break; }
        case 'door': m = boxMesh(s.w, s.h, s.d, M.wood(), M.wood(), 1.2); e.solid = true; break;
        case 'kbr': case 'sbr': { const mt = new THREE.MeshPhysicalMaterial({ color: s.t === 'kbr' ? 0xffd166 : 0xc4b5fd, emissive: s.t === 'kbr' ? 0x6b4a00 : 0x4c1d95, emissiveIntensity: 0.6, transparent: true, opacity: 0.15, roughness: 0.2, clearcoat: 1 });
          m = boxMesh(s.w, s.h, s.d, mt, mt); m.castShadow = false; e.bm = mt; break; }
        case 'mem': { const mt = pbr('marble'); m = boxMesh(s.w, s.h, s.d, mt, M.marble()); e.topMat = mt; break; }
        case 'shadow': m = boxMesh(s.w, s.h, s.d, wm.top, wm.side); break;
        case 'kill': { m = boxMesh(s.w, s.h, s.d, M.darkmetal(), M.darkmetal()); m.castShadow = false;
          const cone = new THREE.ConeGeometry(0.16, 0.6, 8); const im = new THREE.InstancedMesh(cone, M.steel(), 60); const dm = new THREE.Object3D();
          for (let k = 0; k < 60; k++) { dm.position.set((Math.random() - 0.5) * (s.w - 0.4), s.h / 2 + 0.3, (Math.random() - 0.5) * (s.d - 0.4)); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); }
          im.receiveShadow = true; m.add(im); break; }
        case 'sweep': { m = new THREE.Group(); const hgt = s.y1 - s.y0;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(s.len, hgt, 0.32), M.hazard()); bar.castShadow = true; m.add(bar);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, hgt + 0.4, 20), M.darkmetal()); hub.castShadow = true; m.add(hub);
          m.position.set(s.x, (s.y0 + s.y1) / 2, s.z); e.ang = 0; break; }
        case 'pend': { m = new THREE.Group(); const arm = new THREE.Group(); m.add(arm);
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, s.len, 8), M.darkmetal()); rope.position.y = -s.len / 2; arm.add(rope);
          const head = new THREE.Group(); head.position.y = -s.len; arm.add(head);
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), M.darkmetal()); core.rotation.z = Math.PI / 2; head.add(core);
          const blade = new THREE.Shape(); blade.moveTo(0, -0.05); blade.quadraticCurveTo(0.55, -0.5, 0.05, -0.75); blade.lineTo(0, -0.05);
          for (const sx of [1, -1]) { const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); const b = new THREE.Mesh(bg, M.steel()); b.scale.set(sx, 1, 1); b.position.z = -0.02; b.rotation.y = Math.PI / 2; head.add(b); }
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 4), M.wood()); beam.position.set(0, 0, 0); m.add(beam);
          m.position.set(s.x, s.py, s.z); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); e.arm = arm; break; }
        case 'spike': { m = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.04, s.d), M.darkmetal()); base.position.y = 0.02; base.receiveShadow = true; m.add(base);
          const nx = Math.max(2, Math.round(s.w / 0.45)), nz = Math.max(2, Math.round(s.d / 0.45)); const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.55, 8), M.steel(), nx * nz); const dm = new THREE.Object3D(); let k = 0;
          for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { dm.position.set(-s.w / 2 + (a + 0.5) * s.w / nx, 0.275, -s.d / 2 + (b + 0.5) * s.d / nz); dm.updateMatrix(); im.setMatrixAt(k++, dm.matrix); }
          im.castShadow = true; const sg = new THREE.Group(); sg.add(im); m.add(sg); e.spk = sg; m.position.set(s.x, s.y, s.z); break; }
        case 'laser': { m = new THREE.Group(); const posts = [-1, 1].map(sx => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, s.y1 - s.y0 + 0.3, 0.18), M.darkmetal()); p.position.set(sx * (s.w / 2 + 0.12), (s.y0 + s.y1) / 2, 0); p.castShadow = true; m.add(p); return p; });
          const bm = new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.95 }); e.lm = bm; const n = Math.max(1, Math.round((s.y1 - s.y0) / 0.28));
          for (let k = 0; k <= n; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, s.w, 6), bm); b.rotation.z = Math.PI / 2; b.position.y = s.y0 + (s.y1 - s.y0) * (n ? k / n : 0.5); m.add(b); }
          const glow = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.y1 - s.y0 + 0.1), new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); glow.position.y = (s.y0 + s.y1) / 2; m.add(glow); e.glow = glow;
          m.position.set(s.x, 0, s.z); break; }
        case 'disc': { const sm = s.pillar ? M.bricks() : MC('disc' + L.w, () => worldMats(L.w).side); m = new THREE.Mesh(texCyl(s.r, s.h, 2), [sm, s.pillar ? M.bricks() : worldMats(L.w).top, sm]); m.castShadow = true; m.receiveShadow = true;
          if (s.spd) { const rim = new THREE.Mesh(new THREE.TorusGeometry(s.r - 0.08, 0.04, 6, 48), M.hazard()); rim.rotation.x = Math.PI / 2; rim.position.y = s.h / 2 + 0.01; m.add(rim); }
          e.solid = true; e.cyl = true; e.w = e.d = s.r * 2; e.ang = 0; break; }
        case 'portal': { m = new THREE.Group(); const col = new THREE.Color(s.col);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 12, 40), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4, metalness: 0.6, roughness: 0.3 })); ring.position.y = 1.0; m.add(ring);
          const disc = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); disc.position.y = 1.0; m.add(disc); e.disc = disc;
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.08, 24), M.darkmetal()); base.position.y = 0.04; m.add(base);
          m.position.set(s.x, s.y, s.z); break; }
        case 'sw': { const col = s.c ? 0x3b82f6 : 0xef4444;
          const mt = new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.25, clearcoat: 1, transparent: true });
          m = boxMesh(s.w, s.h, s.d, mt, mt); e.mt = mt;
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w, s.h, s.d)), new THREE.LineBasicMaterial({ color: col })); m.add(edges); break; }
        case 'inv': { const mt = new THREE.MeshPhysicalMaterial({ color: 0xd6f0ff, emissive: 0x7cc8ff, emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.05, clearcoat: 1 });
          m = boxMesh(s.w, s.h, s.d, mt, mt); m.castShadow = false; e.mt = mt; e.solid = true;
          const n = 7, pg = new THREE.BufferGeometry(), pp = new Float32Array(n * 3); for (let k = 0; k < n; k++) pp.set([(Math.random() - 0.5) * s.w * 0.9, s.h / 2 + 0.05, (Math.random() - 0.5) * s.d * 0.9], k * 3);
          pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); m.add(pts); e.pts = pts; break; }
        case 'lamp': { m = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, s.y, 12), M.darkmetal()); post.position.y = s.y / 2; post.castShadow = true; m.add(post);
          const col = new THREE.Color(s.col); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.05, roughness: 0.2 })); bulb.position.y = s.y + 0.28; m.add(bulb); e.bulb = bulb;
          m.position.set(s.x, 0, s.z); break; }
        case 'crystal': { m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1, flatShading: true })); m.scale.set(1, 1.7, 1); m.position.set(s.x, s.y + 1.8, s.z); m.castShadow = true; e.mt = m.material; break; }
        case 'btn': case 'hint': case 'cbtn': { m = new THREE.Group(); const col = s.t === 'btn' ? '#e23b3b' : s.t === 'hint' ? '#3b82f6' : s.col;
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.08, 32), M.darkmetal()); base.position.y = 0.04; m.add(base);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.12, 32), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.1, roughness: 0.35 })); cap.position.y = 0.12; m.add(cap); e.cap = cap;
          m.position.set(s.x, s.y, s.z); m.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); break; }
        case 'key': { m = new THREE.Group(); const gm = M.gold();
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 12, 28), gm); ring.position.y = 0.25; m.add(ring);
          const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), gm); m.add(sh);
          for (const yy of [-0.15, -0.05]) { const tt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), gm); tt.position.set(0.1, yy, 0); m.add(tt); }
          m.position.set(s.x, s.y, s.z); m.traverse(o => o.castShadow = true); break; }
        case 'cp': { m = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), M.steel()); pole.position.set(1.1, 1.1, 0.6); m.add(pole);
          const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.48, 8, 2), new THREE.MeshStandardMaterial({ color: 0x8a939e, side: THREE.DoubleSide, roughness: 0.9 })); fl.position.set(1.52, 1.95, 0.6); m.add(fl); e.flag = fl;
          m.position.set(s.x, s.y, s.z); m.traverse(o => o.castShadow = true); break; }
        case 'goal': { m = new THREE.Group(); const gm = M.gold();
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 24), M.marble()); ped.position.y = 0.25; m.add(ped);
          const prof = [[0.0, 0], [0.18, 0.02], [0.2, 0.08], [0.06, 0.14], [0.05, 0.38], [0.12, 0.44], [0.34, 0.6], [0.4, 0.9], [0.38, 0.92]].map(([r, y]) => new THREE.Vector2(r, y));
          const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), gm); cup.position.y = 0.5; m.add(cup);
          for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 20, Math.PI * 1.3), gm); h.position.set(0.42 * sx, 1.2, 0); h.rotation.z = sx > 0 ? -0.6 : Math.PI + 0.6; m.add(h); }
          m.position.set(s.x, s.y, s.z - 1); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); break; }
        case 'sign': m = textPlane(s.text); m.position.set(s.x, s.y, s.z); break;
        case 'wind': { const n = s.up ? 30 : 46, pos = new Float32Array(n * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); e.parts = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]); m.frustumCulled = false;
          if (s.up) { const fan = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.35, 32), M.darkmetal()); fan.add(disc);
            for (let k = 0; k < 5; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.3), M.steel()); bl.position.set(Math.cos(k * 1.256) * 0.5, 0.2, Math.sin(k * 1.256) * 0.5); bl.rotation.y = -k * 1.256; bl.rotation.x = 0.4; fan.add(bl); }
            fan.position.set(s.x, s.y - s.h / 2 - 0.4, s.z); world.add(fan); e.fan = fan; } break; }
      }
      if (m) { if (!['sweep', 'pend', 'spike', 'laser', 'portal', 'lamp', 'crystal', 'btn', 'hint', 'cbtn', 'key', 'cp', 'goal', 'sign', 'wind'].includes(s.t)) m.position.set(s.x, s.y, s.z); world.add(m); }
      e.m = m; if (s.h && (e.solid || ['blink', 'kbr', 'sbr', 'mem', 'shadow', 'sw'].includes(s.t))) minTop = Math.min(minTop, s.y + s.h / 2);
      if (m && WORLDS[L.w].neon && (s.t === 'box' || s.t === 'move' || s.t === 'crumble') && !s.start) { const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w + 0.02, s.h + 0.02, s.d + 0.02)), s.t === 'crumble' ? MC('neonc', () => { const m2 = NEON().clone(); m2.color.setRGB(3.2, 1.2, 0.4); return m2; }) : NEON(WORLDS[L.w].neon === 'gold')); m.add(ed); }
      ents.push(e);
    }
  }
  function finishBuild(zMin) {
    L.minY = minTop - 8;
    // yükselen lav / su
    if (L.rise) { const geo = new THREE.PlaneGeometry(60, 140, 1, 1); geo.rotateX(-Math.PI / 2);
      const mat = L.rise.water ? new THREE.MeshPhysicalMaterial({ color: 0x5fa8c8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.85, clearcoat: 1, normalMap: tex('water').normalMap })
        : new THREE.MeshStandardMaterial({ map: tex('lava').map, emissive: 0xff5a10, emissiveMap: tex('lava').map, emissiveIntensity: 1.6, roughness: 0.7 });
      if (mat.map) { mat.map = mat.map.clone(); mat.map.repeat.set(5, 12); mat.map.needsUpdate = true; mat.emissiveMap = mat.map; }
      if (mat.normalMap) { mat.normalMap = mat.normalMap.clone(); mat.normalMap.repeat.set(5, 12); mat.normalMap.needsUpdate = true; }
      L.riseMesh = new THREE.Mesh(geo, mat); L.riseMesh.position.z = zMin / 2; world.add(L.riseMesh);
      if (!L.rise.water) { L.riseLight = new THREE.PointLight(0xff6a20, 30, 18, 1.6); world.add(L.riseLight); } }
    resetLevel(true);
  }

  function solidNow(e) {
    switch (e.s.t) {
      case 'blink': return phaseOn(t, e.s.per, e.s.on0, e.s.onD);
      case 'crumble': return e.st < 2;
      case 'door': return !e.open;
      case 'kbr': return hasKey;
      case 'sbr': return solved;
      case 'mem': return memPath[e.s.row] === e.s.col;
      case 'shadow': return e.s.idx === shadowReal;
      case 'sw': return e.s.c === parity;
      default: return e.solid;
    }
  }
  function randomize() {
    memPath = []; let c = Math.floor(Math.random() * 3);
    for (let r = 0; r < 7; r++) { memPath.push(c); c = clamp(c + Math.floor(Math.random() * 3) - 1, 0, 2); }
    shadowReal = Math.floor(Math.random() * 3);
    for (const e of ents) if (e.s.t === 'shadow') e.m.castShadow = e.s.idx === shadowReal;
    if (L.simon) { simonSeq = []; for (let k = 0; k < L.simon; k++) { let x; do { x = Math.floor(Math.random() * 4); } while (k && x === simonSeq[k - 1]); simonSeq.push(x); } }
    if (L.hub) { hubCorrect = Math.floor(Math.random() * 4); const col = ents.find(e => e.s.t === 'portal' && e.s.hub === hubCorrect)?.s.col; for (const e of ents) if (e.s.t === 'crystal') { e.mt.color.set(col); e.mt.emissive.set(col); } }
  }
  function setBridge(e, on) { e.bm.opacity = on ? 0.92 : 0.15; e.m.castShadow = on; }
  function resetLevel(full) {
    if (full) {
      t = 0; runT = 0; started = false; finished = false; deaths = 0; hasKey = false; solved = false; cSeq = 0; rec = []; recT = 0; spawnParity = 0;
      spawn.set(0, 0, 0); for (const e of ents) if (e.s.t === 'cp') { e.on = false; e.flag.material.color.set(0x8a939e); }
      GH.forEach(c => { if (c.root.parent) c.root.parent.remove(c.root); }); ghostChar = null;
      if (ghost && ghost.f && ghost.f.length > 10) { ghostChar = getGh(ghost.c); scene.add(ghostChar.root); ghostChar.root.visible = false; }
      for (const e of ents) if (e.s.t === 'kbr' || e.s.t === 'sbr') setBridge(e, false);
      for (const e of ents) if (e.s.t === 'key') e.m.visible = true;
      ev('tip', { text: L.tip }); ev('deaths', { n: 0 });
    }
    randomize(); parity = spawnParity; riseT0 = t;
    for (const e of ents) {
      if (e.s.t === 'crumble') { e.st = 0; e.tm = 0; e.m.position.set(e.s.x, e.s.y, e.s.z); e.m.visible = true; }
      if (e.s.t === 'door') e.open = false;
      if (e.s.t === 'cbtn') e.cap.material.emissiveIntensity = 0.1;
    }
    cSeq = 0; doorTimers = {}; if (L.simon) solved = false, ents.forEach(e => { if (e.s.t === 'sbr') setBridge(e, false); });
    P.p.copy(spawn); P.v.set(0, 0, 0); P.g = false; P.gEnt = null; P.stun = 0; P.padB = false; P.prevY = P.p.y; P.boostT = 0; P.portalCd = 0; P.platV.set(0, 0, 0); P.landSlow = 0;
    if (L.ents.some(s => s.t === 'mem') && spawn.z === 0) reveal = 0;
    if (!player.root.parent) scene.add(player.root);
    player.root.position.copy(P.p); camSnap = true;
  }

  // ───────────────── girdi ─────────────────
  const input = { keys: {}, joy: { x: 0, y: 0 }, yaw: 0, pitch: 0.38 };
  function jumpPress() { P.jb = 0.13; P.held = true; ac(); }
  function jumpRelease() { P.held = false; }

  // ───────────────── fizik ─────────────────
  const ovBox = (e, x, y, z) => x + PR > e.cx - e.w / 2 && x - PR < e.cx + e.w / 2 && y + PH > e.cy - e.h / 2 && y < e.cy + e.h / 2 && z + PR > e.cz - e.d / 2 && z - PR < e.cz + e.d / 2;
  const ovCyl = (e, x, y, z, extra = PR * 0.7) => Math.hypot(x - e.cx, z - e.cz) < e.s.r + extra && y + PH > e.cy - e.h / 2 && y < e.cy + e.h / 2;
  const ov = (e, x, y, z) => e.cyl ? ovCyl(e, x, y, z) : ovBox(e, x, y, z);
  let lastDeath = '';
  function die(msg) {
    if (finished) return; lastDeath = (msg || "düşme") + ' @' + P.p.x.toFixed(1) + ',' + P.p.y.toFixed(1) + ',' + P.p.z.toFixed(1); deaths++; SFX.die(); shake = 0.35; ev('deaths', { n: deaths }); ev('death', { n: deaths });
    ev('toast', { text: msg || DEATH[Math.floor(Math.random() * DEATH.length)] }); puff(P.p, 10, 3, 0.5); resetLevel(false);
  }
  function stepEnts(dt) {
    for (const e of ents) {
      const s = e.s; e.ptop = e.cy + e.h / 2; e.dx = e.dy = e.dz = 0; e.da = 0;
      if (s.t === 'move') { const k = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / s.per + s.ph);
        const nx = s.x + s.to[0] * k, ny = s.y + s.to[1] * k, nz = s.z + s.to[2] * k; e.dx = nx - e.cx; e.dy = ny - e.cy; e.dz = nz - e.cz; e.cx = nx; e.cy = ny; e.cz = nz; }
      else if (s.t === 'disc') { e.da = s.spd * dt; e.ang += e.da; }
      else if (s.t === 'crumble') { if (e.st === 1) { e.tm += dt; if (e.tm > 0.45) { e.st = 2; e.tm = 0; } } else if (e.st === 2) { e.tm += dt; if (e.tm > 3 && !ov({ ...e, cy: s.y }, P.p.x, P.p.y, P.p.z)) { e.st = 0; e.tm = 0; } } }
      else if (s.t === 'sweep') e.ang += s.spd * dt;
      else if (s.t === 'door' && e.open) { doorTimers[s.id] -= dt; if (doorTimers[s.id] <= 0) e.open = false; }
    }
  }
  const pendState = (s, tt) => { const w = 2 * Math.PI / s.per, th = s.amp * Math.sin(w * tt + s.ph), om = s.amp * w * Math.cos(w * tt + s.ph);
    return { th, om, bx: s.x + s.len * Math.sin(th), by: s.py - s.len * Math.cos(th), vx: s.len * om * Math.cos(th), vy: s.len * om * Math.sin(th) }; };
  // bir noktanın zamanda tehlikeli olup olmadığı (bot ve test için de kullanılır)
  const spikeHit = (s, x, y, z, tt) => phaseOn(tt, s.per, s.on0, s.onD) && Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.d / 2 + 0.1 && y < s.y + 0.5;
  const laserHit = (s, x, y, z, tt) => phaseOn(tt, s.per, s.on0, s.onD) && Math.abs(z - s.z) < 0.1 + PR * 0.6 && Math.abs(x - s.x) < s.w / 2 && y < s.y1 && y + PH > s.y0;
  function hazardAt(x, y, z, tt) {
    for (const e of ents) { const s = e.s;
      if (s.t === 'spike' && spikeHit(s, x, y, z, tt)) return true;
      if (s.t === 'laser' && laserHit(s, x, y, z, tt)) return true;
      if (s.t === 'pend') { const ps = pendState(s, tt); const cy = clamp(ps.by, y + 0.3, y + PH - 0.3); if (Math.hypot(x - ps.bx, cy - ps.by, z - s.z) < 0.55 + PR) return true; }
      if (s.t === 'sweep' && y < s.y1 && y + PH > s.y0) { const a0 = e.ang + s.spd * (tt - t); for (const a of s.cross ? [a0, a0 + Math.PI / 2] : [a0]) { const ux = Math.cos(a), uz = -Math.sin(a), qx = x - s.x, qz = z - s.z; const sp = clamp(qx * ux + qz * uz, -s.len / 2, s.len / 2); if (Math.hypot(qx - sp * ux, qz - sp * uz) < PR + 0.2) return true; } }
    }
    return false;
  }
  let raceAt = 0;
  function step(dt) {
    t += dt; stepEnts(dt);
    const frozen = raceAt && performance.now() < raceAt;
    if (raceAt && !frozen && !started) { started = true; ev('start'); }
    if (frozen) { input.joy = { x: 0, y: 0 }; P.jb = 0; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) input.keys[k] = false; }
    if (started && !finished) { runT += dt; recT += dt; if (recT >= 0.05) { recT -= 0.05; rec.push(+P.p.x.toFixed(2), +P.p.y.toFixed(2), +P.p.z.toFixed(2), +P.face.toFixed(2), P.g ? 1 : 0); } }
    const p = P.p, v = P.v;
    // taşıyıcı platform
    P.platV.set(0, 0, 0);
    if (P.g && P.gEnt) { const g = P.gEnt;
      if (g.s.t === 'move') { p.x += g.dx; p.y += g.dy; p.z += g.dz; P.platV.set(g.dx / dt, g.dy / dt, g.dz / dt); }
      if (g.s.t === 'disc' && g.da) { const dx = p.x - g.cx, dz = p.z - g.cz, c = Math.cos(g.da), sn = Math.sin(g.da); const nx = g.cx + dx * c + dz * sn, nz = g.cz - dx * sn + dz * c; P.platV.set((nx - p.x) / dt, 0, (nz - p.z) / dt); p.x = nx; p.z = nz; P.face += g.da; }
      if (g.s.conv) { p.x += g.s.conv[0] * dt; p.z += g.s.conv[1] * dt; P.platV.set(g.s.conv[0], 0, g.s.conv[1]); } }
    // girdi
    const K = input.keys; let ix = 0, iy = 0;
    if (K.KeyW || K.ArrowUp) iy += 1; if (K.KeyS || K.ArrowDown) iy -= 1; if (K.KeyD || K.ArrowRight) ix += 1; if (K.KeyA || K.ArrowLeft) ix -= 1;
    if (K.KeyQ) input.yaw += 1.8 * dt; if (K.KeyE) input.yaw -= 1.8 * dt;
    ix += input.joy.x; iy += input.joy.y; let il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; il = 1; }
    if (!started && (il > 0.1 || P.jb > 0)) { started = true; ev('start'); }
    const yaw = input.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let tx = (fx * iy + rx * ix) * SPEED, tz = (fz * iy + rz * ix) * SPEED;
    if (P.landSlow > 0) { tx *= 0.6; tz *= 0.6; P.landSlow -= dt; }
    const ice = P.g && P.gEnt && P.gEnt.s.ice; let acc = P.stun > 0 ? 2 : P.g ? (ice ? 7 : 45) : 14;
    if (P.boostT > 0) { P.boostT -= dt; const bv = P.boostV; tx = P.boostD[0] * bv + (fx * iy + rx * ix) * 1.5; tz = P.boostD[1] * bv + (fz * iy + rz * ix) * 1.5; acc = 60; }
    const ddx = tx - v.x, ddz = tz - v.z, dl = Math.hypot(ddx, ddz), mx = acc * dt;
    if (dl > mx) { v.x += (ddx / dl) * mx; v.z += (ddz / dl) * mx; } else { v.x = tx; v.z = tz; }
    if (il > 0.1 && P.stun <= 0) P.face = Math.atan2(tx, tz); else if (P.boostT > 0) P.face = Math.atan2(P.boostD[0], P.boostD[1]);
    P.stun -= dt; P.jb -= dt; P.portalCd -= dt;
    // zıplama
    if (P.jb > 0 && (P.g || t - P.lastG < 0.1) && P.stun <= 0) {
      v.y = JUMP + Math.max(0, P.platV.y); v.x += P.platV.x * 0.7; v.z += P.platV.z * 0.7; P.g = false; P.lastG = -9; P.jb = 0; P.padB = false; SFX.jump(); trail.burst(P.p, 10);
      if (L.ents.some(s => s.t === 'sw')) { parity ^= 1; SFX.swap(); } }
    if (!P.held && !P.padB && v.y > 4.5) v.y = 4.5;
    // rüzgâr
    P.windX = 0;
    for (const e of ents) if (e.s.t === 'wind') { const s = e.s; if (!s.up && ((t + s.ph) % s.per) >= s.onD) continue;
      if (Math.abs(p.x - s.x) < s.w / 2 && Math.abs(p.z - s.z) < s.d / 2 && p.y + 0.8 > s.y - s.h / 2 && p.y + 0.8 < s.y + s.h / 2) {
        v.x += s.f[0] * dt; v.z += s.f[2] * dt; P.windX = s.f[0]; if (s.up) { v.y = Math.min(7, v.y + s.f[1] * dt); P.padB = true; } } }
    v.y = Math.max(-32, v.y - GRAV * (v.y < 0 ? FALL : 1) * dt);
    // çarpışma
    const sol = ents.filter(e => e.m && e.h && e.s.t !== 'kill' && solidNow(e));
    const vyBefore = v.y; P.prevY = p.y; p.y += v.y * dt; const wasG = P.g; P.g = false;
    for (const e of sol) if (e.cyl ? ovCyl(e, p.x, p.y, p.z, 0.1) : ovBox(e, p.x, p.y, p.z)) {
      const top = e.cy + e.h / 2, bot = e.cy - e.h / 2;
      if (v.y <= 0.01 && P.prevY >= Math.min(e.ptop, top) - 0.08) { p.y = top; v.y = 0; P.g = true; P.gEnt = e; P.lastG = t; }
      else if (v.y > 0 && P.prevY + PH <= bot + 0.08) { p.y = bot - PH; v.y = 0; }
    }
    for (const ax of ['x', 'z']) {
      p[ax] += v[ax] * dt;
      for (const e of sol) { if (e.cyl) continue; if (ovBox(e, p.x, p.y + 0.03, p.z) && p.y + 0.03 < e.cy + e.h / 2 - 0.02) {
        const etop = e.cy + e.h / 2;
        if ((P.g || t - P.lastG < 0.05) && etop - p.y <= 0.32 && !sol.some(o => o !== e && !o.cyl && ovBox(o, p.x, etop + 0.01, p.z))) { p.y = etop; P.g = true; P.gEnt = e; P.lastG = t; continue; }
        const c = ax === 'x' ? e.cx : e.cz, hw = (ax === 'x' ? e.w : e.d) / 2; p[ax] = p[ax] < c ? c - hw - PR - 0.001 : c + hw + PR + 0.001; v[ax] = 0; } }
    }
    for (const e of sol) if (e.cyl && ovCyl(e, p.x, p.y + 0.03, p.z, PR) && p.y + 0.03 < e.cy + e.h / 2 - 0.02) { const dx = p.x - e.cx, dz = p.z - e.cz, d = Math.hypot(dx, dz) || 1; p.x = e.cx + dx / d * (e.s.r + PR + 0.001); p.z = e.cz + dz / d * (e.s.r + PR + 0.001); }
    // iniş
    if (P.g && !wasG) { const I = player.an.impact(vyBefore); if (I > 0.15) { SFX.land(I); puff(p, 4 + Math.round(I * 8), 1.5 + I * 2, 0.35 + I * 0.3); if (I > 0.55) { P.landSlow = 0.12; shake = Math.max(shake, I * 0.15); } } }
    if (P.g) {
      const s = P.gEnt.s;
      if (s.t === 'pad') { v.y = PADV; P.g = false; P.padB = true; P.lastG = -9; P.jb = 0; SFX.pad(); e_padSquash(P.gEnt); }
      if (s.t === 'boost' && P.boostT <= 0.45) { P.boostT = 0.65; P.boostD = s.dir; P.boostV = s.v; v.x = s.dir[0] * s.v; v.z = s.dir[1] * s.v; SFX.boost(); }
      if (s.t === 'crumble' && P.gEnt.st === 0) { P.gEnt.st = 1; P.gEnt.tm = 0; }
      if (s.gold && !finished && Math.abs(p.x - s.x) < 1.8 && Math.abs(p.z - s.z) < 1.8) finish();
    }
    if (v.y < -0.5) P.padB = false;
    // tetikleyiciler ve tehlikeler
    for (const e of ents) {
      const s = e.s, hd = Math.hypot(p.x - s.x, p.z - s.z);
      if (s.t === 'cp' && !e.on && hd < 1.6 && Math.abs(p.y - s.y) < 1) { for (const o of ents) if (o.s.t === 'cp') { o.on = false; o.flag.material.color.set(0x8a939e); } e.on = true; e.flag.material.color.set(0x22c55e); spawn.set(s.x, s.y + 0.02, s.z); spawnParity = parity; riseT0 = t; SFX.cp(); ev('toast', { text: _t("Kontrol noktası") }); }
      if (s.t === 'btn' || s.t === 'cbtn' || s.t === 'hint') { const onIt = P.g && hd < 0.85 && Math.abs(p.y - s.y) < 0.4; e.cap.position.y = onIt ? 0.07 : 0.12; if (onIt && !e.was) press(e); e.was = onIt; }
      if (s.t === 'key' && e.m.visible && Math.hypot(p.x - s.x, p.y + 0.8 - s.y, p.z - s.z) < 1) { e.m.visible = false; hasKey = true; SFX.key(); ev('toast', { text: _t("Anahtar alındı! Altın köprü açıldı.") }); for (const o of ents) if (o.s.t === 'kbr') setBridge(o, true); }
      if (s.t === 'kill' && ovBox(e, p.x, p.y, p.z)) { die(); return; }
      if (s.t === 'portal' && P.portalCd <= 0 && hd < 0.75 && Math.abs(p.y - s.y) < 1.2) {
        let to = s.to; if (L.hub && s.hub !== undefined && s.hub !== hubCorrect) { to = [0, 0, 1.5]; ev('toast', { text: _t("Yanlış portal! Kristale bak.") }); }
        p.set(to[0], to[1] + 0.02, to[2]); v.set(0, 0, 0); P.portalCd = 0.8; P.g = false; SFX.portal(); camSnap = true; puff(p, 8, 2, 0.4); return; }
      if (s.t === 'sweep' && p.y < s.y1 && p.y + PH > s.y0 && P.stun <= 0) {
        for (const a of s.cross ? [e.ang, e.ang + Math.PI / 2] : [e.ang]) {
          const ux = Math.cos(a), uz = -Math.sin(a), qx = p.x - s.x, qz = p.z - s.z;
          const sp = clamp(qx * ux + qz * uz, -s.len / 2, s.len / 2), cx = qx - sp * ux, cz = qz - sp * uz, dist = Math.hypot(cx, cz);
          if (dist < PR + 0.2) { let vx = -Math.sin(a) * sp * s.spd, vz = -Math.cos(a) * sp * s.spd; const vl = Math.hypot(vx, vz) || 1;
            const nx = dist > 1e-4 ? cx / dist : 1, nz = dist > 1e-4 ? cz / dist : 0; vx = Math.abs(sp) > 0.4 ? vx / vl : nx; vz = Math.abs(sp) > 0.4 ? vz / vl : nz;
            knock(vx * 7.5 + nx * 2, 6, vz * 7.5 + nz * 2); p.x += nx * (PR + 0.25 - dist); p.z += nz * (PR + 0.25 - dist); break; } } }
      if (s.t === 'pend' && P.stun <= 0) { const ps = pendState(s, t); const cy = clamp(ps.by, p.y + 0.3, p.y + PH - 0.3);
        if (Math.hypot(p.x - ps.bx, cy - ps.by, p.z - s.z) < 0.55 + PR) { const dir = Math.sign(ps.vx || (p.x - ps.bx)) || 1; knock(dir * clamp(Math.abs(ps.vx) * 1.1, 6, 12), 6.5, 0); } }
      if (s.t === 'spike' && spikeHit(s, p.x, p.y, p.z, t)) { die(_t("Dikenler acıtır.")); return; }
      if (s.t === 'laser' && laserHit(s, p.x, p.y, p.z, t)) { die(_t("Lazer seni gördü.")); return; }
    }
    if (L.rise) { riseY = spawn.y - L.rise.depth + Math.max(0, t - riseT0 - L.rise.delay) * L.rise.spd; if (p.y + 0.25 < riseY) { die(L.rise.water ? _t("Buz gibi su!") : _t("Lav seni yakaladı.")); return; } }
    if (p.y < Math.max(L.minY, spawn.y - 14)) die();
    if (L.stream) { while (L.frontZ > p.z - 70) appendEnts(L.stream());
      if (ents.length > 260) { const keep = []; for (const e of ents) { if ((e.s.z ?? 0) > p.z + 45 && (e.s.z ?? 0) > spawn.z + 12 && e !== P.gEnt) { if (e.m) world.remove(e.m); if (e.fan) world.remove(e.fan); } else keep.push(e); } ents = keep; } }
  }
  function knock(vx, vy, vz) { P.v.set(vx, vy, vz); P.stun = 0.45; P.g = false; SFX.hit(); shake = 0.25; player.an.land = 0; }
  function e_padSquash(e) { e.squash = 1; }
  function press(e) {
    const s = e.s; SFX.click();
    if (s.t === 'btn') { for (const o of ents) if (o.s.t === 'door' && o.s.id === s.id) { o.open = true; doorTimers[s.id] = s.dur; } ev('toast', { text: _t("Kapı açık! Koş!") }); }
    if (s.t === 'hint') { reveal = 0; ev('toast', { text: _t("Yolu iyi izle…") }); }
    if (s.t === 'cbtn' && !solved) {
      const need = L.simon ? simonSeq[cSeq] : cSeq;
      if (s.k === need) { cSeq++; e.cap.material.emissiveIntensity = 1.2; setTimeout(() => { if (!solved) e.cap.material.emissiveIntensity = 0.1; }, 400); if (L.simon) SFX.lamp(s.k);
        if (cSeq === (L.simon || 4)) { solved = true; SFX.key(); ev('toast', { text: _t("Doğru sıra! Köprü açıldı.") }); for (const o of ents) if (o.s.t === 'sbr') setBridge(o, true); } }
      else { cSeq = 0; SFX.bad(); ev('toast', { text: _t("Yanlış sıra, baştan!") }); for (const o of ents) if (o.s.t === 'cbtn') o.cap.material.emissiveIntensity = 0.1; }
    }
  }
  function finish() {
    finished = true; P.v.set(0, 0, 0); SFX.win(); confetti(); trail.burst(P.p, 80);
    ev('finish', { level: li, time: +runT.toFixed(3), deaths, ghost: { c: charIdx, f: rec } });
  }
  let conf = [];
  function confetti() { const cols = [0xff5a3c, 0xffd23f, 0x22c55e, 0x3b82f6, 0xff7ad9];
    for (let k = 0; k < 90; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshStandardMaterial({ color: cols[k % 5], side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 })); m.position.copy(P.p).add(new THREE.Vector3(0, 1.8, 0));
      m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 7, 5 + Math.random() * 5, (Math.random() - 0.5) * 7); m.userData.r = Math.random() * 10; world.add(m); conf.push(m); } }

  // ───────────────── görseller ─────────────────
  function visuals(dt) {
    for (const e of ents) {
      const s = e.s, m = e.m; if (!m) continue;
      switch (s.t) {
        case 'move': m.position.set(e.cx, e.cy, e.cz); break;
        case 'disc': m.rotation.y = e.ang; break;
        case 'crumble': if (e.st === 1) m.position.set(s.x + (Math.random() - 0.5) * 0.06, s.y - e.tm * 0.05, s.z + (Math.random() - 0.5) * 0.06);
          else if (e.st === 2) { m.position.y -= dt * (3 + e.tm * 14); m.rotation.x += dt * 0.6; m.visible = e.tm < 1.3; if (e.tm < dt * 1.5) puff(new THREE.Vector3(s.x, s.y + s.h / 2, s.z), 6, 2, 0.5); }
          else { m.position.set(s.x, s.y, s.z); m.rotation.set(0, 0, 0); m.visible = true; } break;
        case 'blink': { const on = phaseOn(t, s.per, s.on0, s.onD), left = phaseLeft(t, s.per, s.on0, s.onD); const op = !on ? 0.06 : left < 0.5 ? (Math.sin(t * 40) > 0 ? 0.85 : 0.3) : 0.9;
          m.material[0].opacity = op; m.material[0].emissiveIntensity = on ? 0.7 : 0.1; m.castShadow = on; break; }
        case 'sweep': m.rotation.y = e.ang; break;
        case 'pend': { const ps = pendState(s, t); e.arm.rotation.z = ps.th; break; }
        case 'spike': { const on = phaseOn(t, s.per, s.on0, s.onD), left = (((s.on0 - t) % s.per) + s.per) % s.per; const warn = !on && left < 0.4;
          const ty = on ? 0 : warn ? -0.32 : -0.6; e.spk.position.y += (ty - e.spk.position.y) * Math.min(1, dt * (on ? 30 : 10)); break; }
        case 'laser': { const on = phaseOn(t, s.per, s.on0, s.onD), left = (((s.on0 - t) % s.per) + s.per) % s.per; const warn = s.per > 0 && !on && left < 0.35;
          e.lm.opacity = on ? 0.95 : warn ? (Math.sin(t * 50) > 0 ? 0.5 : 0.05) : 0.0; e.glow.material.opacity = on ? 0.14 : 0; break; }
        case 'door': { const ty = e.open ? s.y - s.h - 0.1 : s.y; m.position.y += (ty - m.position.y) * Math.min(1, dt * 12); break; }
        case 'key': m.rotation.y += dt * 2.5; m.position.y = s.y + Math.sin(t * 3) * 0.12; break;
        case 'goal': m.rotation.y += dt * 0.8; break;
        case 'portal': e.disc.rotation.z += dt * 2; e.disc.material.opacity = 0.35 + 0.15 * Math.sin(t * 4); m.children[0].rotation.y = Math.sin(t) * 0.2; m.lookAt(cam.position.x, m.position.y, cam.position.z); break;
        case 'crystal': m.rotation.y += dt; m.position.y = s.y + 1.8 + Math.sin(t * 1.5) * 0.15; break;
        case 'box': if (s.conv) e.tex.offset.y -= s.conv[1] * dt / 2; break;
        case 'boost': e.tex.offset.y += dt * 1.5; break;
        case 'pad': if (e.squash) { e.squash = Math.max(0, e.squash - dt * 5); e.padTop.scale.y = 1 - 0.6 * Math.sin(e.squash * Math.PI); } break;
        case 'sw': { const on = s.c === parity; e.mt.opacity += ((on ? 0.92 : 0.12) - e.mt.opacity) * Math.min(1, dt * 18); e.mt.emissiveIntensity = on ? 0.25 : 0.05; m.castShadow = on; break; }
        case 'inv': { const d = Math.hypot(P.p.x - s.x, P.p.z - s.z, (P.p.y - s.y) * 0.5); const vis = clamp(1 - (d - 1.3) / 2.4, 0.03, 0.85); e.mt.opacity = vis; e.pts.material.opacity = 0.35 + 0.45 * Math.abs(Math.sin(t * 3 + s.x)); break; }
        case 'mem': { let gl = 0; if (reveal >= 0) { const shown = reveal / 0.38; if (memPath[s.row] === s.col && s.row <= shown && reveal < 7 * 0.38 + 1.4) gl = 1; } e.topMat.emissive.setHex(gl ? 0x22c55e : 0); e.topMat.emissiveIntensity = gl ? 0.9 : 0; break; }
        case 'lamp': { let lit = false; if (L.simon && !solved) { const cyc = simonSeq.length * 0.75 + 1.8, ph = t % cyc, i = Math.floor(ph / 0.75); lit = i < simonSeq.length && simonSeq[i] === s.k && (ph % 0.75) < 0.55;
            if (lit && !e.wasLit && mode === 'play' && Math.hypot(P.p.x - s.x, P.p.z - s.z) < 12) SFX.lamp(s.k); e.wasLit = lit; }
          e.bulb.material.emissiveIntensity = lit ? 3 : solved ? 0.8 : 0.05; break; }
        case 'cp': if (e.flag) { const pos = e.flag.geometry.attributes.position; for (let k = 0; k < pos.count; k++) { const x = pos.getX(k) + 0.4; pos.setZ(k, Math.sin(t * 6 + x * 6) * 0.06 * x); } pos.needsUpdate = true; } break;
        case 'wind': { const on = s.up || ((t + s.ph) % s.per) < s.onD; m.material.opacity += ((on ? 0.55 : 0) - m.material.opacity) * Math.min(1, dt * 8);
          if (e.fan) e.fan.rotation.y += dt * 12;
          const pos = m.geometry.attributes.position.array, f = s.f, fl = Math.hypot(...f), dx = f[0] / fl, dy = f[1] / fl, dz = f[2] / fl;
          e.parts.forEach((q, k) => { if (on) { q[0] += dx * dt * 0.9; q[1] += dy * dt * 0.25; q[2] += dz * dt * 0.9; } for (let j = 0; j < 3; j++) q[j] = ((q[j] % 1) + 1) % 1;
            const x = s.x + (q[0] - 0.5) * s.w, y = s.y + (q[1] - 0.5) * s.h, z = s.z + (q[2] - 0.5) * s.d, L2 = s.up ? 0.6 : 0.9; pos.set([x, y, z, x - dx * L2, y - dy * L2, z - dz * L2], k * 6); });
          m.geometry.attributes.position.needsUpdate = true; break; }
      }
    }
    if (reveal >= 0) { reveal += dt; if (reveal > 7 * 0.38 + 1.4) reveal = -1; }
    if (L && L.rise && L.riseMesh) { const y = mode === 'play' ? riseY : spawn.y - L.rise.depth; L.riseMesh.position.y = y; const mp = L.riseMesh.material.map || L.riseMesh.material.normalMap; if (mp) { mp.offset.x += dt * 0.01; mp.offset.y += dt * 0.02; }
      if (L.riseLight) L.riseLight.position.set(P.p.x, y + 1.5, P.p.z); }
    for (let k = conf.length - 1; k >= 0; k--) { const c = conf[k]; c.userData.v.y -= 9 * dt; c.userData.v.multiplyScalar(0.99); c.position.addScaledVector(c.userData.v, dt); c.rotation.x += c.userData.r * dt; c.rotation.z += dt * 4; if (c.position.y < P.p.y - 6) { world.remove(c); conf.splice(k, 1); } }
    for (let k = dust.length - 1; k >= 0; k--) { const d = dust[k], u = d.userData; u.age += dt; d.position.addScaledVector(u.v, dt); u.v.multiplyScalar(0.94); d.scale.setScalar(u.size * (1 + u.age * 2)); d.material.opacity = 0.55 * (1 - u.age / u.life); if (u.age > u.life) { world.remove(d); dust.splice(k, 1); } }
  }

  // ───────────────── kamera ve döngü ─────────────────
  const camT = new THREE.Vector3(); let camSnap = true, acc = 0, menuAng = 0, last = performance.now(), fovK = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = Math.max(last, now);
    if (mode === 'play' && !paused) {
      acc += dt; while (acc >= DT) { step(DT); acc -= DT; if (finished) { acc = 0; break; } }
    } else if (mode === 'menu') { menuAng += dt * 0.2; t += dt; stepEnts(dt); }
    // oyuncu animasyonu
    const sp = Math.hypot(P.v.x, P.v.z), local = (P.windX || 0);
    let df = P.face - player.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df));
    player.root.rotation.y += df * Math.min(1, dt * 12); P.turn = P.turn + (df * 4 - P.turn) * Math.min(1, dt * 6);
    player.root.position.copy(P.p);
    if (mode !== 'play' || paused) player.an.update(dt, { speed: 0, g: true, vy: 0, win: mode === 'menu' && false, turn: 0, slide: 0 });
    else player.an.update(dt, { speed: P.g ? sp : sp, g: P.g, vy: P.v.y, hit: P.stun > 0, win: finished, turn: P.turn, slide: P.g && P.gEnt && P.gEnt.s.ice && sp > 2 && Math.abs(df) > 0.4 ? 1 : (P.g && P.gEnt && P.gEnt.s.ice ? 0.4 : 0), wind: local * Math.cos(player.root.rotation.y) });
    if (P.stun > 0 && mode === 'play') player.root.rotation.y += dt * 10;
    clock += dt; if (player.tick) player.tick(clock);
    trail.update(dt, P.p, mode === 'play' && !paused ? sp : 0);
    // hayalet
    if (ghostChar && ghost) { const f = ghost.f, n = Math.floor(f.length / 5); const i = Math.min(n - 1, runT / 0.05), a = Math.floor(i), b = Math.min(n - 1, a + 1), k = i - a;
      ghostChar.root.visible = started && mode === 'play' && n > 1;
      if (n > 1) { const gx = f[a * 5] + (f[b * 5] - f[a * 5]) * k, gy = f[a * 5 + 1] + (f[b * 5 + 1] - f[a * 5 + 1]) * k, gz = f[a * 5 + 2] + (f[b * 5 + 2] - f[a * 5 + 2]) * k;
        const gsp = Math.hypot(f[b * 5] - f[a * 5], f[b * 5 + 2] - f[a * 5 + 2]) / 0.05, gvy = (f[b * 5 + 1] - f[a * 5 + 1]) / 0.05;
        ghostChar.root.position.set(gx, gy, gz); ghostChar.root.rotation.y = f[a * 5 + 3]; if (ghostChar.tick) ghostChar.tick(clock); ghostChar.an.update(dt, { speed: gsp, g: !!f[a * 5 + 4], vy: gvy, turn: 0, slide: 0, win: a >= n - 1 }); } }
    visuals(dt); updRemotes(dt);
    // kamera
    const target = P.p.clone().add(new THREE.Vector3(0, 1.35, 0));
    if (mode === 'play') target.add(new THREE.Vector3(P.v.x * 0.08, 0, P.v.z * 0.08));
    if (camSnap) { camT.copy(target); camSnap = false; } else camT.lerp(target, 1 - Math.exp(-(mode === 'play' ? 9 : 3) * dt));
    const base = innerWidth < innerHeight ? 68 : 55;
    // menü: karakter, arayüzün boş bıraktığı alana sığacak uzaklıkta durur (fit = karakterin ekran yüksekliğine oranı)
    const fitD = view.fit > 0 ? clamp(2 / (view.fit * 2 * Math.tan(base * Math.PI / 360)), 2.2, 9) : (closeup ? 2.9 : 4.2);
    menuDist = menuDist ? menuDist + (fitD - menuDist) * Math.min(1, dt * 6) : fitD;
    const yw = mode === 'menu' ? menuAng : input.yaw, pt = mode === 'menu' ? (closeup ? 0.12 : 0.28) : input.pitch, dist = mode === 'menu' ? menuDist : 6.8;
    cam.position.set(camT.x + Math.sin(yw) * Math.cos(pt) * dist, camT.y + Math.sin(pt) * dist, camT.z + Math.cos(yw) * Math.cos(pt) * dist);
    if (shake > 0) { shake = Math.max(0, shake - dt); cam.position.x += (Math.random() - 0.5) * shake * 0.5; cam.position.y += (Math.random() - 0.5) * shake * 0.5; }
    cam.lookAt(mode === 'menu' ? camT.clone().add(new THREE.Vector3(0, closeup ? -0.45 : -0.25, 0)) : camT);
    fovK += ((P.boostT > 0 ? 1 : clamp((sp - 7) / 6, 0, 1)) - fovK) * Math.min(1, dt * 4);
    cam.fov = base + fovK * 10;
    // menüde görüntü, panelin kapatmadığı alanın ortasına kaydırılır
    if (mode === 'menu') { const k = Math.min(1, dt * 6); view.cx += (view.x - view.cx) * k; view.cy += (view.y - view.cy) * k; }
    if (mode === 'menu' && (Math.abs(view.cx) > 0.5 || Math.abs(view.cy) > 0.5)) cam.setViewOffset(innerWidth, innerHeight, -view.cx, -view.cy, innerWidth, innerHeight);
    else { if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    env.follow(P.p, dt);
    env.render(); requestAnimationFrame(frame);
    onFrameCb && onFrameCb();
  }
  let onFrameCb = null;
  // ── çevrim içi rakipler
  const remotes = new Map();
  function nameTag(text, col) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.font = "700 30px system-ui, sans-serif"; const w = Math.min(244, g.measureText(text).width + 28);
    g.fillStyle = 'rgba(8,12,20,0.72)'; g.beginPath(); g.roundRect((256 - w) / 2, 8, w, 46, 23); g.fill();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 32);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.set(1.6, 0.4, 1); sp.position.y = 2.15; sp.renderOrder = 10; return sp;
  }
  function setRemotes(list) {
    const seen = new Set();
    for (const r of list) {
      seen.add(r.id); let o = remotes.get(r.id);
      if (!o || o.ch !== r.ch) {
        if (o) { scene.remove(o.c.root); if (o.trail) o.trail.dispose(); }
        const c = buildChar(r.ch); c.an = new Animator(c, ROSTER[charIndex(r.ch)].style);
        c.root.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.75; } });
        o = { c, ch: r.ch, pos: new THREE.Vector3(r.x, r.y, r.z), tgt: new THREE.Vector3(r.x, r.y, r.z), f: r.f || 0, g: 1, vy: 0, sp: 0, name: '' };
        scene.add(c.root); remotes.set(r.id, o);
      }
      if ((r.fx | 0) && !o.trail) o.trail = new Trail(scene, 120);
      if (o.trail) o.trail.set(r.fx | 0);
      if (o.name !== r.name) { if (o.tag) o.c.root.remove(o.tag); o.tag = nameTag(r.name || _t('Oyuncu'), r.done ? '#ffc83d' : '#ffffff'); o.c.root.add(o.tag); o.name = r.name; }
      const nt = new THREE.Vector3(+r.x || 0, +r.y || 0, +r.z || 0); o.sp = Math.min(20, nt.distanceTo(o.tgt) * 10); o.tgt.copy(nt); o.f = +r.f || 0; o.g = r.g; o.vy = +r.vy || 0; o.done = r.done;
    }
    for (const [id, o] of remotes) if (!seen.has(id)) { scene.remove(o.c.root); if (o.trail) o.trail.dispose(); remotes.delete(id); }
  }
  function updRemotes(dt) {
    for (const o of remotes.values()) {
      const d = o.pos.distanceTo(o.tgt); if (d > 6) o.pos.copy(o.tgt); else o.pos.lerp(o.tgt, 1 - Math.exp(-dt * 12));
      o.c.root.position.copy(o.pos); let df = o.f - o.c.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); o.c.root.rotation.y += df * Math.min(1, dt * 10);
      if (o.c.tick) o.c.tick(clock); if (o.trail) o.trail.update(dt, o.pos, o.sp);
      o.c.an.update(dt, { speed: o.g ? Math.min(7, o.sp) : o.sp, g: !!o.g, vy: o.vy, turn: 0, slide: 0, win: !!o.done });
    }
  }
  function size() { const w = innerWidth, h = innerHeight; env.resize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();

  let closeup = false, menuDist = 0; const view = { x: 0, y: 0, cx: 0, cy: 0, fit: 0 };
  function setFx(i) { trail.set(i); }
  function setChar(i) { if (player.root.parent) player.root.parent.remove(player.root); charIdx = charIndex(i); player = getCh(charIdx); scene.add(player.root); player.root.position.copy(P.p); }
  build(0); requestAnimationFrame(frame);

  return {
    LEVELS, input, setFx, setCloseup(on) { closeup = !!on; }, setView(x, y, fit) { view.x = +x || 0; view.y = +y || 0; view.fit = +fit || 0; }, P, solidNow, hazardAt, step, jumpPress, jumpRelease, ac, ambience,
    load(i) { build(i); },
    play(i, opts = {}) { raceAt = opts.raceAt || 0; build(i); mode = 'play'; paused = false; input.yaw = 0; input.pitch = 0.38; P.face = Math.PI; player.root.rotation.y = Math.PI; acc = 0; last = performance.now(); ambience(L.w); },
    menu(i) { raceAt = 0; setRemotes([]); build(i ?? li); mode = 'menu'; paused = false; P.face = 0; player.root.rotation.y = 0; },
    pause(b) { paused = b; last = performance.now(); },
    restart() { resetLevel(true); paused = false; mode = 'play'; last = performance.now(); },
    setChar, setGhost(g) { ghost = g; }, setRemotes, raceLeft() { return raceAt ? (raceAt - performance.now()) / 1000 : 0; }, get vel() { return P.v; }, setQuality(q) { env.setQuality(q); size(); }, setSound(on) { soundOn = !!on; if (master) master.gain.value = soundOn ? 1 : 0; },
    onFrame(cb) { onFrameCb = cb; },
    get li() { return li; }, get spawnPos() { return spawn; }, get progress() { return Math.max(0, -P.p.z); }, get L() { return L; }, get t() { return t; }, get runT() { return runT; }, get deaths() { return deaths; }, get finished() { return finished; }, get started() { return started; },
    get mode() { return mode; }, get paused() { return paused; }, get charIdx() { return charIdx; }, get ents() { return ents; }, get parity() { return parity; },
    get memPath() { return memPath; }, get shadowReal() { return shadowReal; }, get simonSeq() { return simonSeq; }, get hubCorrect() { return hubCorrect; }, get riseY() { return riseY; }, get lastDeath() { return lastDeath; },
    extraText() {
      if (L.ents.some(s => s.t === 'key')) return hasKey ? _t("Anahtar: var") : _t("Anahtar: yok");
      const dk = Object.keys(doorTimers).find(k => doorTimers[k] > 0); if (dk) return _t("Kapı ") + (LANG === 'tr' ? doorTimers[dk].toFixed(1).replace('.', ',') : doorTimers[dk].toFixed(1)) + _t(" sn");
      if (L.simon) return solved ? _t("Köprü açık") : _t("Sıra ") + cSeq + '/' + L.simon;
      if (L.ents.some(s => s.t === 'cbtn')) return solved ? _t("Köprü açık") : _t("Sıra ") + cSeq + '/4';
      if (L.ents.some(s => s.t === 'sw')) return parity ? _t("Mavi bloklar katı") : _t("Kırmızı bloklar katı");
      return '';
    },
  };
}
