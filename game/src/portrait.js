// Karakter portreleri: Premium ekranında oyuncu ne alacağını görsün diye her karakterin küçük bir resmi.
// Ayrı, küçük bir WebGL bağlamında bir kez çizilir, sonra kapatılır; oyunun kendi çizimini etkilemez.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Animator } from './anim.js';
import { ROSTER, buildChar } from './roster.js';

const cache = new Map();

export async function portraits(ids, w = 240, h = 300) {
  const todo = ids.filter(i => !cache.has(i));
  if (todo.length) {
    let R;
    try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return ids.map(i => cache.get(i) || ''); }
    R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.setSize(w, h, false);
    R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a2a40, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc8f0, 1.4); rim.position.set(-3, 2, -2); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(26, w / h, 0.1, 50); cam.position.set(0.9, 1.25, 4.1); cam.lookAt(0, 0.92, 0);
    for (const i of todo) {
      await new Promise(r => setTimeout(r, 0)); // arayüz donmasın
      const c = buildChar(i); c.an = new Animator(c, ROSTER[i].style);
      for (let k = 0; k < 40; k++) c.an.update(1 / 60, { speed: 0, g: true, vy: 0, turn: 0, slide: 0, win: false });
      if (c.tick) c.tick(0.6);
      c.root.rotation.y = 0.35; scene.add(c.root);
      R.render(scene, cam); cache.set(i, R.domElement.toDataURL('image/png'));
      scene.remove(c.root);
      c.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    pm.dispose(); R.dispose(); R.forceContextLoss();
  }
  return ids.map(i => cache.get(i) || '');
}
