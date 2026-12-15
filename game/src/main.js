// Arayüz: menü, HUD, sonuç, skor tablosu (web) + Flutter köprüsü (window.KPHost / window.KP)
import { _t, _tf, LANG, setLang, translateDom } from './i18n.js';
import { createGame, LEVELS } from './engine.js';
import { makeDaily, makeEndless, dayKey } from './tracks.js';
import { WORLDS } from './world.js';
import { platform } from './platform.js';
import { CONFIG } from './config.js';
import { PRIVACY, TERMS } from './legal.js';
import { backend } from './backend.js';
import { ROSTER, CHAR_COUNT, charIndex, isPremiumChar } from './roster.js';
import { FX, fxIndex } from './fx.js';
import { portraits } from './portrait.js';
import { cleanName, nameKey } from './moderation.js';
import { sha256hex } from './sha256.js';
translateDom();

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const fmt = s => { const v = Math.max(0, s).toFixed(2); return LANG === 'tr' ? v.replace('.', ',') : v; };
const store = { get(k, d) { try { const v = localStorage.getItem('kp2_' + k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kp2_' + k, JSON.stringify(v)); } catch {} } };
// Premium dünyası (Altın Tapınak) uzun parkurlardan sonra gelir; yalnız Premium üyeler oynar ama herkes önizleyebilir.
const P0 = LEVELS.findIndex(l => l.premium), TRACK_END = P0 < 0 ? LEVELS.length : P0;
const isPremLevel = i => !!(LEVELS[i] && LEVELS[i].premium);
const GROUPS = [...WORLDS.slice(0, 3).map((w, i) => ({ name: w.name, from: i * 10, to: i * 10 + 10 })), { name: _t("Uzun Parkurlar"), from: 30, to: TRACK_END },
  ...(P0 < 0 ? [] : [{ name: WORLDS[LEVELS[P0].w].name, from: P0, to: LEVELS.length, prem: 1 }])];
const groupOf = i => Math.max(0, GROUPS.findIndex(g => i >= g.from && i < g.to));
const coarse = matchMedia('(pointer:coarse)').matches;
document.documentElement.classList.toggle('app', platform.isApp);

const best = store.get('best', {}), ghosts = store.get('ghosts', {});
let quality = store.get('q', coarse ? 1 : 2), ghostOn = store.get('ghost', true), charIdx = store.get('char', 0), selLevel = Math.min(store.get('sel', 0), LEVELS.length - 1), selWorld = groupOf(selLevel);
let soundOn = store.get('snd', true), hapOn = store.get('hap', true), skipped = store.get('skip', {});
// Rekor hayaleti (Premium): her bölümün dünya rekorunu koşan oyuncunun hayaleti. Rekorları herkes yükler, görmek Premium'a özel.
let wrOn = store.get('wr', true); const wrCache = {};
const encGhost = f => f.map(v => Math.round(v * 100) / 100).join(',');
const decGhost = s => String(s || '').split(',').map(Number);
async function getWr(i, fresh) {
  if (!fresh && i in wrCache) return wrCache[i]; if (!db) return null;
  try { const d = await db.doc('wr/' + i).get(); const v = d.exists ? d.data() : null; wrCache[i] = v && typeof v.f === 'string' ? v : null; } catch { if (!(i in wrCache)) return null; }
  return wrCache[i];
}
function prefetchWr(i) { if (isPremium() && wrOn && !(i in wrCache)) getWr(i); }
// Oyuna girerken hangi hayalet koşacak: Premium ve rekor hayaleti açıksa dünya rekoru (varsa), yoksa kendi rekorun.
function ghostFor(i) {
  if (isPremium() && wrOn) { const w = wrCache[i]; if (w && w.by !== me && !(best[i] != null && best[i] <= w.t)) return { c: +w.c || 0, f: decGhost(w.f), wr: 1 }; }
  return ghostOn ? ghosts[i] : null;
}
function showWrTip(i, gh) { const w = wrCache[i]; if (gh && gh.wr && w) setTimeout(() => tip(_tf("Rekor hayaleti: {0} sn · {1}", fmt(w.t), cleanName(w.n) || _t('Oyuncu'))), 900); }
async function submitWr(i, time, ghost) {
  if (!db || !me || !writeOk || !ghost || !ghost.f || ghost.f.length < 10) return;
  const cur = await getWr(i, true); if (cur && cur.t <= time) return;
  const d = { t: time, by: me, c: +ghost.c || 0, f: encGhost(ghost.f), n: String(store.get('name', '') || '').slice(0, 16), at: Date.now() };
  if (d.f.length > 290000) return;
  try { await db.doc('wr/' + i).set(d); wrCache[i] = d; } catch {}
}
// Premium: her gün bir bölüm atlama hakkı
const premSkipLeft = () => store.get('pskip', '') !== dayKey();
const DOTS = ROSTER.map(r => r.dot);
// Premium: uygulamada abonelikle açılır. claude.ai önizlemesinde Premium ekranından denemek için açılabilir.
const PREVIEW = !!window.claude;
let previewUnlocked = false;
const isPremium = () => !!platform.state.premium || previewUnlocked;
// Karakter ekranında bakılan, henüz seçilmemiş karakter ve efekt. Kilitli olanlara da bakılabilir (satın almadan önce
// ne alacağını görsün) ama oyuna hep kayıtlı seçimle (charIdx / usableFx) girilir.
let look = null;
let fxIdx = fxIndex(store.get('fx', 0));
const usableChar = i => (isPremiumChar(i) && !isPremium() ? 0 : charIndex(i));
const usableFx = () => (isPremium() ? fxIdx : 0);
const lockedChar = i => isPremiumChar(i) && !isPremium(), lockedFx = i => i > 0 && !isPremium();
const ic = (n, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// Portreler arka planda çizilir; hazır olunca [data-p] taşıyan her kutuya yerleşir (kutunun yeri baştan ayrılmıştır, düzen kaymaz).
function paintPortraits(root = document) {
  const els = [...root.querySelectorAll('[data-p]')].filter(el => !el.classList.contains('ok')); if (!els.length) return;
  const ids = [...new Set(els.map(el => +el.dataset.p))];
  portraits(ids).then(urls => { for (const el of els) { const u = urls[ids.indexOf(+el.dataset.p)]; if (u && el.isConnected) { el.style.setProperty('--p', `url("${u}")`); el.classList.add('ok'); } } }).catch(() => {});
}
const MED = [[_t("Altın"), 'var(--gold)'], [_t("Gümüş"), 'var(--silver)'], [_t('Bronz'), 'var(--bronze)'], [_t("Madalyasız"), 'transparent']];
const medalOf = (i, s) => s == null ? -1 : s <= LEVELS[i].medals[0] ? 0 : s <= LEVELS[i].medals[1] ? 1 : s <= LEVELS[i].medals[2] ? 2 : 3;

let toastT = 0, tipT = 0;
const toast = m => { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1700); };
const tip = m => { const el = $('tip'); el.textContent = m; el.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => el.style.opacity = 0, 8000); };

const G = createGame({ canvas: $('c'), quality, coarse, onEvent });
charIdx = usableChar(charIdx); G.setChar(charIdx); G.setFx(usableFx()); G.setSound(soundOn);
if (__TEST__) { window.__kp = G; window.__mk = { makeDaily, makeEndless }; } // yalnız test derlemesinde

function onEvent(e) {
  if (e.type === 'toast') toast(e.text);
  else if (e.type === 'tip') tip(e.text);
  else if (e.type === 'deaths') { $('dn').textContent = e.n; if (e.n) { const d = $('deaths'); d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); } }
  else if (e.type === 'death') { platform.haptic('heavy'); if (MODE === 'endless') onEndlessDeath(e.n); }
  else if (e.type === 'finish') { platform.haptic('success'); onFinish(e); }
}
G.onFrame(() => {
  if (RACE.on) raceFrame();
  if (G.mode !== 'play') return;
  $('time').textContent = fmt(G.runT); if (MODE === 'endless') { ENDLESS.max = Math.max(ENDLESS.max, G.progress); } const x = RACE.on ? RACE.hud : MODE === 'endless' ? _tf("{0} m · Can {1}", Math.floor(ENDLESS.max), Math.max(0, ENDLESS.lives - G.deaths)) : G.extraText(); const ex = $('extra'); ex.hidden = !x; ex.textContent = x;
});

// ───────── menü
function unlocked(i) { if (isPremLevel(i)) return isPremium() && (i === P0 || best[i - 1] != null || !!skipped[i - 1]);
  return i === 0 || i >= 30 || best[i - 1] != null || !!skipped[i - 1]; }
// Premium'a ait, üye olmadığı için kilitli bölüm: görülebilir, oynanamaz (dokununca Premium ekranı açılır)
const premLocked = i => isPremLevel(i) && !isPremium();
function renderMenu() {
  const av = $('charAv'); if (+av.dataset.p !== charIdx) { av.dataset.p = charIdx; av.classList.remove('ok'); av.style.removeProperty('--p'); av.style.setProperty('--c', DOTS[charIdx]); }
  $('charName').textContent = ROSTER[charIdx].ad; $('charBtn').setAttribute('aria-label', _tf("Karakter: {0}. Değiştir", ROSTER[charIdx].ad)); paintPortraits($('menu'));
  document.documentElement.classList.toggle('ads', platform.isApp && !platform.state.noAds && !platform.state.premium);
  $('premBtn').hidden = !!platform.state.premium;
  $('worlds').innerHTML = GROUPS.map((w, i) => `<button class="opt${w.prem ? ' prw' : ''}" data-w="${i}" aria-pressed="${i === selWorld}">${w.prem ? ic('crown', 'fill crn') : i < 3 ? (i + 1) + '. ' : ''}${esc(w.name)}</button>`).join('');
  const G1 = GROUPS[selWorld]; $('premWorldNote').hidden = !(G1.prem && !isPremium());
  const lv = []; const G0 = GROUPS[selWorld]; for (let i = G0.from; i < G0.to; i++) { const L = LEVELS[i], md = medalOf(i, best[i]);
    const pl = premLocked(i);
    lv.push(`<button data-l="${i}" class="${i === selLevel ? 'sel' : ''}${pl ? ' pl' : ''}" ${unlocked(i) || pl ? '' : 'disabled'} aria-label="${_t('Bölüm')} ${i + 1}: ${esc(L.name)}${pl ? ', Premium' : unlocked(i) ? '' : ', ' + _t('kilitli')}" title="${esc(L.name)}">${L.brain ? _t("<span class=\"br\">bulmaca</span>") : L.track ? `<span class="br">${L.len} m</span>` : ''}${md >= 0 && md < 3 ? `<span class="m" style="background:${MED[md][1]}"></span>` : ''}<span class="n">${i + 1}</span><span class="t">${best[i] != null ? fmt(best[i]) + _t(" sn") : unlocked(i) || pl ? esc(L.name) : ic('lock')}</span>${pl ? `<span class="pcr">${ic('crown', 'fill')}</span>` : ''}</button>`); }
  $('lvls').innerHTML = lv.join('');
  $('qual').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === quality));
  $('sLang').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
  const done = LEVELS.filter((_, i) => best[i] != null).length, all = LEVELS.length;
  $('totalLine').textContent = done === all ? _t("Toplam: ") + fmt(LEVELS.reduce((a, _, i) => a + best[i], 0)) + _t(" sn") : _tf("{0}/{1} bölüm tamamlandı", done, all);
  const started = Object.keys(best).length > 0;
  $('playT').textContent = premLocked(selLevel) ? _t("Premium ile aç") : started ? _t("Devam et") : _t("Oyna"); $('playL').textContent = $('lvPlayL').textContent = _tf("Bölüm {0}: {1}", selLevel + 1, LEVELS[selLevel].name);
  $('lvPlayT').textContent = premLocked(selLevel) ? _t("Premium ile aç") : _t("Oyna");
  const today = dailyBest && dailyBest.d === dayKey() ? dailyBest.t : null;
  $('dailyLine').textContent = today != null ? _tf("Bugünkü süren {0} sn", fmt(today)) : _t("Bugünün parkuru hazır");
  $('endlessLine').textContent = endlessBest ? _t("Rekorun ") + endlessBest + ' m' : _t("3 canla en uzağa");
  onlineLine();
  $('shopBtn').hidden = !(platform.isApp && platform.state.canBuy && !platform.state.noAds);
}
function onlineLine() { const n = lobbyPeers().length; $('onlineLine').textContent = n ? _tf("{0} oyuncu lobide", n) : _t("İlk bitiren kazanır"); }

