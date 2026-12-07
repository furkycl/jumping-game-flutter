// Platform hizmetleri: reklam, satın alma, titreşim, paylaşım.
// Uygulamada (iOS/Android) Flutter kabuğu KPHost kanalı üzerinden yanıtlar; tarayıcıda AdSense H5 Games kullanılır.
import { CONFIG } from './config.js';

const HOST = typeof window.KPHost !== 'undefined' && window.KPHost && typeof window.KPHost.postMessage === 'function';
const pending = new Map();
let seq = 0;
const listeners = new Set();

// Flutter → JS
window.KPNative = {
  resolve(id, result) { const p = pending.get(id); if (p) { pending.delete(id); p(result); } },
  state(s) { Object.assign(platform.state, typeof s === 'string' ? JSON.parse(s) : s); listeners.forEach(f => f(platform.state)); },
};
function call(type, data = {}, timeoutMs = 60000) {
  if (!HOST) return Promise.resolve(null);
  return new Promise(res => {
    const id = ++seq; pending.set(id, res);
    try { window.KPHost.postMessage(JSON.stringify({ id, type, ...data })); } catch { pending.delete(id); res(null); }
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); res(null); } }, timeoutMs);
  });
}
const send = (type, data = {}) => { if (HOST) try { window.KPHost.postMessage(JSON.stringify({ type, ...data })); } catch {} };

// ── Web reklamları: AdSense H5 Games (adBreak). Yayıncı kimliği yoksa reklam gösterilmez.
let webAdsReady = false;
function loadWebAds() {
  if (HOST || !CONFIG.adsenseClient || webAdsReady || window.claude) return; // claude.ai önizlemesinde reklam yok
  const s = document.createElement('script'); s.async = true;
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CONFIG.adsenseClient);
  s.setAttribute('data-ad-client', CONFIG.adsenseClient); s.setAttribute('data-ad-frequency-hint', '120s');
  if (CONFIG.adsenseTest) s.setAttribute('data-adbreak-test', 'on');
  s.crossOrigin = 'anonymous'; document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  webAdsReady = true;
}

// Geçiş reklamı sıklık sınırı: en az 3 bitiriş ve 120 sn arayla, oyun sırasında asla.
let completions = 0, lastAdAt = Date.now();

export const platform = {
  isApp: HOST,
  state: { noAds: false, price: '', canBuy: false, adsReady: false, premium: false, premiumPrice: '', canSub: false },
  onState(f) { listeners.add(f); return () => listeners.delete(f); },
  init() { loadWebAds(); send('ready'); },
  get adsEnabled() { return !this.state.noAds && (HOST || !!CONFIG.adsenseClient); },
  // Bölüm sonu: uygunsa geçiş reklamı göster. Her zaman çözülür.
  async betweenLevels() {
    completions++;
    if (!this.adsEnabled || completions < 3 || Date.now() - lastAdAt < 120000) return;
    completions = 0; lastAdAt = Date.now();
    if (HOST) { await call('interstitial'); return; }
    await new Promise(res => { if (!window.adBreak) return res(); window.adBreak({ type: 'next', name: 'level_complete', afterAd: res, adBreakDone: res }); setTimeout(res, 15000); });
  },
  // Ödüllü reklam: oyuncu izlerse true. Reklam yoksa false.
  async rewarded(name) {
    if (HOST) return !!(await call('rewarded', { name }, 120000));
    if (!window.adBreak || !CONFIG.adsenseClient) return false;
    return new Promise(res => {
      let given = false, offered = false;
      window.adBreak({ type: 'reward', name, beforeReward: show => { offered = true; show(); }, adViewed: () => { given = true; }, adDismissed: () => {}, adBreakDone: () => res(given) });
      setTimeout(() => { if (!offered) res(false); }, 8000);
    });
  },
  rewardedAvailable() { return HOST ? !!this.state.adsReady : !!(CONFIG.adsenseClient && window.adBreak); },
  banner(show) { if (HOST) send('banner', { show: !!show && !this.state.noAds }); },
  buyNoAds() { return call('buyNoAds', {}, 180000); },
  buyPremium() { return call('buyPremium', {}, 180000); },
  restore() { return call('restore', {}, 60000); },
  privacyOptions() { return call('privacyOptions'); },
  haptic(kind = 'light') { if (localStorage.getItem('kp2_hap') === 'false') return; if (HOST) send('haptic', { kind }); else try { navigator.vibrate && navigator.vibrate(kind === 'heavy' ? 30 : 12); } catch {} },
  share(text) { if (HOST) { send('share', { text }); return Promise.resolve(true); } if (navigator.share) return navigator.share({ text }).then(() => true, () => false); return navigator.clipboard.writeText(text).then(() => 'copied', () => false); },
  exit() { send('exit'); },
  deleteData() { return call('deleteData'); },
};
