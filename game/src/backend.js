// Çevrimiçi altyapı seçimi:
//  1) claude.ai içinde açıldıysa: window.claude (db, user, room)
//  2) config.js'de Firebase ayarı varsa: Firebase (anonim giriş, Firestore, Realtime Database)
//  3) hiçbiri yoksa: çevrimdışı (rekorlar yalnız cihazda)
// Firebase uyarlayıcısı, oyunun kullandığı arayüzün aynısını sunar; böylece main.js iki altyapıda da değişmeden çalışır.
import { CONFIG } from './config.js';
const FB_CFG = (__TEST__ && window.__fbcfg) || CONFIG.firebase; // test derlemesinde sahte Firebase ile denenebilir

const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s); });

let fbPromise = null;
function firebase() {
  if (!fbPromise) fbPromise = (async () => {
    if (!window.KPFB) await loadScript('kpfb.js');
    const F = window.KPFB, app = F.initializeApp(FB_CFG), auth = F.getAuth(app);
    const uid = await new Promise((res, rej) => {
      const off = F.onAuthStateChanged(auth, u => { if (u) { off(); res(u.uid); } });
      F.signInAnonymously(auth).catch(rej);
    });
    return { F, app, uid, fs: F.getFirestore(app), rt: FB_CFG.databaseURL ? F.getDatabase(app) : null };
  })();
  return fbPromise;
}

const wrapDoc = (F, d) => ({ id: d.id, data: () => d.data() });

function fbDb({ F, fs }) {
  return {
    collection(name) {
      let n = 500;
      const api = {
        limit(k) { n = k; return api; },
        onSnapshot(cb, err) {
          return F.onSnapshot(F.query(F.collection(fs, name), F.limit(n)), s => cb({ docs: s.docs.map(d => wrapDoc(F, d)) }), e => err && err(e));
        },
      };
      return api;
    },
    doc(path) {
      const r = F.doc(fs, path);
      return {
        set: v => F.setDoc(r, v),
        get: async () => { const d = await F.getDoc(r); return { exists: d.exists(), data: () => d.data() }; },
        delete: () => F.deleteDoc(r),
      };
    },
  };
}

function fbUser({ F, fs, uid }) {
  const cache = {};
  return {
    id: async () => uid,
    async profiles(ids) {
      const out = {};
      await Promise.all(ids.map(async id => {
        if (!(id in cache)) { try { const d = await F.getDoc(F.doc(fs, 'profiles/' + id)); cache[id] = d.exists() ? { name: String(d.data().name || '').slice(0, 16) } : null; } catch { cache[id] = null; } }
        if (cache[id]) out[id] = cache[id];
      }));
      return out;
    },
    async setName(name) { cache[uid] = { name }; await F.setDoc(F.doc(fs, 'profiles/' + uid), { name: String(name).slice(0, 16), at: Date.now() }); },
  };
}

// Online yarış odası: rooms/main/<peer> altında her sekme kendi varlık kaydını tutar, bağlantı kopunca silinir.
function fbRoom({ F, rt, uid }) {
  const base = F.ref(rt, 'rooms/main');
  const me = F.push(base); const myPeer = me.key;
  let peers = [], mine = {}, cbs = [];
  F.onDisconnect(me).remove();
  F.set(me, { by: uid, at: F.serverTimestamp(), p: {} });
  F.onValue(base, s => {
    const v = s.val() || {}, now = Date.now();
    peers = Object.entries(v).filter(([, x]) => x && x.by).map(([peer, x]) => ({
      peer, by: x.by, kind: 'viewer', isMe: peer === myPeer, sameTab: peer === myPeer,
      presence: peer === myPeer ? mine : (x.p || {}),
    }));
    cbs.forEach(([ok]) => ok({ peers, at: now }));
  }, e => cbs.forEach(([, err]) => err && err(e)));
  return {
    peers: () => peers,
    onPeers(ok, err) { cbs.push([ok, err]); if (peers.length) ok({ peers }); return () => { cbs = cbs.filter(c => c[0] !== ok); }; },
    async presence(p) { mine = Object.assign({}, mine, p); for (const k in mine) if (mine[k] == null) delete mine[k]; await F.set(me, { by: uid, at: F.serverTimestamp(), p: JSON.parse(JSON.stringify(mine)) }); },
    leave: () => F.remove(me),
  };
}

export const backend = {
  kind: 'none',
  async use(cap) {
    const cl = window.claude;
    if (cl && cl.use) { this.kind = 'claude'; return cl.use(cap); }
    if (!FB_CFG || !FB_CFG.apiKey) return null;
    this.kind = 'firebase';
    const fb = await firebase();
    if (cap === 'db') return fbDb(fb);
    if (cap === 'user') return fbUser(fb);
    if (cap === 'room') return fb.rt ? fbRoom(fb) : null;
    return null;
  },
};