// ───────── karakter ekranı: canlı 3B karakter, portre kartları, ışıltı efektleri, tek ana düğme
function buildChr() {
  $('chars').innerHTML = ROSTER.map((r, i) => { const lk = lockedChar(i);
    return `<button class="pc" data-c="${i}" style="--c:${DOTS[i]}" aria-label="${esc(r.ad)}${r.premium ? ', Premium' : ''}${lk ? ', ' + _t('kilitli') : ''}${i === charIdx ? ', ' + _t('seçili') : ''}"><span class="pimg" data-p="${i}"></span><span class="pcn">${esc(r.ad)}</span>${r.premium ? `<span class="pcb">${ic(lk ? 'lock' : 'crown')}</span>` : ''}${i === charIdx ? `<span class="pcb own">${ic('check')}</span>` : ''}</button>`; }).join('');
  $('fxRow').innerHTML = FX.map((f, i) => `<button class="opt" data-f="${i}" aria-label="${esc(f.ad)}${lockedFx(i) ? ', Premium, ' + _t('kilitli') : ''}${i === usableFx() ? ', ' + _t('seçili') : ''}">${i === usableFx() ? ic('check', 'eq') : lockedFx(i) ? ic('lock', 'lk') : ''}${esc(f.ad)}</button>`).join('');
  paintPortraits($('chr')); syncChr();
}
function syncChr() {
  const { c, f } = look, R = ROSTER[c], lc = lockedChar(c), lf = lockedFx(f), same = c === charIdx && f === usableFx();
  $('chrName').textContent = R.ad; $('chrDesc').textContent = R.not;
  $('chrBadge').innerHTML = R.premium ? `<span class="badge gold">${ic(lc ? 'lock' : 'crown')}Premium</span>` : `<span class="badge">${_t('Ücretsiz')}</span>`;
  $('chars').querySelectorAll('button').forEach(b => { const on = +b.dataset.c === c; b.setAttribute('aria-pressed', on); if (on && cur === 'chr') b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  $('fxRow').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === f));
  $('chrNote').textContent = lc ? _t("Bu karakter Premium'a özel. Burada deneyebilirsin, oyunda kullanmak için Premium gerekir.") : lf ? _t("Bu efekt Premium'a özel. Burada deneyebilirsin, oyunda kullanmak için Premium gerekir.") : '';
  const act = $('chrAct'); act.className = 'btn big ' + (lc || lf ? 'gold' : 'pri'); act.disabled = !(lc || lf) && same;
  act.innerHTML = lc || lf ? ic('crown', 'fill') + _t("Premium'a geç") : same ? ic('check') + _t("Seçili") : _t("Seç");
  fitScene();
}
function openChr(c) { look = { c: c == null ? charIdx : c, f: usableFx() }; G.setChar(look.c); G.setCloseup(true); buildChr(); push('chr'); const b = $('chars').querySelector('[aria-pressed=true]'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
// Karakter ekranından çıkınca sahne her zaman kayıtlı seçime döner; bakılan kilitli karakter oyuna taşınmaz.
function endPreview() { if (!look) return; look = null; G.setCloseup(false); G.setChar(charIdx); G.setFx(usableFx()); }
function closeChr() { endPreview(); pop(); }
$('charBtn').onclick = () => openChr();
$('chrBack').onclick = closeChr;
$('chars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !look) return; look.c = +b.dataset.c; G.setChar(look.c); syncChr(); });
$('fxRow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !look) return; look.f = +b.dataset.f; G.setFx(look.f); syncChr(); });
$('chrAct').onclick = () => { if (!look) return;
  if (lockedChar(look.c) || lockedFx(look.f)) { openPremium('char'); return; }
  charIdx = look.c; fxIdx = look.f; store.set('char', charIdx); store.set('fx', fxIdx); closeChr(); toast(_tf("{0} seçildi", ROSTER[charIdx].ad)); };
// Sahnedeki karakteri panelin kapatmadığı alana ortalar ve o alana sığacak kadar yaklaştırır.
function fitScene() {
  if (cur !== 'menu' && cur !== 'chr') return; const ov = $(cur), sh = ov.querySelector('.sheet').getBoundingClientRect(), tp = ov.querySelector('.stagetop').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (!sh.width) return; const side = sh.right < W - 120, big = cur === 'chr';
  if (side) G.setView(sh.right / 2, 0, big ? 0.6 : 0.36); else { const free = Math.max(80, sh.top - tp.bottom); G.setView(0, (tp.bottom + sh.top) / 2 - H / 2 + free * 0.04, Math.min(big ? 0.6 : 0.36, free / H * (big ? 0.84 : 0.7))); }
}
addEventListener('resize', () => requestAnimationFrame(fitScene));
$('worlds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; selWorld = +b.dataset.w; const first = GROUPS[selWorld].from; if (unlocked(first) || premLocked(first)) { selLevel = first; store.set('sel', selLevel); G.menu(selLevel); prefetchWr(selLevel); } renderMenu(); });
$('lvls').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const i = +b.dataset.l; const again = i === selLevel; selLevel = i; store.set('sel', selLevel); G.menu(selLevel); prefetchWr(selLevel); renderMenu(); if (again && premLocked(i)) openPremium('world'); });
$('premWorldBtn').onclick = () => openPremium('world');
$('qual').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; quality = +b.dataset.q; store.set('q', quality); G.setQuality(quality); renderMenu(); });
const OVS = ['chr', 'menu', 'levels', 'settings', 'prem', 'shop', 'legal', 'confirm', 'onb', 'result', 'pause', 'board', 'lobby', 'raceRes'];
let cur = null; const stack = [];
function show(id) { cur = id; stack.length = 0; for (const o of OVS) $(o).hidden = o !== id; platform.banner(id === 'menu' || id === 'levels'); fitScene(); }
// Üst katman: altındaki ekranı hatırlar, kapatınca ona döner.
function push(id) { stack.push(cur); cur = id; for (const o of OVS) $(o).hidden = o !== id; platform.banner(false); fitScene(); }
function pop() { const prev = stack.length ? stack.pop() : 'menu'; cur = prev; for (const o of OVS) $(o).hidden = o !== prev; platform.banner(prev === 'menu' || prev === 'levels'); if (prev === 'menu') renderMenu(); if (prev === 'chr' && look) buildChr(); fitScene(); }
function startPlay(i) {
  if (premLocked(i)) { selLevel = i; store.set('sel', i); selWorld = groupOf(i); openPremium('world'); return; }
  endPreview();
  MODE = 'level'; selLevel = i; store.set('sel', i); const gh = ghostFor(i); G.setGhost(gh); G.play(i); showWrTip(i, gh);
  // Rekor henüz yüklenmediyse gelince, oyuncu koşmaya başlamadıysa hayaleti ekle
  if (isPremium() && wrOn && !(i in wrCache)) getWr(i).then(() => { const g2 = ghostFor(i); if (g2 && g2.wr && MODE === 'level' && G.li === i && G.mode === 'play' && G.runT === 0) { G.setGhost(g2); G.restart(); showWrTip(i, g2); } });
  show(null); $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false;
  $('lvlName').textContent = (i + 1) + ' · ' + LEVELS[i].name; const b = best[i]; $('pb').textContent = b != null ? _t("Rekor ") + fmt(b) : ''; $('pb').hidden = b == null;
}
function toMenu() { MODE = 'level'; $('hud').hidden = true; $('touch').hidden = true; $('tip').hidden = true; G.menu(selLevel); renderMenu(); show('menu'); }
$('play').onclick = () => { G.ac(); startPlay(selLevel); };
$('levelsBtn').onclick = () => { renderMenu(); show('levels'); };
$('lvBack').onclick = () => show('menu');
$('lvPlay').onclick = () => { G.ac(); startPlay(selLevel); };
function openPause() { if (RACE.on) { if (!document.hidden) raceMenu(); return; } if (G.mode !== 'play' || G.finished || G.paused) return; G.pause(true); const canSkip = MODE === 'level' && G.li < LEVELS.length - 1 && (G.li < 29 || isPremLevel(G.li)) && !unlocked(G.li + 1) && !isPremLevel(G.li + 1) === !isPremLevel(G.li);
  const adSkip = canSkip && !isPremium() && G.deaths >= 8 && platform.rewardedAvailable();
  const pSkip = canSkip && (isPremium() ? G.deaths >= 3 && premSkipLeft() : G.deaths >= 5 && (platform.isApp || PREVIEW));
  $('pSkip').hidden = !adSkip; $('pSkipP').hidden = !pSkip; $('pSkipPT').textContent = isPremium() ? _t("Bölümü atla (bugünkü hakkın)") : _t("Premium ile bölümü atla");
  $('pSkipRow').hidden = !(adSkip || pSkip); $('pWrT').textContent = _t("Rekor hayaleti: ") + (isPremium() && wrOn ? _t("açık") : isPremium() ? _t("kapalı") : 'Premium'); $('pInfo').textContent = _tf("{0} · {1} · {2} sn, {3} düşüş", G.li + 1, G.L.name, fmt(G.runT), G.deaths); $('pGhost').textContent = _t("Hayalet: ") + (ghostOn ? _t("açık") : _t("kapalı")); show('pause'); }
const resume = () => { show(null); G.pause(false); };
$('hudBtn').onclick = openPause; $('pResume').onclick = resume;
$('pRestart').onclick = () => { show(null); if (MODE !== 'level') { startMode(MODE); return; } G.setGhost(ghostFor(G.li)); G.restart(); };
$('pGhost').onclick = () => { ghostOn = !ghostOn; store.set('ghost', ghostOn); $('pGhost').textContent = _t("Hayalet: ") + (ghostOn ? _t("açık") : _t("kapalı")); };
$('pMenu').onclick = toMenu; $('rMenu').onclick = toMenu;
$('rAgain').onclick = () => { show(null); if (MODE !== 'level') { startMode(MODE); return; } G.setGhost(ghostFor(G.li)); G.restart(); };
$('rNext').onclick = async () => { if (MODE !== 'level') { toMenu(); return; } const n = G.li + 1; await platform.betweenLevels(); if (n < LEVELS.length) startPlay(n); else toMenu(); };
$('pSet').onclick = () => openSettings();
$('pSkipP').onclick = () => { if (!isPremium()) { openPremium('skip'); return; } const i = G.li; if (!premSkipLeft()) return; store.set('pskip', dayKey()); skipped[i] = 1; store.set('skip', skipped); toast(_t("Bölüm atlandı. Yarın yeni bir atlama hakkın olacak.")); startPlay(i + 1); };
$('pWr').onclick = () => { if (!isPremium()) { openPremium('ghost'); return; } wrOn = !wrOn; store.set('wr', wrOn); if (wrOn) getWr(G.li); $('pWrT').textContent = _t("Rekor hayaleti: ") + (wrOn ? _t("açık") : _t("kapalı")); toast(_t("Bir sonraki denemede geçerli olur.")); };
$('rPrem').onclick = () => openPremium('world');
$('pSkip').onclick = async () => { const i = G.li; const ok = await platform.rewarded('skip_level'); if (!ok) { toast(_t("Reklam şu an hazır değil")); return; } skipped[i] = 1; store.set('skip', skipped); toast(_t("Bölüm atlandı. Sonra dönüp madalyasını alabilirsin.")); startPlay(i + 1); };
let lastShare = '';
$('rCopy').onclick = async () => { const r = await platform.share(lastShare + (CONFIG.siteUrl ? ' ' + CONFIG.siteUrl : '')); if (r === 'copied') toast(_t("Kopyalandı. Arkadaşına meydan oku!")); else if (r === false) toast(_t("Paylaşılamadı")); };

function onFinish(e) {
  if (RACE.on) { raceFinished(e); return; }
  if (MODE === 'daily' || e.level < 0) { dailyFinished(e); return; }
  const i = e.level, time = e.time, prev = best[i], pb = prev == null || time < prev, md = medalOf(i, time);
  if (skipped[i]) { delete skipped[i]; store.set('skip', skipped); }
  if (pb) { best[i] = time; store.set('best', best); ghosts[i] = e.ghost; store.set('ghosts', ghosts); submit(); submitWr(i, time, e.ghost); }
  prefetchWr(i + 1);
  setTimeout(() => {
    show('result'); $('rReviveRow').hidden = true; $('rAgain').textContent = _t("Tekrar dene"); const L = LEVELS[i];
    $('rTitle').textContent = _tf("{0} · {1} tamamlandı", i + 1, L.name); $('rTime').textContent = fmt(time) + _t(" sn");
    $('rMedal').innerHTML = `<i style="background:${MED[md][1]};${md === 3 ? "border:2px dashed var(--mut)" : ''}"></i>${MED[md][0]}`;
    $('rPb').textContent = pb ? (prev == null ? _t("İlk kez bitirdin!") : _t("Yeni rekor! ") + fmt(prev - time) + _t(" sn daha hızlı")) : _t("Rekorun ") + fmt(prev) + _t(" sn · ") + fmt(time - prev) + _t(" sn geridesin");
    $('rDeaths').textContent = e.deaths; $('rBest').textContent = fmt(best[i]) + _t(" sn"); $('rRank').textContent = rankOf(i) || '–';
    const nxt = md > 0 ? _tf("Sıradaki hedef: {0} için {1} sn.", MED[md - 1][0].toLowerCase(), fmt(L.medals[md - 1])) : _t("Altın senin. Şimdi tablodakileri geç.");
    $('rGoals').textContent = _tf("Altın {0} · Gümüş {1} · Bronz {2} sn. {3}", fmt(L.medals[0]), fmt(L.medals[1]), fmt(L.medals[2]), nxt);
    $('rNext').textContent = i + 1 < LEVELS.length ? (premLocked(i + 1) ? _t("Altın Tapınak'a geç") : _t("Sonraki bölüm")) : _t("Menüye dön");
    // Doğal bir duraklama anı: Premium'u yalnız ara sıra ve oyuncu bir şey başardığında hatırlat
    const promo = !isPremium() && (platform.isApp || PREVIEW) && (i === TRACK_END - 1 || (i < 30 && (i + 1) % 5 === 0) || (md === 0 && pb && prev != null));
    $('rPremRow').hidden = !promo;
    lastShare = _tf("Kasaba Parkuru · {0}. bölüm ({1}): {2} sn · {3} · {4} düşüş. Geçebilir misin?", i + 1, L.name, fmt(time), MED[md][0], e.deaths);
  }, 1500);
}

// ───────── girdi
addEventListener('keydown', e => {
  if (G.mode !== 'play' || G.paused) { if (e.code === 'Escape') KP.back(); if (e.code === 'Enter' && !$('result').hidden) $('rNext').click(); return; }
  G.input.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) G.jumpPress();
  if (e.code === 'KeyR' && !RACE.on) { if (MODE !== 'level') startMode(MODE); else { G.setGhost(ghostFor(G.li)); G.restart(); } }
  if (e.code === 'Escape' || e.code === 'KeyP') openPause();
});
addEventListener('keyup', e => { G.input.keys[e.code] = false; if (e.code === 'Space') G.jumpRelease(); });
addEventListener('blur', () => { for (const k in G.input.keys) G.input.keys[k] = false; openPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) openPause(); });
const cv = $('c'); let drag = null;
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (drag && e.pointerType === 'mouse') { G.input.yaw -= (e.clientX - drag.x) * 0.006; G.input.pitch = Math.max(0.08, Math.min(1.1, G.input.pitch + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; } });
cv.addEventListener('pointerup', () => drag = null);
if (coarse) {
  const joyEl = $('joy'), knob = $('knob'), jb = $('jumpB'); let jt = null, ct = null;
  addEventListener('touchstart', e => { if (G.mode !== 'play' || G.paused) return;
    for (const tc of e.changedTouches) {
      if (tc.target === jb) { G.jumpPress(); jb.classList.add('on'); continue; }
      if (tc.target.closest && tc.target.closest('button')) continue;
      if (tc.clientX < innerWidth * 0.45 && jt === null) { jt = { id: tc.identifier, x: tc.clientX, y: tc.clientY }; joyEl.style.display = 'block'; joyEl.style.left = tc.clientX + 'px'; joyEl.style.top = tc.clientY + 'px'; }
      else if (ct === null) ct = { id: tc.identifier, x: tc.clientX, y: tc.clientY };
    } }, { passive: true });
  addEventListener('touchmove', e => { if (G.mode !== 'play') return; e.preventDefault();
    for (const tc of e.changedTouches) {
      if (jt && tc.identifier === jt.id) { let dx = (tc.clientX - jt.x) / 48, dy = (tc.clientY - jt.y) / 48; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } G.input.joy = { x: dx, y: -dy }; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; }
      if (ct && tc.identifier === ct.id) { G.input.yaw -= (tc.clientX - ct.x) * 0.008; G.input.pitch = Math.max(0.08, Math.min(1.1, G.input.pitch + (tc.clientY - ct.y) * 0.005)); ct.x = tc.clientX; ct.y = tc.clientY; }
    } }, { passive: false });
  const end = e => { for (const tc of e.changedTouches) {
    if (jt && tc.identifier === jt.id) { jt = null; G.input.joy = { x: 0, y: 0 }; joyEl.style.display = 'none'; knob.style.transform = ''; }
    if (ct && tc.identifier === ct.id) ct = null;
    if (tc.target === jb) { G.jumpRelease(); jb.classList.remove('on'); } } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  $('ctrlHelp').textContent = _t("Ekranın solunda parmağını kaydırarak yürü, sağdaki düğmeyle zıpla, sağda sürükleyerek kamerayı çevir.");
}

// ───────── ortak skor tablosu (yalnız web sürümü)
let blocked = new Set(store.get('blocked', []));
const vis = r => !blocked.has(r.id);
let db = null, U = null, me = null, scores = [], names = {}, bTab = 'tot', dbState = 'loading', writeQ = Promise.resolve(), writeOk = true;
// Skor kaydı: tüm bölümler (ana dünyalar, uzun parkurlar, Altın Tapınak). n = bitirilen bölüm sayısı, tot = bitirilenlerin toplam süresi.
function myDoc() { const b = {}; for (const k in best) if (LEVELS[k] && +best[k] > 0) b[k] = best[k]; const ks = Object.keys(b), n = ks.length;
  const d = { c: charIdx, p: isPremium() ? 1 : 0, b, n, tot: +ks.reduce((a, k) => a + b[k], 0).toFixed(3), h: myHash(), at: Date.now() };
  const mv = store.get('movedFrom', ''); if (mv) d.mv = mv; return d; }
let premIds = new Set(); const crown = r => (r.p || premIds.has(r.id)) ? ic('crown', 'fill crn') : '';
function submit() { if (!db || !me || !writeOk) return; const d = myDoc(); writeQ = writeQ.then(() => db.doc('scores2/' + me).set(d)).catch(err => { if (err && err.code === 'invalid_argument') { writeOk = false; renderBoard(); } }); }
async function initDb() {
  try {
    [db, U] = await Promise.all([backend.use('db'), backend.use('user')]); if (!db || !U) throw 0; me = await U.id(); if (!me) throw 0;
    if (U.setName && store.get('name', '')) { U.setName(store.get('name', '')).catch(() => {}); if (!store.get('nameKey', '')) claimName(store.get('name', '')); }
    ensureRc();
    const to = setTimeout(() => { if (dbState === 'loading') { dbState = 'slow'; renderBoard(); } }, 10000);
    db.collection('scores2').limit(500).onSnapshot(async snap => {
      clearTimeout(to); dbState = 'ok';
      scores = snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) })).filter(r => r && typeof r.b === 'object' && r.b); premIds = new Set(scores.filter(r => r.p).map(r => r.id));
      movedIds = new Set(scores.map(r => typeof r.mv === 'string' ? r.mv : '').filter(id => id && id !== me));
      const mine = scores.find(r => r.id === me); let changed = !mine;
      if (mine) for (const k in mine.b) { const v = +mine.b[k]; if (isFinite(v) && v > 0 && LEVELS[k] && (best[k] == null || v < best[k])) best[k] = v; }
      if (mine) for (const k in best) if (mine.b[k] == null || best[k] < +mine.b[k]) changed = true;
      store.set('best', best); if (changed && Object.keys(best).length) submit();
      const ids = scores.map(r => r.id); try { const ps = await U.profiles(ids); for (const id of ids) names[id] = cleanName(ps && ps[id] && ps[id].name); } catch {}
      renderBoard(); if (!$('menu').hidden) renderMenu();
    }, () => { clearTimeout(to); dbState = 'off'; renderBoard(); });
  } catch { dbState = 'off'; renderBoard(); }
}
// Aynı kişi tabloda iki kez görünmesin: kodla taşınmış eski kayıtlar gizlenir, aynı ada sahip satırlardan yalnız en iyisi kalır.
let movedIds = new Set();
function uniq(rows, keepMoved) { const seen = new Set(); return rows.filter(r => { if (!keepMoved && movedIds.has(r.id)) return false; const nm = names[r.id]; if (!nm) return true; const k = nameKey(nm) || r.id; if (seen.has(k)) return false; seen.add(k); return true; }); }
const sumB = (r, from = 0, to = 30) => { let s = 0; for (let i = from; i < to; i++) s += +r.b[i] || 0; return s; };
const cntB = (r, from = 0, to = 30) => { let n = 0; for (let i = from; i < to; i++) if (+r.b[i] > 0) n++; return n; };
// Sekmenin kapsadığı bölüm aralığı: Toplam = tüm bölümler; wN = GROUPS[N] (3 dünya, uzun parkurlar, Altın Tapınak)
const tabRange = tab => tab === 'tot' ? [0, LEVELS.length] : tab[0] === 'w' ? [GROUPS[+tab.slice(1)].from, GROUPS[+tab.slice(1)].to] : null;
function sorted(tab) {
  const rg = tabRange(tab);
  if (rg) { const [a, b] = rg; return uniq(scores.filter(r => cntB(r, a, b) > 0).sort((x, y) => (cntB(y, a, b) - cntB(x, a, b)) || (sumB(x, a, b) - sumB(y, a, b)))); }
  return uniq(scores.filter(r => +r.b[tab] > 0).sort((a, b) => +a.b[tab] - +b.b[tab]));
}
function rankOf(i) { if (dbState !== 'ok') return ''; const s = sorted(String(i)); const k = s.findIndex(r => r.id === me); return k >= 0 ? (k + 1) + ' / ' + s.length : ''; }
$('bTabs').innerHTML = _tf("<button data-t=\"on\" aria-pressed=\"false\">Online yarış</button><button data-t=\"daily\" aria-pressed=\"false\">Günün Parkuru</button><button data-t=\"endless\" aria-pressed=\"false\">Sonsuz Koşu</button><button data-t=\"tot\" aria-pressed=\"true\">Toplam</button>") + GROUPS.map((g, i) => `<button data-t="w${i}" aria-pressed="false">${g.prem ? ic('crown', 'fill crn') : ''}${esc(g.name)}</button>`).join('');
$('bTabs').querySelectorAll('button').forEach(b => b.classList.add('opt'));
$('bLevel').innerHTML = _t("<option value=\"\">Bölüm seç…</option>") + LEVELS.map((L, i) => `<option value="${i}">${i + 1}. ${esc(L.name)}</option>`).join('');
$('bTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; bTab = b.dataset.t; $('bLevel').value = ''; $('bTabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderBoard(); });
$('bLevel').addEventListener('change', e => { if (e.target.value === '') return; bTab = e.target.value; $('bTabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', false)); renderBoard(); });
function renderBoard() {
  const body = $('bBody'), note = $('bNote');
  if (bTab === 'on') { renderRaceBoard(body, note); return; }
  if (bTab === 'daily' || bTab === 'endless') { renderModeBoard(body, note, bTab); return; }
  if (dbState === 'off') { body.innerHTML = ''; note.textContent = _t("Ortak skor tablosu bu görünümde kullanılamıyor. Rekorların bu cihazda saklanıyor."); return; }
  if (dbState === 'loading') { body.innerHTML = ''; note.textContent = _t("Tablo yükleniyor…"); return; }
  const rg = tabRange(bTab), rows = sorted(bTab).filter(vis); const agg = !!rg; const [a, b] = rg || [0, 0];
  if (!rows.length) { body.innerHTML = ''; note.textContent = _t("Burada henüz kimsenin süresi yok. İlk sen ol!"); return; }
  body.innerHTML = `<table><thead><tr><th class="rk">#</th><th>${_t('Oyuncu')}</th><th>${_t('Karakter')}</th>${agg ? _t("<th class=\"r\">Bölüm</th>") : ''}<th class="r">${agg ? _t('Toplam') : _t("Süre")}</th></tr></thead><tbody>` +
    rows.slice(0, 25).map((r, k) => { const ci = charIndex(+r.c || 0); const tm = agg ? fmt(sumB(r, a, b)) : fmt(+r.b[bTab]); const md = agg ? -1 : medalOf(+bTab, +r.b[bTab]);
      return `<tr class="${r.id === me ? 'me' : ''}" data-u="${esc(r.id)}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? _t('Sen') : _t('Oyuncu')))}${crown(r)}</td><td>${esc(ROSTER[ci].ad)}</td>${agg ? `<td class="r">${cntB(r, a, b)}/${b - a}</td>` : ''}<td class="r">${md >= 0 && md < 3 ? `<span class="dot" style="display:inline-block;background:${MED[md][1]}"></span> ` : ''}${tm} sn</td></tr>`; }).join('') + '</tbody></table>';
  note.textContent = (dbState === 'slow' ? _t("Tablo güncel olmayabilir. ") : '') + (writeOk ? (backend.kind === 'claude' ? _t("Tablo, bu sayfayı paylaştığın herkesle ortak. ") : _t("Tablo tüm oyuncularla ortak. ")) + _tf("Toplam {0} bölüm. Sıralamada önce bitirilen bölüm sayısına, sonra toplam süreye bakılır.", LEVELS.length) : _t("Skorun tabloya yazılamadı: sayfanın sahibinden \"Katkıda bulunan\" erişimi iste."));
}
$('boardBtn').onclick = () => { show('board'); renderBoard(); };

// ───────── Oyuncu bildirme ve engelleme (tablolarda ve online lobide bir oyuncuya dokun)
function playerMenu(id) {
  if (!id || id === me) return;
  const old = $('pmenu'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'pmenu'; el.className = 'pmenu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="pmcard"><h3>${esc(names[id] || _t('Oyuncu'))}</h3><p class="sm">${_t("Uygunsuz bir ad ya da hile görürsen bildir. Engellediğin oyuncuyu tablolarda ve lobide bir daha görmezsin.")}</p>` +
    `<button class="btn" data-a="rep">${_t("Oyuncuyu bildir")}</button><button class="btn" data-a="blk">${_t("Oyuncuyu engelle")}</button><button class="btn" data-a="x">${_t("Vazgeç")}</button></div>`;
  el.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (e.target === el || (a && a.dataset.a === 'x')) { el.remove(); return; } if (!a) return;
    if (a.dataset.a === 'rep') { if (db && me) db.doc('reports/' + me + '_' + id).set({ u: id, n: String(names[id] || '').slice(0, 16), by: me, at: Date.now() }).catch(() => {}); toast(_t("Bildirildi, teşekkürler. 24 saat içinde inceleyeceğiz.")); }
    else toast(_t("Oyuncu engellendi."));
    blocked.add(id); store.set('blocked', [...blocked]); el.remove(); renderBoard(); renderLobby(); });
  document.body.appendChild(el); el.querySelector('[data-a=rep]').focus();
}
for (const box of ['bBody', 'lbList']) $(box).addEventListener('click', e => { const t = e.target.closest('[data-u]'); if (t) playerMenu(t.dataset.u); });
$('bClose').onclick = () => show('menu');



// ───────── Modlar: Günün Parkuru ve Sonsuz Koşu
let MODE = 'level';
const ENDLESS = { max: 0, over: false, lives: 3, revived: false };
let dailyBest = store.get('daily', null), endlessBest = store.get('endless', 0), dailyBoard = [], endlessBoard = [];
function startMode(kind) {
  endPreview();
  MODE = kind; G.setGhost(null); show(null);
  const L = kind === 'daily' ? makeDaily() : makeEndless(Date.now());
  if (kind === 'endless') { ENDLESS.max = 0; ENDLESS.over = false; ENDLESS.lives = 3; ENDLESS.revived = false; }
  G.play(L); $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false;
  $('lvlName').textContent = L.name + (kind === 'daily' ? ' · ' + L.len + ' m' : '');
  const today = dailyBest && dailyBest.d === dayKey() ? dailyBest.t : null;
  $('pb').textContent = kind === 'daily' ? (today != null ? _t("Bugünkü rekor ") + fmt(today) : '') : endlessBest ? _t("Rekor ") + endlessBest + ' m' : ''; $('pb').hidden = !$('pb').textContent;
}
function onEndlessDeath(n) {
  if (n < ENDLESS.lives || ENDLESS.over) return; ENDLESS.over = true; G.pause(true);
  const dist = Math.floor(ENDLESS.max), pb = dist > endlessBest; if (pb) { endlessBest = dist; store.set('endless', dist); }
  if (db && me && writeOk && pb) db.doc('endless/' + me).set({ m: dist, c: charIdx, p: isPremium() ? 1 : 0, at: Date.now() }).catch(() => {});
  setTimeout(() => modeResult(_t("Sonsuz Koşu bitti"), dist + ' m', pb ? _t("Yeni rekor!") : _t("Rekorun ") + endlessBest + ' m', _tf("Süre {0} sn · {1} can kullanıldı", fmt(G.runT), ENDLESS.lives),
    _tf("Kasaba Parkuru · Sonsuz Koşu: {0} metre gittim. Geçebilir misin?", dist), rankIn(sortedEndless())), 900);
}
function dailyFinished(e) {
  const key = dayKey(), prev = dailyBest && dailyBest.d === key ? dailyBest.t : null, pb = prev == null || e.time < prev;
  if (pb) { dailyBest = { d: key, t: e.time }; store.set('daily', dailyBest); if (db && me && writeOk) db.doc('daily/' + me).set({ d: key, t: e.time, c: charIdx, p: isPremium() ? 1 : 0, at: Date.now() }).catch(() => {}); }
  setTimeout(() => modeResult(_t("Günün Parkuru tamamlandı"), fmt(e.time) + _t(" sn"), pb ? (prev == null ? _t("Bugün ilk kez bitirdin!") : _t("Yeni rekor! ") + fmt(prev - e.time) + _t(" sn daha hızlı")) : _t("Bugünkü rekorun ") + fmt(prev) + _t(" sn"),
    _tf("{0} düşüş · Yarın yeni parkur", e.deaths), _tf("Kasaba Parkuru · Günün Parkuru ({0}): {1} sn. Geçebilir misin?", key, fmt(e.time)), rankIn(sortedDaily())), 1500);
}
function modeResult(title, big, pbText, goals, share, rank) {
  show('result'); $('rTitle').textContent = title; $('rTime').textContent = big; $('rMedal').innerHTML = ''; $('rPb').textContent = pbText;
  $('rDeaths').textContent = G.deaths; $('rBest').textContent = MODE === 'endless' ? endlessBest + ' m' : fmt(dailyBest.t) + _t(" sn"); $('rRank').textContent = rank || '–';
  $('rReviveRow').hidden = !(MODE === 'endless' && !ENDLESS.revived && platform.rewardedAvailable());
  $('rGoals').textContent = goals; $('rNext').textContent = _t("Menüye dön"); $('rAgain').textContent = MODE === 'endless' ? _t("Yeni koşu") : _t("Tekrar dene"); lastShare = share;
}
const sortedDaily = () => uniq(dailyBoard.filter(r => r.d === dayKey() && +r.t > 0).sort((a, b) => a.t - b.t));
const sortedEndless = () => uniq(endlessBoard.filter(r => +r.m > 0).sort((a, b) => b.m - a.m));
function rankIn(rows) { const k = rows.findIndex(r => r.id === me); return k >= 0 ? (k + 1) + ' / ' + rows.length : ''; }
function subscribeModeBoards() { if (!db) return;
  db.collection('daily').limit(500).onSnapshot(s => { dailyBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
    const md = dailyBoard.find(r => r.id === me); if (md && md.d === dayKey() && +md.t > 0 && (!dailyBest || dailyBest.d !== md.d || md.t < dailyBest.t)) { dailyBest = { d: md.d, t: +md.t }; store.set('daily', dailyBest); } ensureNames(dailyBoard.map(r => r.id)); if (bTab === 'daily') renderBoard(); }, () => {});
  db.collection('endless').limit(500).onSnapshot(s => { endlessBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
    const mm = endlessBoard.find(r => r.id === me); if (mm && (+mm.m | 0) > endlessBest) { endlessBest = +mm.m | 0; store.set('endless', endlessBest); } ensureNames(endlessBoard.map(r => r.id)); if (bTab === 'endless') renderBoard(); }, () => {}); }
async function ensureNames(ids) { if (!U) return; const need = ids.filter(id => !(id in names)); if (!need.length) return; try { const ps = await U.profiles(need); for (const id of need) names[id] = cleanName(ps && ps[id] && ps[id].name); } catch {} if (!$('board').hidden) renderBoard(); }
function renderModeBoard(body, note, kind) {
  if (dbState !== 'ok') { body.innerHTML = ''; note.textContent = _t("Ortak tablo bu görünümde kullanılamıyor."); return; }
  const rows = (kind === 'daily' ? sortedDaily() : sortedEndless()).filter(vis);
  if (!rows.length) { body.innerHTML = ''; note.textContent = kind === 'daily' ? _t("Bugün henüz kimse Günün Parkuru'nu bitirmedi. İlk sen ol!") : _t("Henüz Sonsuz Koşu oynayan yok."); return; }
  body.innerHTML = `<table><thead><tr><th class="rk">#</th><th>Oyuncu</th><th class="r">${kind === 'daily' ? _t("Süre") : _t('Mesafe')}</th></tr></thead><tbody>` + rows.slice(0, 25).map((r, k) =>
    `<tr class="${r.id === me ? 'me' : ''}" data-u="${esc(r.id)}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? _t('Sen') : _t('Oyuncu')))}${crown(r)}</td><td class="r">${kind === 'daily' ? fmt(+r.t) + _t(" sn") : (+r.m | 0) + ' m'}</td></tr>`).join('') + '</tbody></table>';
  note.textContent = kind === 'daily' ? _t("Günün Parkuru her gün gece yarısı değişir; tablo yalnız bugünün sürelerini gösterir.") : _t("Sonsuz Koşu: 3 canla gidilen en uzun mesafe.");
}
$('dailyBtn').onclick = () => { G.ac(); startMode('daily'); };
$('endlessBtn').onclick = () => { G.ac(); startMode('endless'); };

// ───────── Online yarış (room: canlı katılımcılar, db: kalıcı yarış sıralaması)
const RACE = { on: false, rid: null, tr: 0, startPerf: 0, ent: [], done: false, ft: null, statsFor: null, hud: '', lastSend: 0, endAt: 0, final: null };
let room = null, myPeer = null, inLobby = false, myHost = null, seenHost = '', lobbyTimer = 0, raceRows = [];
const COUNTDOWN = 10000; // 2+ oyuncu olunca bekleme süresi (ms)
const kpOf = p => (p && p.presence && typeof p.presence.kp === 'object' && p.presence.kp) || null;
const peerName = p => (p.isMe ? _t('Sen') : (p.by && !blocked.has(p.by) && names[p.by]) || _t('Oyuncu'));
async function initRoom() {
  try { room = await backend.use('room'); if (!room) throw 0;
    room.onPeers(ch => { for (const p of ch.peers) if (p.sameTab) myPeer = p.peer; resolveNames(); onRoom(); if (cur === 'menu') onlineLine(); }, () => { room = null; renderLobby(); });
  } catch { room = null; }
  renderLobby();
}
async function resolveNames() { if (!U) return; const ids = [...new Set(room.peers().map(p => p.by).filter(Boolean))].filter(id => !(id in names)); if (!ids.length) return;
  try { const ps = await U.profiles(ids); for (const id of ids) names[id] = cleanName(ps && ps[id] && ps[id].name); } catch {} renderLobby(); }
function sendKp(o) { if (!room) return; room.presence({ kp: o }).catch(() => {}); }
function lobbyPeers() { return room ? room.peers().filter(p => p.kind === 'viewer' && kpOf(p) && kpOf(p).st === 'lobby').sort((a, b) => a.peer < b.peer ? -1 : 1) : []; }
function pickTrack() { return 30 + Math.floor(Math.random() * (TRACK_END - 30)); }

function enterLobby() {
  endPreview();
  if (!room) { renderLobby(); show('lobby'); return; }
  inLobby = true; RACE.on = false; RACE.rid = null; RACE.startPerf = 0; myHost = null; seenHost = ''; $('cd').hidden = true; sendKp({ v: 2, st: 'lobby', ch: charIdx, fx: usableFx() });
  G.menu(selLevel); $('hud').hidden = true; $('touch').hidden = true; show('lobby'); renderLobby();
  clearInterval(lobbyTimer); lobbyTimer = setInterval(onRoom, 300);
}
function leaveLobby() { inLobby = false; RACE.on = false; RACE.rid = null; RACE.startPerf = 0; myHost = null; $('cd').hidden = true; clearInterval(lobbyTimer); sendKp(null); G.setRemotes([]); toMenu(); }

// lider: bekleme alanındaki en küçük peer etiketi. 2+ kişi varsa geri sayımı o başlatır; herkes kendi saatine göre aynı anda başlar.
function onRoom() {
  if (!room) return;
  if (inLobby && !RACE.on) {
    const lob = lobbyPeers(), leader = lob[0], iAmLeader = leader && leader.sameTab;
    if (iAmLeader) {
      const entNow = lob.map(p => p.peer);
      if (lob.length >= 2) {
        if (!myHost) myHost = { id: Math.random().toString(36).slice(2, 9), tr: pickTrack(), start: performance.now() + COUNTDOWN, ent: entNow, seq: 1 };
        else if (entNow.join() !== myHost.ent.join() && myHost.start - performance.now() > 3500) { myHost.ent = entNow; myHost.seq++; }
        const cd = Math.max(0, Math.round(myHost.start - performance.now()));
        sendKp({ v: 2, st: 'lobby', ch: charIdx, fx: usableFx(), host: { id: myHost.id, tr: myHost.tr, cd, ent: myHost.ent, seq: myHost.seq } });
      } else if (myHost && myHost.start - performance.now() > 4500) { myHost = null; sendKp({ v: 2, st: 'lobby', ch: charIdx, fx: usableFx() }); }
    }
    // duyuruyu bul (lider ya da herhangi bir duyurucu)
    const hosts = room.peers().filter(p => kpOf(p) && kpOf(p).st === 'lobby' && kpOf(p).host).sort((a, b) => a.peer < b.peer ? -1 : 1);
    const hp = hosts.find(p => Array.isArray(kpOf(p).host.ent) && kpOf(p).host.ent.includes(myPeer));
    if (hp) { const h = kpOf(hp).host, key = h.id + ':' + h.seq;
      if (key !== seenHost) { seenHost = key; RACE.rid = String(h.id).slice(0, 12); RACE.tr = Math.max(30, Math.min(TRACK_END - 1, h.tr | 0)); RACE.ent = h.ent.slice(0, 16);
        RACE.startPerf = hp.sameTab && myHost ? myHost.start : performance.now() + Math.max(0, Math.min(COUNTDOWN, +h.cd || 0)); }
    } else if (RACE.rid && RACE.startPerf && RACE.startPerf - performance.now() < 4500) { /* geri sayım kesinleşti */ }
    else if (!myHost) { seenHost = ''; RACE.rid = null; RACE.startPerf = 0; }
    if (RACE.rid && RACE.startPerf && performance.now() >= RACE.startPerf - 3200) { startRace(); return; }
    renderLobby();
  } else if (RACE.on) updateRaceRows();
}
function startRace() {
  RACE.on = true; RACE.done = false; RACE.ft = null; RACE.final = null; RACE.statsFor = null; myHost = null; RACE.endAt = 0;
  const L = LEVELS[RACE.tr]; RACE.limit = Math.max(90, L.medals[2] * 1.6) * 1000;
  G.setGhost(null); G.play(RACE.tr, { raceAt: RACE.startPerf }); show(null);
  $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false; $('lvlName').textContent = _t("Yarış · ") + L.name; $('pb').hidden = true;
  tip(L.name + ' · ' + L.len + _t(" m. İlk bitiren kazanır!"));
  sendKp({ v: 2, st: 'race', ch: charIdx, fx: usableFx(), rid: RACE.rid, x: 0, y: 0, z: 0, f: Math.PI, g: 1 });
}
function updateRaceRows() {
  if (!room) return; const now = performance.now();
  raceRows = room.peers().filter(p => { const k = kpOf(p); return k && k.rid === RACE.rid && (k.st === 'race' || k.st === 'done'); })
    .map(p => { const k = kpOf(p); return { peer: p.peer, me: p.sameTab, name: peerName(p), ch: k.ch | 0, fx: k.fx | 0, done: k.st === 'done', ft: +k.ft || null, z: +k.z || 0, x: +k.x || 0, y: +k.y || 0, f: +k.f || 0, g: k.g ? 1 : 0, vy: +k.vy || 0, by: p.by }; });
  if (RACE.done) raceRows.forEach(r => { if (r.me) { r.done = true; r.ft = RACE.ft; } });
  raceRows.sort((a, b) => (b.done - a.done) || (a.done ? a.ft - b.ft : a.z - b.z));
  G.setRemotes(raceRows.filter(r => !r.me).map(r => ({ id: r.peer, ch: r.ch, fx: r.fx, x: r.x, y: r.y, z: r.z, f: r.f, g: r.g, vy: r.vy, name: r.name, done: r.done })));
  const my = raceRows.findIndex(r => r.me);
  RACE.hud = raceRows.length ? _tf("Sıra {0}/{1}", my + 1, raceRows.length) : '';
  // yarış bitti mi? (herkes bitirdi ya da süre doldu)
  const racing = raceRows.filter(r => !r.done).length;
  const timeUp = RACE.startPerf && now - RACE.startPerf > RACE.limit;
  if (!RACE.final && RACE.done && (racing === 0 || timeUp)) finalizeRace();
  if (!$('raceRes').hidden) renderRaceRes();
}
function raceFrame() {
  const left = G.raceLeft(); const cd = $('cd');
  if (left > 0) { cd.hidden = false; cd.textContent = left > 3 ? _t("Hazırlan") : Math.ceil(left); }
  else if (left > -0.8) { cd.hidden = false; cd.textContent = _t("BAŞLA!"); } else cd.hidden = true;
  const now = performance.now();
  if (!RACE.done && now - RACE.lastSend > 66) { RACE.lastSend = now; const p = G.P.p; sendKp({ v: 2, st: 'race', ch: charIdx, fx: usableFx(), rid: RACE.rid, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), f: +G.P.face.toFixed(2), g: G.P.g ? 1 : 0, vy: +G.P.v.y.toFixed(1) }); }
  if (!RACE.done && RACE.startPerf && now - RACE.startPerf > RACE.limit) { RACE.done = true; RACE.ft = null; sendKp({ v: 2, st: 'done', ch: charIdx, fx: usableFx(), rid: RACE.rid, ft: 0 }); showRaceRes(); }
}
function raceFinished(e) {
  RACE.done = true; RACE.ft = e.time;
  sendKp({ v: 2, st: 'done', ch: charIdx, fx: usableFx(), rid: RACE.rid, ft: e.time, x: +G.P.p.x.toFixed(2), y: +G.P.p.y.toFixed(2), z: +G.P.p.z.toFixed(2) });
  if (best[e.level] == null || e.time < best[e.level]) { best[e.level] = e.time; store.set('best', best); ghosts[e.level] = e.ghost; store.set('ghosts', ghosts); submit(); }
  const first = !raceRows.some(r => !r.me && r.done && r.ft && r.ft < e.time);
  toast(first ? _t("İlk sen bitirdin!") : 'Bitirdin!'); setTimeout(showRaceRes, 1200);
}
function finalizeRace() {
  const fin = raceRows.filter(r => r.done && r.ft).sort((a, b) => a.ft - b.ft);
  RACE.final = { rows: raceRows.slice(), winner: fin[0] ? fin[0].peer : null };
  if (RACE.statsFor === RACE.rid) return; RACE.statsFor = RACE.rid;
  writeRaceStats(fin[0] && fin[0].me, RACE.ft, RACE.tr);
}
function showRaceRes() { show('raceRes'); renderRaceRes(); }
function renderRaceRes() {
  const rows = (RACE.final ? RACE.final.rows : raceRows); const fin = rows.filter(r => r.done && r.ft).sort((a, b) => a.ft - b.ft);
  const winner = fin[0]; $('rrBack').hidden = RACE.done;
  $('rrTitle').textContent = RACE.final ? (winner ? (winner.me ? _t("Kazandın!") : esc(winner.name) + _t(" kazandı")) : _t("Kimse bitiremedi")) : _t("Diğerleri bekleniyor…");
  $('rrBody').innerHTML = _t("<table><thead><tr><th class=\"rk\">#</th><th>Oyuncu</th><th class=\"r\">Süre</th></tr></thead><tbody>") + rows.slice().sort((a, b) => (b.done && b.ft ? 1 : 0) - (a.done && a.ft ? 1 : 0) || (a.ft || 1e9) - (b.ft || 1e9) || a.z - b.z)
    .map((r, k) => `<tr class="${r.me ? 'me' : ''}"><td class="rk">${k + 1}</td><td>${esc(r.name)}${winner && r.peer === winner.peer ? ' <span class="dot" style="display:inline-block;background:var(--gold)"></span>' : ''}</td><td class="r">${r.done && r.ft ? fmt(r.ft) + _t(" sn") : r.done ? 'bitiremedi' : _t("yarışıyor…")}</td></tr>`).join('') + '</tbody></table>';
}
function raceMenu() { show('raceRes'); renderRaceRes(); $('rrTitle').textContent = RACE.done ? $('rrTitle').textContent : _t("Yarış sürüyor"); }
async function writeRaceStats(won, ft, tr) {
  if (!db || !me || !writeOk) return;
  try { const ref = db.doc('race/' + me); const cur = (await ref.get()).data() || {}; const b = Object.assign({}, typeof cur.b === 'object' && cur.b ? cur.b : {});
    if (ft && (!(+b[tr] > 0) || ft < +b[tr])) b[tr] = +ft.toFixed(3);
    await ref.set({ w: (+cur.w || 0) + (won ? 1 : 0), r: (+cur.r || 0) + 1, b, c: charIdx, at: Date.now() }); } catch {}
}
let raceBoard = [];
function subscribeRaceBoard() { if (!db) return; db.collection('race').limit(500).onSnapshot(s => { raceBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) })); ensureNames(raceBoard.map(r => r.id)); if (bTab === 'on') renderBoard(); renderLobby(); }, () => {}); }
function renderRaceBoard(body, note) {
  if (dbState !== 'ok') { body.innerHTML = ''; note.textContent = _t("Online sıralama bu görünümde kullanılamıyor."); return; }
  const rows = uniq(raceBoard.filter(r => +r.r > 0 && vis(r)).sort((a, b) => (+b.w || 0) - (+a.w || 0) || (+b.r || 0) - (+a.r || 0)), true);
  if (!rows.length) { body.innerHTML = ''; note.textContent = _t("Henüz online yarış yapılmadı. Bir arkadaşını çağır, ilk galibiyeti al!"); return; }
  body.innerHTML = _t("<table><thead><tr><th class=\"rk\">#</th><th>Oyuncu</th><th class=\"r\">Galibiyet</th><th class=\"r\">Yarış</th></tr></thead><tbody>") + rows.slice(0, 25).map((r, k) =>
    `<tr class="${r.id === me ? 'me' : ''}" data-u="${esc(r.id)}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? _t('Sen') : _t('Oyuncu')))}${crown(r)}</td><td class="r">${+r.w || 0}</td><td class="r">${+r.r || 0}</td></tr>`).join('') + '</tbody></table>';
  note.textContent = _t("Online yarışlarda ilk bitiren galibiyet alır.");
}
function renderLobby() {
  const st = $('lbStatus'), list = $('lbList');
  if (!room) { st.textContent = _t("Online yarış şu an kullanılamıyor. İnternet bağlantını kontrol edip yeniden dene."); list.innerHTML = ''; $('lbCount').textContent = ''; return; }
  if (!inLobby) return;
  const lob = room.peers().filter(p => p.kind === 'viewer' && kpOf(p) && ['lobby', 'race', 'done'].includes(kpOf(p).st));
  const waiting = lob.filter(p => kpOf(p).st === 'lobby'), racing = lob.filter(p => kpOf(p).st !== 'lobby');
  const left = RACE.rid && RACE.startPerf ? Math.ceil((RACE.startPerf - performance.now()) / 1000) : null;
  $('lbCount').textContent = left != null && left > 0 ? left : waiting.length >= 2 ? '…' : waiting.length + '/2';
  st.textContent = left != null && left > 0 ? _tf("Kilit açıldı! Yarış {0} sn içinde başlıyor: {1} ({2} m)", left, LEVELS[RACE.tr].name, LEVELS[RACE.tr].len) : waiting.length < 2 ? _t("Lobi kilitli. En az bir rakip daha bekleniyor; bir arkadaşını çağır, o da Online yarış'a girsin.") : _t("Yarış hazırlanıyor…");
  list.innerHTML = waiting.map(p => `<li${p.by && !p.sameTab ? ` data-u="${esc(p.by)}"` : ''}><span class="dot" style="background:${DOTS[kpOf(p).ch | 0] || '#888'}"></span>${esc(peerName(p))}<span class="sm" style="margin:0 0 0 auto">${esc(ROSTER[charIndex(kpOf(p).ch)].ad)}</span></li>`).join('') +
    (racing.length ? _tf("<li class=\"sm\">Şu an yarışta: {0} oyuncu</li>", racing.length) : '');
  const top = raceBoard.filter(r => +r.w > 0 && vis(r)).sort((a, b) => b.w - a.w).slice(0, 3);
  $('lbTop').textContent = top.length ? _t("Lider: ") + top.map(r => (names[r.id] || _t('Oyuncu')) + ' (' + r.w + ')').join(' · ') : '';
}
$('onlineBtn').onclick = () => { G.ac(); enterLobby(); };
$('lbLeave').onclick = leaveLobby;
$('rrLobby').onclick = () => { if (!RACE.done) { RACE.done = true; sendKp({ v: 2, st: 'done', ch: charIdx, fx: usableFx(), rid: RACE.rid, ft: 0 }); } G.setRemotes([]); RACE.on = false; enterLobby(); };
$('rrBack').onclick = () => { if (RACE.done) return; show(null); };

// ───────── Sonsuz Koşu: ödüllü reklamla bir can daha
$('rRevive').onclick = async () => {
  if (MODE !== 'endless' || ENDLESS.revived) return;
  const ok = await platform.rewarded('extra_life');
  if (!ok) { toast(_t("Reklam şu an hazır değil")); return; }
  ENDLESS.revived = true; ENDLESS.over = false; ENDLESS.lives += 1; $('rReviveRow').hidden = true;
  show(null); G.pause(false); toast(_t("Bir can daha! Devam et."));
};

// ───────── Ayarlar
function renderSettings() {
  const tog = (id, on) => $(id).setAttribute('aria-checked', on);
  tog('sSnd', soundOn); tog('sHap', hapOn); tog('sGhost', ghostOn);
  $('sName').value = store.get('name', '');
  $('qual').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === quality));
  $('sLang').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
  $('sBuyRow').hidden = !platform.isApp;
  $('sNoAds').hidden = !platform.state.canBuy || platform.state.noAds;
  $('sAdPrefs').hidden = !platform.isApp;
  $('sVer').textContent = _t("Sürüm ") + CONFIG.version + (platform.state.noAds ? _t(" · Reklamsız") : '');
}
function openSettings() { renderSettings(); push('settings'); }
$('setBtn').onclick = openSettings;
$('setBack').onclick = pop;
$('sLang').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.lang !== LANG) setLang(b.dataset.lang); };
$('sSnd').onclick = () => { soundOn = !soundOn; store.set('snd', soundOn); G.setSound(soundOn); renderSettings(); };
$('sHap').onclick = () => { hapOn = !hapOn; store.set('hap', hapOn); renderSettings(); if (hapOn) platform.haptic('light'); };
$('sGhost').onclick = () => { ghostOn = !ghostOn; store.set('ghost', ghostOn); renderSettings(); };
// ───────── Oyuncu kodu: oyun silinip kurulunca ya da telefon değişince adını ve rekorlarını geri almak için.
// Kod yalnız bu cihazda durur; sunucuda yalnız özeti (SHA-256) tutulur. Firestore kuralları özeti doğrulayarak taşımaya izin verir.
const RC_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function mySecret() { let v = store.get('rcS', ''); if (!/^[0-9A-Z]{12}$/.test(v)) { const a = new Uint32Array(12); crypto.getRandomValues(a); v = Array.from(a, x => RC_ABC[x % 32]).join(''); store.set('rcS', v); } return v; }
const hashOf = v => sha256hex('kp:' + v), myHash = () => hashOf(mySecret());
const fmtCode = v => v.match(/.{1,4}/g).join('-');
async function ensureRc() { if (backend.kind !== 'firebase' || !db || !me) return; const h = myHash(); try { const d = await db.doc('rc/' + h).get(); if (!d.exists) await db.doc('rc/' + h).set({ by: me, at: Date.now() }); } catch {} }
async function recoverWith(code) {
  const v = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (v.length !== 12) return 'bad'; if (v === mySecret()) return 'self';
  if (backend.kind !== 'firebase' || !db || !me) return 'off';
  const h = hashOf(v); let old;
  try { const d = await db.doc('rc/' + h).get(); if (!d.exists) return 'bad'; old = d.data().by; } catch { return 'off'; }
  if (!old || old === me) return 'self';
  try { await db.doc('claims/' + me).set({ from: h, s: v, at: Date.now() }); } catch { return 'off'; }
  // eski kayıttaki rekorları al (her bölümde daha iyi olan süre kalır)
  let canMove = false;
  try { const d = await db.doc('scores2/' + old).get(); const od = d.exists ? d.data() : null; const b = (od && od.b) || {}; canMove = !!(od && od.h === h);
    for (const k in b) { const t = +b[k]; if (LEVELS[k] && isFinite(t) && t > 0 && (best[k] == null || t < best[k])) best[k] = t; } store.set('best', best); } catch {}
  try { const d = await db.doc('endless/' + old).get(); const m = d.exists ? +d.data().m | 0 : 0; if (m > endlessBest) { endlessBest = m; store.set('endless', m); if (writeOk) db.doc('endless/' + me).set({ m, c: charIdx, p: isPremium() ? 1 : 0, at: Date.now() }).catch(() => {}); } } catch {}
  // eski adı bu cihaza taşı
  let nm = ''; try { const ps = await U.profiles([old]); nm = cleanName(ps && ps[old] && ps[old].name); } catch {}
  if (nm) { const k = nameKey(nm), mine = store.get('nameKey', '');
    try { await db.doc('names/' + k).set({ by: me, at: Date.now(), h: myHash() }); if (mine && mine !== k) db.doc('names/' + mine).delete().catch(() => {}); store.set('nameKey', k); } catch {}
    store.set('name', nm); names[me] = nm; $('sName').value = nm; if (U.setName) U.setName(nm).catch(() => {}); }
  if (canMove) { store.set('movedFrom', old); movedIds.add(old); } submit(); renderMenu(); renderBoard(); return 'ok';
}
$('sCode').onclick = () => { const v = mySecret(); $('sCodeV').textContent = fmtCode(v); $('sCodeBox').hidden = false; ensureRc(); };
$('sCodeCopy').onclick = async () => { try { await navigator.clipboard.writeText(fmtCode(mySecret())); toast(_t("Kod kopyalandı")); } catch { toast(_t("Kodu elle not al")); } };
$('sRecover').onclick = async () => { const r = await recoverWith($('sRecoverIn').value);
  toast(r === 'ok' ? _t("Adın ve rekorların bu cihaza taşındı.") : r === 'self' ? _t("Bu zaten bu cihazın kodu.") : r === 'bad' ? _t("Kod bulunamadı. Harfleri kontrol et.") : _t("Bağlantı yok, şimdi denenemedi."));
  if (r === 'ok') $('sRecoverIn').value = ''; };

// Oyuncu adları benzersiz: bir ad alınınca (büyük/küçük harf, boşluk ve Türkçe harf farkı gözetmeden) başkası aynısını alamaz.
async function claimName(v) {
  if (backend.kind !== 'firebase' || !db || !me) return 'ok';
  const old = store.get('nameKey', ''), k = v ? nameKey(v) : '';
  if (v && k.length < 2) return 'short';
  if (k && k !== old) {
    try { const d = await db.doc('names/' + k).get(); if (d.exists && d.data().by !== me) return 'taken'; if (!d.exists) await db.doc('names/' + k).set({ by: me, at: Date.now(), h: myHash() }); }
    catch { return 'err'; }
  }
  if (old && old !== k) db.doc('names/' + old).delete().catch(() => {});
  store.set('nameKey', k); return 'ok';
}
$('sName').onchange = async e => { const v = e.target.value.trim().slice(0, 16); if (v && !cleanName(v)) { e.target.value = store.get('name', ''); toast(_t("Bu ad kullanılamaz. Başka bir ad seç.")); return; }
  const r = await claimName(v);
  if (r !== 'ok') { e.target.value = store.get('name', ''); toast(r === 'taken' ? _t("Bu ad başka bir oyuncuda. Başka bir ad seç.") : r === 'short' ? _t("Ad en az 2 harf ya da rakam içermeli.") : _t("Bağlantı yok, ad şu an kaydedilemedi.")); return; }
  store.set('name', v); if (U && U.setName) { names[me] = v; U.setName(v).catch(() => {}); } toast(v ? _t("Adın kaydedildi") : _t("Ad temizlendi")); };
$('sNoAds').onclick = () => openShop();
$('sRestore').onclick = () => restorePurchases();
$('sAdPrefs').onclick = () => platform.privacyOptions();
$('sPrivacy').onclick = () => openLegal('privacy');
$('sTerms').onclick = () => openLegal('terms');
$('sDelete').onclick = () => ask(_t("Verilerini sil"), _t("Rekorların, hayalet koşuların, ayarların ve skor tablosundaki kayıtların silinecek. Bu işlem geri alınamaz."), _t('Sil'), async () => {
  if (backend.kind === 'firebase' && db && me) { await Promise.all(['scores2', 'daily', 'endless', 'race', 'profiles'].map(c => db.doc(c + '/' + me).delete().catch(() => {})));
    // sahibi olduğun bölüm rekorları (rekor hayaleti) da silinir
    if (store.get('nameKey', '')) { await db.doc('names/' + store.get('nameKey', '')).delete().catch(() => {}); store.set('nameKey', ''); }
    await db.doc('rc/' + myHash()).delete().catch(() => {}); await db.doc('claims/' + me).delete().catch(() => {});
    await Promise.all(LEVELS.map(async (_, i) => { try { const d = await db.doc('wr/' + i).get(); if (d.exists && d.data().by === me) { await db.doc('wr/' + i).delete(); delete wrCache[i]; } } catch {} })); }
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('kp2_')) localStorage.removeItem(k); } catch {}
  await platform.deleteData(); location.reload();
});

// ───────── Mağaza (yalnız uygulamada)
function openShop() {
  $('shopBuy').textContent = platform.state.price ? _t("Reklamları kaldır · ") + platform.state.price : _t("Reklamları kaldır");
  $('shopBuy').disabled = !platform.state.canBuy; push('shop');
}
$('shopBtn').onclick = openShop;
$('shopClose').onclick = pop;
$('shopBuy').onclick = async () => {
  $('shopBuy').disabled = true; const r = await platform.buyNoAds(); $('shopBuy').disabled = false;
  if (r && r.ok) { toast(_t("Teşekkürler! Reklamlar kaldırıldı.")); pop(); renderMenu(); }
  else if (!(r && r.cancelled)) toast(_t("Satın alma tamamlanamadı. Daha sonra tekrar dene."));
};
async function restorePurchases() { const r = await platform.restore(); toast(r && (r.noAds || r.premium) ? _t("Satın alımın geri yüklendi") : _t("Geri yüklenecek satın alım bulunamadı")); renderSettings(); renderMenu(); }
$('shopRestore').onclick = () => restorePurchases();
$('shopTerms').onclick = () => openLegal('terms');
$('shopPrivacy').onclick = () => openLegal('privacy');
let lastPrem = null;
platform.onState(() => { if (lastPrem !== isPremium()) { lastPrem = isPremium(); if (Object.keys(best).length) submit(); } if (!isPremium()) charIdx = usableChar(charIdx);
  if (look) buildChr(); else { if (!isPremium()) G.setChar(charIdx); G.setFx(usableFx()); }
  if (!$('menu').hidden) renderMenu(); if (!$('settings').hidden) renderSettings(); });

// ───────── Premium (aylık abonelik)
// Premium ekranı, açıldığı ana göre başlık seçer: oyuncu neyi istediyse önce onu görsün.
const PREM_WHY = {
  world: [_t("Altın Tapınak seni bekliyor"), _t("8 yeni bölüm, gün batımında altın bir tapınakta. Yalnız Premium üyelere açık.")],
  ghost: [_t("Rekoru koşanla yarış"), _t("Her bölümde dünya rekorunu koşan oyuncunun hayaleti yanında koşar. Nerede kazandığını gör.")],
  skip: [_t("Takıldın mı?"), _t("Premium'da her gün bir bölümü reklam izlemeden atlayabilir, sonra dönüp madalyasını alabilirsin.")],
  char: [_t("Öne çık"), _t("Özel karakterler ve ışıltılar; online yarışta herkes görür.")],
};
function openPremium(why) {
  const st = platform.state, owned = !!st.premium, w = PREM_WHY[why];
  $('premH').textContent = owned ? 'Premium' : w ? w[0] : 'Premium'; $('premSub').textContent = owned ? _t("Tüm ayrıcalıkların açık. İyi koşular!") : w ? w[1] : _t("Altın Tapınak, rekor hayaleti ve özel karakterler.");
  $('premPrice').textContent = owned ? _t('Premium üyesin. Teşekkürler!') : st.premiumPrice ? _tf('{0} / ay · istediğin zaman iptal edebilirsin', st.premiumPrice) : '';
  const canBuy = platform.isApp && st.canSub && !owned;
  $('premBuy').hidden = !canBuy;
  $('premLegal').hidden = !platform.isApp;
  const note = PREVIEW && !owned ? (isPremium() ? _t('Bu önizlemede Premium açık. Satın alma uygulamada.') : _t('Bu bir önizleme. Satın alma uygulamada; burada Premium\'u ücretsiz deneyebilirsin.'))
    : !platform.isApp ? _t('Premium üyelik iOS ve Android uygulamasından satın alınır. Uygulamada aldığın üyelik aynı mağaza hesabıyla her cihazında geçerli.')
    : !owned && !st.canSub ? _t('Mağazaya şu an ulaşılamıyor. Biraz sonra yeniden dene.') : '';
  $('premNote').textContent = note; $('premNote').hidden = !note;
  $('premRestore').hidden = !platform.isApp;
  $('premTry').hidden = !(PREVIEW && !isPremium());
  $('premCta').hidden = !$('premPrice').textContent && $('premBuy').hidden && $('premTry').hidden;
  const ids = ROSTER.map((r, i) => (r.premium ? i : -1)).filter(i => i >= 0);
  $('premGal').innerHTML = ids.map(i => `<button data-c="${i}" class="pc" style="--c:${DOTS[i]}" aria-label="${_tf('{0} karakterine bak', esc(ROSTER[i].ad))}"><span class="pimg" data-p="${i}"></span><span class="pcn">${esc(ROSTER[i].ad)}</span></button>`).join('');
  push('prem'); paintPortraits($('prem'));
}
// Premium ekranındaki portreye dokununca o karakter, karakter ekranında yakından gösterilir
$('premGal').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = +b.dataset.c; pop(); if (look) { look.c = c; G.setChar(c); syncChr(); } else openChr(c); });
$('premTry').onclick = () => { previewUnlocked = true; pop(); if (!look) G.setFx(usableFx()); toast(_t('Önizlemede Premium açıldı. Karakterleri ve efektleri dene!')); };
$('premBtn').onclick = () => openPremium();
$('premClose').onclick = pop;
$('premTerms').onclick = () => openLegal('terms');
$('premPrivacy').onclick = () => openLegal('privacy');
$('premRestore').onclick = () => restorePurchases();
$('premBuy').onclick = async () => {
  $('premBuy').disabled = true; const r = await platform.buyPremium(); $('premBuy').disabled = false;
  if (r && r.ok) { toast(_t('Premium açıldı! Altın Tapınak, rekor hayaleti ve yeni karakterlerin hazır.')); pop(); if (!look) G.setFx(usableFx()); renderMenu(); }
  else if (!(r && r.cancelled)) toast(_t('Satın alma tamamlanamadı. Daha sonra tekrar dene.'));
};

// ───────── Yasal metinler ve onay
function openLegal(kind) { $('legalTitle').textContent = kind === 'privacy' ? _t("Gizlilik politikası") : _t("Kullanım şartları"); $('legalBody').innerHTML = (kind === 'privacy' ? PRIVACY : TERMS)(CONFIG); $('legalBody').scrollTop = 0; push('legal'); }
$('legalBack').onclick = pop;
let cfFn = null;
function ask(title, text, yes, fn) { $('cfTitle').textContent = title; $('cfText').textContent = text; $('cfYes').textContent = yes; cfFn = fn; push('confirm'); }
$('cfYes').onclick = () => { const f = cfFn; cfFn = null; pop(); if (f) f(); };
$('cfNo').onclick = () => { cfFn = null; pop(); };

// ───────── İlk açılış tanıtımı
const ONB = [
  [_t("Koş, zıpla, uç"), _t("Üç dünya ve uzun parkurlarda kırk bir ücretsiz bölüm, Premium üyelere sekiz bölüm daha. Her bölümde altın madalya için bir süre hedefi var."),
    '<svg viewBox="0 0 180 140" class="art"><rect x="10" y="100" width="50" height="14" rx="4" fill="#4ade80"/><rect x="80" y="78" width="40" height="14" rx="4" fill="#f97316"/><rect x="138" y="56" width="34" height="14" rx="4" fill="#60a5fa"/><path d="M40 92 Q70 40 98 70" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 7" stroke-linecap="round"/><circle cx="40" cy="86" r="10" fill="#ffc83d"/></svg>'],
  [_t("Kafanı da kullan"), _t("Bazı bölümler bulmaca gibi: anahtarı topla, lambaları doğru sırayla yak, gizli yolu bul."),
    '<svg viewBox="0 0 180 140" class="art"><circle cx="50" cy="70" r="16" fill="#facc15"/><circle cx="90" cy="70" r="16" fill="#334155"/><circle cx="130" cy="70" r="16" fill="#facc15"/><text x="50" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#1e293b">1</text><text x="130" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#1e293b">2</text><text x="90" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#94a3b8">?</text></svg>'],
  [_t("Arkadaşlarınla yarış"), _t("Günün Parkuru herkese aynı. Online yarışta ilk bitiren kazanır ve sıralamada yükselir."),
    '<svg viewBox="0 0 180 140" class="art"><rect x="70" y="40" width="40" height="70" rx="6" fill="#ffc83d"/><rect x="24" y="64" width="40" height="46" rx="6" fill="#cbd5e1"/><rect x="116" y="80" width="40" height="30" rx="6" fill="#d97706"/><text x="90" y="80" font-size="26" text-anchor="middle" font-weight="900" fill="#1e293b">1</text></svg>'],
];
let onbI = 0;
function renderOnb() { const [h, p, art] = ONB[onbI]; $('onbSc').innerHTML = `<div>${art}<h2>${h}</h2><p class="sub">${p}</p></div>`; $('onbDots').innerHTML = ONB.map((_, i) => `<i class="${i === onbI ? 'on' : ''}"></i>`).join(''); $('onbNext').textContent = onbI === ONB.length - 1 ? _t("Başla") : _t('Devam'); }
function endOnb() { store.set('onb', 1); renderMenu(); show('menu'); }
$('onbNext').onclick = () => { if (onbI < ONB.length - 1) { onbI++; renderOnb(); } else endOnb(); };
$('onbSkip').onclick = endOnb;

// ───────── Geri tuşu (Android) ve Esc: açık katmanı kapatır. Ana menüdeyse false döner, kabuk uygulamadan çıkar.
const KP = window.KP = {
  back() {
    if (cur === 'chr') { closeChr(); return true; }
    if (['settings', 'prem', 'shop', 'legal', 'confirm'].includes(cur)) { if (cur === 'confirm') cfFn = null; pop(); return true; }
    if (cur === 'levels' || cur === 'board') { show('menu'); return true; }
    if (cur === 'onb') { endOnb(); return true; }
    if (cur === 'lobby') { leaveLobby(); return true; }
    if (cur === 'pause') { resume(); return true; }
    if (cur === 'result') { toMenu(); return true; }
    if (cur === 'raceRes') { if (!RACE.done) show(null); return true; }
    if (G.mode === 'play' && cur == null) { openPause(); return true; }
    return false;
  },
};

// ───────── açılış
platform.init();
renderMenu();
if (!store.get('onb', 0)) { renderOnb(); show('onb'); } else show('menu');
initDb().then(() => { subscribeRaceBoard(); subscribeModeBoards(); }); initRoom();
