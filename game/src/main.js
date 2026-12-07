// Arayüz: menü, HUD, sonuç, skor tablosu (web) + Flutter köprüsü (window.KPHost / window.KP)
import { createGame, LEVELS } from './engine.js';
import { makeDaily, makeEndless, dayKey } from './tracks.js';
import { WORLDS } from './world.js';
import { platform } from './platform.js';
import { CONFIG } from './config.js';
import { PRIVACY, TERMS } from './legal.js';
import { backend } from './backend.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const fmt = s => Math.max(0, s).toFixed(2).replace('.', ',');
const store = { get(k, d) { try { const v = localStorage.getItem('kp2_' + k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kp2_' + k, JSON.stringify(v)); } catch {} } };
const GROUPS = [...WORLDS.slice(0, 3).map((w, i) => ({ name: w.name, from: i * 10, to: i * 10 + 10 })), { name: 'Uzun Parkurlar', from: 30, to: LEVELS.length }];
const coarse = matchMedia('(pointer:coarse)').matches;
document.documentElement.classList.toggle('app', platform.isApp);

const best = store.get('best', {}), ghosts = store.get('ghosts', {});
let quality = store.get('q', coarse ? 1 : 2), ghostOn = store.get('ghost', true), charIdx = store.get('char', 0), selLevel = Math.min(store.get('sel', 0), LEVELS.length - 1), selWorld = selLevel >= 30 ? 3 : Math.floor(selLevel / 10);
let soundOn = store.get('snd', true), hapOn = store.get('hap', true), skipped = store.get('skip', {});
const DOTS = ['#9aa6b2', '#e9edf1', '#d9542b', '#3b2a6e'];
const MED = [['Altın', 'var(--gold)'], ['Gümüş', 'var(--silver)'], ['Bronz', 'var(--bronze)'], ['Madalyasız', 'transparent']];
const medalOf = (i, s) => s == null ? -1 : s <= LEVELS[i].medals[0] ? 0 : s <= LEVELS[i].medals[1] ? 1 : s <= LEVELS[i].medals[2] ? 2 : 3;

let toastT = 0, tipT = 0;
const toast = m => { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1700); };
const tip = m => { const el = $('tip'); el.textContent = m; el.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => el.style.opacity = 0, 8000); };

const G = createGame({ canvas: $('c'), quality, coarse, onEvent });
G.setChar(charIdx); G.setSound(soundOn);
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
  $('time').textContent = fmt(G.runT); if (MODE === 'endless') { ENDLESS.max = Math.max(ENDLESS.max, G.progress); } const x = RACE.on ? RACE.hud : MODE === 'endless' ? `${Math.floor(ENDLESS.max)} m · Can ${Math.max(0, ENDLESS.lives - G.deaths)}` : G.extraText(); const ex = $('extra'); ex.hidden = !x; ex.textContent = x;
});

// ───────── menü
function unlocked(i) { return i === 0 || i >= 30 || best[i - 1] != null || !!skipped[i - 1]; }
function renderMenu() {
  $('chars').innerHTML = G.CH.map((c, i) => `<button data-c="${i}" aria-pressed="${i === charIdx}"><span class="dot" style="background:${DOTS[i]}"></span><span>${esc(c.ad)}</span></button>`).join('');
  $('worlds').innerHTML = GROUPS.map((w, i) => `<button data-w="${i}" aria-pressed="${i === selWorld}">${i < 3 ? (i + 1) + '. ' : ''}${esc(w.name)}</button>`).join('');
  const lv = []; const G0 = GROUPS[selWorld]; for (let i = G0.from; i < G0.to; i++) { const L = LEVELS[i], md = medalOf(i, best[i]);
    lv.push(`<button data-l="${i}" class="${i === selLevel ? 'sel' : ''}" ${unlocked(i) ? '' : 'disabled'} aria-label="Bölüm ${i + 1}: ${esc(L.name)}" title="${esc(L.name)}">${L.brain ? '<span class="br">zekâ</span>' : L.track ? `<span class="br">${L.len} m</span>` : ''}${md >= 0 && md < 3 ? `<span class="m" style="background:${MED[md][1]}"></span>` : ''}<span class="n">${i + 1}</span><span class="t">${best[i] != null ? fmt(best[i]) + ' sn' : unlocked(i) ? esc(L.name) : 'kilitli'}</span></button>`); }
  $('lvls').innerHTML = lv.join('');
  $('qual').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === quality));
  const done = LEVELS.filter((_, i) => i < 30 && best[i] != null).length;
  $('totalLine').textContent = done === 30 ? 'Toplam: ' + fmt(LEVELS.slice(0, 30).reduce((a, _, i) => a + best[i], 0)) + ' sn' : done + '/30 bölüm tamam';
  const started = Object.keys(best).length > 0;
  $('play').textContent = (started ? 'Devam et · ' : 'Oyna · ') + (selLevel + 1) + '. ' + LEVELS[selLevel].name;
  $('endlessLine').textContent = endlessBest ? 'Rekorun ' + endlessBest + ' m' : '3 canla en uzağa';
  $('shopBtn').hidden = !(platform.isApp && platform.state.canBuy && !platform.state.noAds);
}
$('chars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; charIdx = +b.dataset.c; store.set('char', charIdx); G.setChar(charIdx); renderMenu(); });
$('worlds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; selWorld = +b.dataset.w; const first = GROUPS[selWorld].from; if (unlocked(first)) { selLevel = first; store.set('sel', selLevel); G.menu(selLevel); } renderMenu(); });
$('lvls').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; selLevel = +b.dataset.l; store.set('sel', selLevel); G.menu(selLevel); renderMenu(); });
$('qual').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; quality = +b.dataset.q; store.set('q', quality); G.setQuality(quality); renderMenu(); });
const OVS = ['menu', 'levels', 'settings', 'shop', 'legal', 'confirm', 'onb', 'result', 'pause', 'board', 'lobby', 'raceRes'];
let cur = null; const stack = [];
function show(id) { cur = id; stack.length = 0; for (const o of OVS) $(o).hidden = o !== id; platform.banner(id === 'menu' || id === 'levels'); }
// Üst katman: altındaki ekranı hatırlar, kapatınca ona döner.
function push(id) { stack.push(cur); cur = id; for (const o of OVS) $(o).hidden = o !== id; platform.banner(false); }
function pop() { const prev = stack.length ? stack.pop() : 'menu'; cur = prev; for (const o of OVS) $(o).hidden = o !== prev; platform.banner(prev === 'menu' || prev === 'levels'); if (prev === 'menu') renderMenu(); }
function startPlay(i) {
  MODE = 'level'; selLevel = i; store.set('sel', i); G.setGhost(ghostOn ? ghosts[i] : null); G.play(i);
  show(null); $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false;
  $('lvlName').textContent = (i + 1) + ' · ' + LEVELS[i].name; const b = best[i]; $('pb').textContent = b != null ? 'Rekor ' + fmt(b) : ''; $('pb').hidden = b == null;
}
function toMenu() { MODE = 'level'; $('hud').hidden = true; $('touch').hidden = true; $('tip').hidden = true; G.menu(selLevel); renderMenu(); show('menu'); }
$('play').onclick = () => { G.ac(); startPlay(selLevel); };
$('levelsBtn').onclick = () => { renderMenu(); show('levels'); };
$('lvBack').onclick = () => show('menu');
$('lvPlay').onclick = () => { G.ac(); startPlay(selLevel); };
function openPause() { if (RACE.on) { if (!document.hidden) raceMenu(); return; } if (G.mode !== 'play' || G.finished || G.paused) return; G.pause(true); $('pSkipRow').hidden = !(MODE === 'level' && G.deaths >= 8 && G.li < 29 && !unlocked(G.li + 1) && platform.rewardedAvailable()); $('pInfo').textContent = `${G.li + 1} · ${G.L.name} · ${fmt(G.runT)} sn, ${G.deaths} düşüş`; $('pGhost').textContent = 'Hayalet: ' + (ghostOn ? 'açık' : 'kapalı'); show('pause'); }
const resume = () => { show(null); G.pause(false); };
$('hudBtn').onclick = openPause; $('pResume').onclick = resume;
$('pRestart').onclick = () => { show(null); if (MODE !== 'level') { startMode(MODE); return; } G.setGhost(ghostOn ? ghosts[G.li] : null); G.restart(); };
$('pGhost').onclick = () => { ghostOn = !ghostOn; store.set('ghost', ghostOn); $('pGhost').textContent = 'Hayalet: ' + (ghostOn ? 'açık' : 'kapalı'); };
$('pMenu').onclick = toMenu; $('rMenu').onclick = toMenu;
$('rAgain').onclick = () => { show(null); if (MODE !== 'level') { startMode(MODE); return; } G.setGhost(ghostOn ? ghosts[G.li] : null); G.restart(); };
$('rNext').onclick = async () => { if (MODE !== 'level') { toMenu(); return; } const n = G.li + 1; await platform.betweenLevels(); if (n < LEVELS.length) startPlay(n); else toMenu(); };
$('pSet').onclick = () => openSettings();
$('pSkip').onclick = async () => { const i = G.li; const ok = await platform.rewarded('skip_level'); if (!ok) { toast('Reklam şu an hazır değil'); return; } skipped[i] = 1; store.set('skip', skipped); toast('Bölüm atlandı. Sonra dönüp madalyasını alabilirsin.'); startPlay(i + 1); };
let lastShare = '';
$('rCopy').onclick = async () => { const r = await platform.share(lastShare + (CONFIG.siteUrl ? ' ' + CONFIG.siteUrl : '')); if (r === 'copied') toast('Kopyalandı. Arkadaşına meydan oku!'); else if (r === false) toast('Paylaşılamadı'); };

function onFinish(e) {
  if (RACE.on) { raceFinished(e); return; }
  if (MODE === 'daily' || e.level < 0) { dailyFinished(e); return; }
  const i = e.level, time = e.time, prev = best[i], pb = prev == null || time < prev, md = medalOf(i, time);
  if (skipped[i]) { delete skipped[i]; store.set('skip', skipped); }
  if (pb) { best[i] = time; store.set('best', best); ghosts[i] = e.ghost; store.set('ghosts', ghosts); submit(); }
  setTimeout(() => {
    show('result'); $('rReviveRow').hidden = true; $('rAgain').textContent = 'Tekrar dene'; const L = LEVELS[i];
    $('rTitle').textContent = `${i + 1} · ${L.name} tamam`; $('rTime').textContent = fmt(time) + ' sn';
    $('rMedal').innerHTML = `<i style="background:${MED[md][1]};${md === 3 ? 'border:2px dashed var(--mut)' : ''}"></i>${MED[md][0]}`;
    $('rPb').textContent = pb ? (prev == null ? 'İlk bitiriş!' : 'Yeni rekor! ' + fmt(prev - time) + ' sn daha hızlı') : 'Rekorun ' + fmt(prev) + ' sn · ' + fmt(time - prev) + ' sn geridesin';
    $('rDeaths').textContent = e.deaths; $('rBest').textContent = fmt(best[i]) + ' sn'; $('rRank').textContent = rankOf(i) || '–';
    const nxt = md > 0 ? `Sıradaki hedef: ${MED[md - 1][0].toLowerCase()} için ${fmt(L.medals[md - 1])} sn.` : 'Altın senin. Şimdi tablodakileri geç.';
    $('rGoals').textContent = `Altın ${fmt(L.medals[0])} · Gümüş ${fmt(L.medals[1])} · Bronz ${fmt(L.medals[2])} sn. ${nxt}`;
    $('rNext').textContent = i + 1 < LEVELS.length ? 'Sonraki bölüm' : 'Menüye dön';
    lastShare = `Kasaba Parkuru · ${i + 1}. bölüm (${L.name}): ${fmt(time)} sn · ${MED[md][0]} · ${e.deaths} düşüş. Geçebilir misin?`;
  }, 1500);
}

// ───────── girdi
addEventListener('keydown', e => {
  if (G.mode !== 'play' || G.paused) { if (e.code === 'Escape') KP.back(); if (e.code === 'Enter' && !$('result').hidden) $('rNext').click(); return; }
  G.input.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) G.jumpPress();
  if (e.code === 'KeyR' && !RACE.on) { if (MODE !== 'level') startMode(MODE); else { G.setGhost(ghostOn ? ghosts[G.li] : null); G.restart(); } }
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
  $('ctrlHelp').textContent = 'Ekranın solunda parmağını kaydırarak yürü, sağdaki düğmeyle zıpla, sağda sürükleyerek kamerayı çevir.';
}

// ───────── ortak skor tablosu (yalnız web sürümü)
let db = null, U = null, me = null, scores = [], names = {}, bTab = 'tot', dbState = 'loading', writeQ = Promise.resolve(), writeOk = true;
function myDoc() { const n = LEVELS.filter((_, i) => i < 30 && best[i] != null).length; const b = {}; for (const k in best) b[k] = best[k];
  return { c: charIdx, b, n, tot: n === 30 ? +LEVELS.slice(0, 30).reduce((a, _, i) => a + best[i], 0).toFixed(3) : null, at: Date.now() }; }
function submit() { if (!db || !me || !writeOk) return; const d = myDoc(); writeQ = writeQ.then(() => db.doc('scores2/' + me).set(d)).catch(err => { if (err && err.code === 'invalid_argument') { writeOk = false; renderBoard(); } }); }
async function initDb() {
  try {
    [db, U] = await Promise.all([backend.use('db'), backend.use('user')]); if (!db || !U) throw 0; me = await U.id(); if (!me) throw 0;
    if (U.setName && store.get('name', '')) U.setName(store.get('name', '')).catch(() => {});
    const to = setTimeout(() => { if (dbState === 'loading') { dbState = 'slow'; renderBoard(); } }, 10000);
    db.collection('scores2').limit(500).onSnapshot(async snap => {
      clearTimeout(to); dbState = 'ok';
      scores = snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) })).filter(r => r && typeof r.b === 'object' && r.b);
      const mine = scores.find(r => r.id === me); let changed = !mine;
      if (mine) for (const k in mine.b) { const v = +mine.b[k]; if (isFinite(v) && v > 0 && LEVELS[k] && (best[k] == null || v < best[k])) best[k] = v; }
      if (mine) for (const k in best) if (mine.b[k] == null || best[k] < +mine.b[k]) changed = true;
      store.set('best', best); if (changed && Object.keys(best).length) submit();
      const ids = scores.map(r => r.id); try { const ps = await U.profiles(ids); for (const id of ids) names[id] = (ps && ps[id] && ps[id].name) || ''; } catch {}
      renderBoard(); if (!$('menu').hidden) renderMenu();
    }, () => { clearTimeout(to); dbState = 'off'; renderBoard(); });
  } catch { dbState = 'off'; renderBoard(); }
}
const sumB = (r, from = 0, to = 30) => { let s = 0; for (let i = from; i < to; i++) s += +r.b[i] || 0; return s; };
const cntB = (r, from = 0, to = 30) => { let n = 0; for (let i = from; i < to; i++) if (+r.b[i] > 0) n++; return n; };
function sorted(tab) {
  if (tab[0] === 't' || tab[0] === 'w') { const [a, b] = tab === 'tot' ? [0, 30] : [(+tab[1]) * 10, (+tab[1]) * 10 + 10];
    return scores.filter(r => cntB(r, a, b) > 0).sort((x, y) => (cntB(y, a, b) - cntB(x, a, b)) || (sumB(x, a, b) - sumB(y, a, b))); }
  return scores.filter(r => +r.b[tab] > 0).sort((a, b) => +a.b[tab] - +b.b[tab]);
}
function rankOf(i) { if (dbState !== 'ok') return ''; const s = sorted(String(i)); const k = s.findIndex(r => r.id === me); return k >= 0 ? (k + 1) + ' / ' + s.length : ''; }
$('bTabs').innerHTML = `<button data-t="on" aria-pressed="false">Online yarış</button><button data-t="daily" aria-pressed="false">Günün Parkuru</button><button data-t="endless" aria-pressed="false">Sonsuz Koşu</button><button data-t="tot" aria-pressed="true">Toplam</button>` + WORLDS.slice(0, 3).map((w, i) => `<button data-t="w${i}" aria-pressed="false">${esc(w.name)}</button>`).join('');
$('bLevel').innerHTML = '<option value="">Bölüm seç…</option>' + LEVELS.map((L, i) => `<option value="${i}">${i + 1}. ${esc(L.name)}</option>`).join('');
$('bTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; bTab = b.dataset.t; $('bLevel').value = ''; $('bTabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderBoard(); });
$('bLevel').addEventListener('change', e => { if (e.target.value === '') return; bTab = e.target.value; $('bTabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', false)); renderBoard(); });
function renderBoard() {
  const body = $('bBody'), note = $('bNote');
  if (bTab === 'on') { renderRaceBoard(body, note); return; }
  if (bTab === 'daily' || bTab === 'endless') { renderModeBoard(body, note, bTab); return; }
  if (dbState === 'off') { body.innerHTML = ''; note.textContent = 'Ortak skor tablosu bu görünümde kullanılamıyor. Rekorların bu cihazda saklanıyor.'; return; }
  if (dbState === 'loading') { body.innerHTML = ''; note.textContent = 'Tablo yükleniyor…'; return; }
  const rows = sorted(bTab); const agg = bTab[0] === 't' || bTab[0] === 'w'; const [a, b] = bTab === 'tot' ? [0, 30] : bTab[0] === 'w' ? [(+bTab[1]) * 10, (+bTab[1]) * 10 + 10] : [0, 0];
  if (!rows.length) { body.innerHTML = ''; note.textContent = 'Henüz kimse burada süre bırakmadı. İlk sen ol!'; return; }
  body.innerHTML = `<table><thead><tr><th class="rk">#</th><th>Oyuncu</th><th>Karakter</th>${agg ? '<th class="r">Bölüm</th>' : ''}<th class="r">${agg ? 'Toplam' : 'Süre'}</th></tr></thead><tbody>` +
    rows.slice(0, 25).map((r, k) => { const ci = Math.max(0, Math.min(3, +r.c || 0)); const tm = agg ? fmt(sumB(r, a, b)) : fmt(+r.b[bTab]); const md = agg ? -1 : medalOf(+bTab, +r.b[bTab]);
      return `<tr class="${r.id === me ? 'me' : ''}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? 'Sen' : 'Oyuncu'))}</td><td>${esc(G.CH[ci].ad)}</td>${agg ? `<td class="r">${cntB(r, a, b)}/${b - a}</td>` : ''}<td class="r">${md >= 0 && md < 3 ? `<span class="dot" style="display:inline-block;background:${MED[md][1]}"></span> ` : ''}${tm} sn</td></tr>`; }).join('') + '</tbody></table>';
  note.textContent = (dbState === 'slow' ? 'Tablo güncel olmayabilir. ' : '') + (writeOk ? (backend.kind === 'claude' ? 'Tablo, bu sayfayı paylaştığın herkesle ortak. ' : 'Tablo tüm oyuncularla ortak. ') + 'Toplamda önce bitirilen bölüm sayısına, sonra süreye bakılır.' : 'Skorun tabloya yazılamadı: sayfanın sahibinden "Katkıda bulunan" erişimi iste.');
}
$('boardBtn').onclick = () => { show('board'); renderBoard(); };
$('bClose').onclick = () => show('menu');



// ───────── Modlar: Günün Parkuru ve Sonsuz Koşu
let MODE = 'level';
const ENDLESS = { max: 0, over: false, lives: 3, revived: false };
let dailyBest = store.get('daily', null), endlessBest = store.get('endless', 0), dailyBoard = [], endlessBoard = [];
function startMode(kind) {
  MODE = kind; G.setGhost(null); show(null);
  const L = kind === 'daily' ? makeDaily() : makeEndless(Date.now());
  if (kind === 'endless') { ENDLESS.max = 0; ENDLESS.over = false; ENDLESS.lives = 3; ENDLESS.revived = false; }
  G.play(L); $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false;
  $('lvlName').textContent = L.name + (kind === 'daily' ? ' · ' + L.len + ' m' : '');
  const today = dailyBest && dailyBest.d === dayKey() ? dailyBest.t : null;
  $('pb').textContent = kind === 'daily' ? (today != null ? 'Bugünkü rekor ' + fmt(today) : '') : endlessBest ? 'Rekor ' + endlessBest + ' m' : ''; $('pb').hidden = !$('pb').textContent;
}
function onEndlessDeath(n) {
  if (n < ENDLESS.lives || ENDLESS.over) return; ENDLESS.over = true; G.pause(true);
  const dist = Math.floor(ENDLESS.max), pb = dist > endlessBest; if (pb) { endlessBest = dist; store.set('endless', dist); }
  if (db && me && writeOk && pb) db.doc('endless/' + me).set({ m: dist, c: charIdx, at: Date.now() }).catch(() => {});
  setTimeout(() => modeResult('Sonsuz Koşu bitti', dist + ' m', pb ? 'Yeni rekor!' : 'Rekorun ' + endlessBest + ' m', `Süre ${fmt(G.runT)} sn · ${ENDLESS.lives} can kullanıldı`,
    `Kasaba Parkuru · Sonsuz Koşu: ${dist} metre gittim. Geçebilir misin?`, rankIn(sortedEndless())), 900);
}
function dailyFinished(e) {
  const key = dayKey(), prev = dailyBest && dailyBest.d === key ? dailyBest.t : null, pb = prev == null || e.time < prev;
  if (pb) { dailyBest = { d: key, t: e.time }; store.set('daily', dailyBest); if (db && me && writeOk) db.doc('daily/' + me).set({ d: key, t: e.time, c: charIdx, at: Date.now() }).catch(() => {}); }
  setTimeout(() => modeResult('Günün Parkuru tamam', fmt(e.time) + ' sn', pb ? (prev == null ? 'Bugünün ilk bitirişi!' : 'Yeni rekor! ' + fmt(prev - e.time) + ' sn daha hızlı') : 'Bugünkü rekorun ' + fmt(prev) + ' sn',
    `${e.deaths} düşüş · Yarın yeni parkur`, `Kasaba Parkuru · Günün Parkuru (${key}): ${fmt(e.time)} sn. Geçebilir misin?`, rankIn(sortedDaily())), 1500);
}
function modeResult(title, big, pbText, goals, share, rank) {
  show('result'); $('rTitle').textContent = title; $('rTime').textContent = big; $('rMedal').innerHTML = ''; $('rPb').textContent = pbText;
  $('rDeaths').textContent = G.deaths; $('rBest').textContent = MODE === 'endless' ? endlessBest + ' m' : fmt(dailyBest.t) + ' sn'; $('rRank').textContent = rank || '–';
  $('rReviveRow').hidden = !(MODE === 'endless' && !ENDLESS.revived && platform.rewardedAvailable());
  $('rGoals').textContent = goals; $('rNext').textContent = 'Menüye dön'; $('rAgain').textContent = MODE === 'endless' ? 'Yeni koşu' : 'Tekrar dene'; lastShare = share;
}
const sortedDaily = () => dailyBoard.filter(r => r.d === dayKey() && +r.t > 0).sort((a, b) => a.t - b.t);
const sortedEndless = () => endlessBoard.filter(r => +r.m > 0).sort((a, b) => b.m - a.m);
function rankIn(rows) { const k = rows.findIndex(r => r.id === me); return k >= 0 ? (k + 1) + ' / ' + rows.length : ''; }
function subscribeModeBoards() { if (!db) return;
  db.collection('daily').limit(500).onSnapshot(s => { dailyBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) })); ensureNames(dailyBoard.map(r => r.id)); if (bTab === 'daily') renderBoard(); }, () => {});
  db.collection('endless').limit(500).onSnapshot(s => { endlessBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) })); ensureNames(endlessBoard.map(r => r.id)); if (bTab === 'endless') renderBoard(); }, () => {}); }
async function ensureNames(ids) { if (!U) return; const need = ids.filter(id => !(id in names)); if (!need.length) return; try { const ps = await U.profiles(need); for (const id of need) names[id] = (ps && ps[id] && ps[id].name) || ''; } catch {} if (!$('board').hidden) renderBoard(); }
function renderModeBoard(body, note, kind) {
  if (dbState !== 'ok') { body.innerHTML = ''; note.textContent = 'Ortak tablo bu görünümde kullanılamıyor.'; return; }
  const rows = kind === 'daily' ? sortedDaily() : sortedEndless();
  if (!rows.length) { body.innerHTML = ''; note.textContent = kind === 'daily' ? 'Bugün henüz kimse Günün Parkuru\'nu bitirmedi. İlk sen ol!' : 'Henüz sonsuz koşu yapan yok.'; return; }
  body.innerHTML = `<table><thead><tr><th class="rk">#</th><th>Oyuncu</th><th class="r">${kind === 'daily' ? 'Süre' : 'Mesafe'}</th></tr></thead><tbody>` + rows.slice(0, 25).map((r, k) =>
    `<tr class="${r.id === me ? 'me' : ''}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? 'Sen' : 'Oyuncu'))}</td><td class="r">${kind === 'daily' ? fmt(+r.t) + ' sn' : (+r.m | 0) + ' m'}</td></tr>`).join('') + '</tbody></table>';
  note.textContent = kind === 'daily' ? 'Günün Parkuru her gün gece yarısı değişir; tablo yalnız bugünün sürelerini gösterir.' : 'Sonsuz Koşu: 3 canla gidilen en uzun mesafe.';
}
$('dailyBtn').onclick = () => { G.ac(); startMode('daily'); };
$('endlessBtn').onclick = () => { G.ac(); startMode('endless'); };

// ───────── Online yarış (room: canlı katılımcılar, db: kalıcı yarış sıralaması)
const RACE = { on: false, rid: null, tr: 0, startPerf: 0, ent: [], done: false, ft: null, statsFor: null, hud: '', lastSend: 0, endAt: 0, final: null };
let room = null, myPeer = null, inLobby = false, myHost = null, seenHost = '', lobbyTimer = 0, raceRows = [];
const COUNTDOWN = 10000; // 2+ oyuncu olunca bekleme süresi (ms)
const kpOf = p => (p && p.presence && typeof p.presence.kp === 'object' && p.presence.kp) || null;
const peerName = p => (p.isMe ? 'Sen' : (p.by && names[p.by]) || 'Oyuncu');
async function initRoom() {
  try { room = await backend.use('room'); if (!room) throw 0;
    room.onPeers(ch => { for (const p of ch.peers) if (p.sameTab) myPeer = p.peer; resolveNames(); onRoom(); }, () => { room = null; renderLobby(); });
  } catch { room = null; }
  renderLobby();
}
async function resolveNames() { if (!U) return; const ids = [...new Set(room.peers().map(p => p.by).filter(Boolean))].filter(id => !(id in names)); if (!ids.length) return;
  try { const ps = await U.profiles(ids); for (const id of ids) names[id] = (ps && ps[id] && ps[id].name) || ''; } catch {} renderLobby(); }
function sendKp(o) { if (!room) return; room.presence({ kp: o }).catch(() => {}); }
function lobbyPeers() { return room ? room.peers().filter(p => p.kind === 'viewer' && kpOf(p) && kpOf(p).st === 'lobby').sort((a, b) => a.peer < b.peer ? -1 : 1) : []; }
function pickTrack() { return 30 + Math.floor(Math.random() * (LEVELS.length - 30)); }

function enterLobby() {
  if (!room) { renderLobby(); show('lobby'); return; }
  inLobby = true; RACE.on = false; RACE.rid = null; RACE.startPerf = 0; myHost = null; seenHost = ''; $('cd').hidden = true; sendKp({ v: 2, st: 'lobby', ch: charIdx });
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
        sendKp({ v: 2, st: 'lobby', ch: charIdx, host: { id: myHost.id, tr: myHost.tr, cd, ent: myHost.ent, seq: myHost.seq } });
      } else if (myHost && myHost.start - performance.now() > 4500) { myHost = null; sendKp({ v: 2, st: 'lobby', ch: charIdx }); }
    }
    // duyuruyu bul (lider ya da herhangi bir duyurucu)
    const hosts = room.peers().filter(p => kpOf(p) && kpOf(p).st === 'lobby' && kpOf(p).host).sort((a, b) => a.peer < b.peer ? -1 : 1);
    const hp = hosts.find(p => Array.isArray(kpOf(p).host.ent) && kpOf(p).host.ent.includes(myPeer));
    if (hp) { const h = kpOf(hp).host, key = h.id + ':' + h.seq;
      if (key !== seenHost) { seenHost = key; RACE.rid = String(h.id).slice(0, 12); RACE.tr = Math.max(30, Math.min(LEVELS.length - 1, h.tr | 0)); RACE.ent = h.ent.slice(0, 16);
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
  $('hud').hidden = false; $('touch').hidden = !coarse; $('tip').hidden = false; $('lvlName').textContent = 'Yarış · ' + L.name; $('pb').hidden = true;
  tip(L.name + ' · ' + L.len + ' m. İlk bitiren kazanır!');
  sendKp({ v: 2, st: 'race', ch: charIdx, rid: RACE.rid, x: 0, y: 0, z: 0, f: Math.PI, g: 1 });
}
function updateRaceRows() {
  if (!room) return; const now = performance.now();
  raceRows = room.peers().filter(p => { const k = kpOf(p); return k && k.rid === RACE.rid && (k.st === 'race' || k.st === 'done'); })
    .map(p => { const k = kpOf(p); return { peer: p.peer, me: p.sameTab, name: peerName(p), ch: k.ch | 0, done: k.st === 'done', ft: +k.ft || null, z: +k.z || 0, x: +k.x || 0, y: +k.y || 0, f: +k.f || 0, g: k.g ? 1 : 0, vy: +k.vy || 0, by: p.by }; });
  if (RACE.done) raceRows.forEach(r => { if (r.me) { r.done = true; r.ft = RACE.ft; } });
  raceRows.sort((a, b) => (b.done - a.done) || (a.done ? a.ft - b.ft : a.z - b.z));
  G.setRemotes(raceRows.filter(r => !r.me).map(r => ({ id: r.peer, ch: r.ch, x: r.x, y: r.y, z: r.z, f: r.f, g: r.g, vy: r.vy, name: r.name, done: r.done })));
  const my = raceRows.findIndex(r => r.me);
  RACE.hud = raceRows.length ? `Sıra ${my + 1}/${raceRows.length}` : '';
  // yarış bitti mi? (herkes bitirdi ya da süre doldu)
  const racing = raceRows.filter(r => !r.done).length;
  const timeUp = RACE.startPerf && now - RACE.startPerf > RACE.limit;
  if (!RACE.final && RACE.done && (racing === 0 || timeUp)) finalizeRace();
  if (!$('raceRes').hidden) renderRaceRes();
}
function raceFrame() {
  const left = G.raceLeft(); const cd = $('cd');
  if (left > 0) { cd.hidden = false; cd.textContent = left > 3 ? 'Hazırlan' : Math.ceil(left); }
  else if (left > -0.8) { cd.hidden = false; cd.textContent = 'BAŞLA!'; } else cd.hidden = true;
  const now = performance.now();
  if (!RACE.done && now - RACE.lastSend > 66) { RACE.lastSend = now; const p = G.P.p; sendKp({ v: 2, st: 'race', ch: charIdx, rid: RACE.rid, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), f: +G.P.face.toFixed(2), g: G.P.g ? 1 : 0, vy: +G.P.v.y.toFixed(1) }); }
  if (!RACE.done && RACE.startPerf && now - RACE.startPerf > RACE.limit) { RACE.done = true; RACE.ft = null; sendKp({ v: 2, st: 'done', ch: charIdx, rid: RACE.rid, ft: 0 }); showRaceRes(); }
}
function raceFinished(e) {
  RACE.done = true; RACE.ft = e.time;
  sendKp({ v: 2, st: 'done', ch: charIdx, rid: RACE.rid, ft: e.time, x: +G.P.p.x.toFixed(2), y: +G.P.p.y.toFixed(2), z: +G.P.p.z.toFixed(2) });
  if (best[e.level] == null || e.time < best[e.level]) { best[e.level] = e.time; store.set('best', best); ghosts[e.level] = e.ghost; store.set('ghosts', ghosts); submit(); }
  const first = !raceRows.some(r => !r.me && r.done && r.ft && r.ft < e.time);
  toast(first ? 'İlk sen bitirdin!' : 'Bitirdin!'); setTimeout(showRaceRes, 1200);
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
  $('rrTitle').textContent = RACE.final ? (winner ? (winner.me ? 'Kazandın!' : esc(winner.name) + ' kazandı') : 'Kimse bitiremedi') : 'Diğerleri bekleniyor…';
  $('rrBody').innerHTML = '<table><thead><tr><th class="rk">#</th><th>Oyuncu</th><th class="r">Süre</th></tr></thead><tbody>' + rows.slice().sort((a, b) => (b.done && b.ft ? 1 : 0) - (a.done && a.ft ? 1 : 0) || (a.ft || 1e9) - (b.ft || 1e9) || a.z - b.z)
    .map((r, k) => `<tr class="${r.me ? 'me' : ''}"><td class="rk">${k + 1}</td><td>${esc(r.name)}${winner && r.peer === winner.peer ? ' <span class="dot" style="display:inline-block;background:var(--gold)"></span>' : ''}</td><td class="r">${r.done && r.ft ? fmt(r.ft) + ' sn' : r.done ? 'bitiremedi' : 'yarışıyor…'}</td></tr>`).join('') + '</tbody></table>';
}
function raceMenu() { show('raceRes'); renderRaceRes(); $('rrTitle').textContent = RACE.done ? $('rrTitle').textContent : 'Yarış sürüyor'; }
async function writeRaceStats(won, ft, tr) {
  if (!db || !me || !writeOk) return;
  try { const ref = db.doc('race/' + me); const cur = (await ref.get()).data() || {}; const b = Object.assign({}, typeof cur.b === 'object' && cur.b ? cur.b : {});
    if (ft && (!(+b[tr] > 0) || ft < +b[tr])) b[tr] = +ft.toFixed(3);
    await ref.set({ w: (+cur.w || 0) + (won ? 1 : 0), r: (+cur.r || 0) + 1, b, c: charIdx, at: Date.now() }); } catch {}
}
let raceBoard = [];
function subscribeRaceBoard() { if (!db) return; db.collection('race').limit(500).onSnapshot(s => { raceBoard = s.docs.map(d => ({ id: d.id, ...(d.data() || {}) })); ensureNames(raceBoard.map(r => r.id)); if (bTab === 'on') renderBoard(); renderLobby(); }, () => {}); }
function renderRaceBoard(body, note) {
  if (dbState !== 'ok') { body.innerHTML = ''; note.textContent = 'Online sıralama bu görünümde kullanılamıyor.'; return; }
  const rows = raceBoard.filter(r => +r.r > 0).sort((a, b) => (+b.w || 0) - (+a.w || 0) || (+b.r || 0) - (+a.r || 0));
  if (!rows.length) { body.innerHTML = ''; note.textContent = 'Henüz online yarış yapılmadı. Bir arkadaşını çağır, ilk galibiyeti al!'; return; }
  body.innerHTML = '<table><thead><tr><th class="rk">#</th><th>Oyuncu</th><th class="r">Galibiyet</th><th class="r">Yarış</th></tr></thead><tbody>' + rows.slice(0, 25).map((r, k) =>
    `<tr class="${r.id === me ? 'me' : ''}"><td class="rk">${k + 1}</td><td>${esc(names[r.id] || (r.id === me ? 'Sen' : 'Oyuncu'))}</td><td class="r">${+r.w || 0}</td><td class="r">${+r.r || 0}</td></tr>`).join('') + '</tbody></table>';
  note.textContent = 'Online yarışlarda ilk bitiren galibiyet alır.';
}
function renderLobby() {
  const st = $('lbStatus'), list = $('lbList');
  if (!room) { st.textContent = 'Online yarış şu an kullanılamıyor. İnternet bağlantını kontrol edip yeniden dene.'; list.innerHTML = ''; $('lbCount').textContent = ''; return; }
  if (!inLobby) return;
  const lob = room.peers().filter(p => p.kind === 'viewer' && kpOf(p) && ['lobby', 'race', 'done'].includes(kpOf(p).st));
  const waiting = lob.filter(p => kpOf(p).st === 'lobby'), racing = lob.filter(p => kpOf(p).st !== 'lobby');
  const left = RACE.rid && RACE.startPerf ? Math.ceil((RACE.startPerf - performance.now()) / 1000) : null;
  $('lbCount').textContent = left != null && left > 0 ? left : waiting.length >= 2 ? '…' : waiting.length + '/2';
  st.textContent = left != null && left > 0 ? `Kilit açıldı! Yarış ${left} sn içinde başlıyor: ${LEVELS[RACE.tr].name} (${LEVELS[RACE.tr].len} m)` : waiting.length < 2 ? 'Bekleme alanı kilitli. En az bir rakip daha bekleniyor; bir arkadaşını çağır, o da Online yarış\'a girsin.' : 'Yarış hazırlanıyor…';
  list.innerHTML = waiting.map(p => `<li><span class="dot" style="background:${DOTS[kpOf(p).ch | 0] || '#888'}"></span>${esc(peerName(p))}<span class="sm" style="margin:0 0 0 auto">${esc(G.CH[(kpOf(p).ch | 0) % 4].ad)}</span></li>`).join('') +
    (racing.length ? `<li class="sm">Şu an yarışta: ${racing.length} oyuncu</li>` : '');
  const top = raceBoard.filter(r => +r.w > 0).sort((a, b) => b.w - a.w).slice(0, 3);
  $('lbTop').textContent = top.length ? 'Lider: ' + top.map(r => (names[r.id] || 'Oyuncu') + ' (' + r.w + ')').join(' · ') : '';
}
$('onlineBtn').onclick = () => { G.ac(); enterLobby(); };
$('lbLeave').onclick = leaveLobby;
$('rrLobby').onclick = () => { if (!RACE.done) { RACE.done = true; sendKp({ v: 2, st: 'done', ch: charIdx, rid: RACE.rid, ft: 0 }); } G.setRemotes([]); RACE.on = false; enterLobby(); };
$('rrBack').onclick = () => { if (RACE.done) return; show(null); };

// ───────── Sonsuz Koşu: ödüllü reklamla bir can daha
$('rRevive').onclick = async () => {
  if (MODE !== 'endless' || ENDLESS.revived) return;
  const ok = await platform.rewarded('extra_life');
  if (!ok) { toast('Reklam şu an hazır değil'); return; }
  ENDLESS.revived = true; ENDLESS.over = false; ENDLESS.lives += 1; $('rReviveRow').hidden = true;
  show(null); G.pause(false); toast('Bir can daha! Devam et.');
};

// ───────── Ayarlar
function renderSettings() {
  const tog = (id, on) => $(id).setAttribute('aria-checked', on);
  tog('sSnd', soundOn); tog('sHap', hapOn); tog('sGhost', ghostOn);
  $('sName').value = store.get('name', '');
  $('qual').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === quality));
  $('sBuyRow').hidden = !platform.isApp;
  $('sNoAds').hidden = !platform.state.canBuy || platform.state.noAds;
  $('sAdPrefs').hidden = !platform.isApp;
  $('sVer').textContent = 'Sürüm ' + CONFIG.version + (platform.state.noAds ? ' · Reklamsız' : '');
}
function openSettings() { renderSettings(); push('settings'); }
$('setBtn').onclick = openSettings;
$('setBack').onclick = pop;
$('sSnd').onclick = () => { soundOn = !soundOn; store.set('snd', soundOn); G.setSound(soundOn); renderSettings(); };
$('sHap').onclick = () => { hapOn = !hapOn; store.set('hap', hapOn); renderSettings(); if (hapOn) platform.haptic('light'); };
$('sGhost').onclick = () => { ghostOn = !ghostOn; store.set('ghost', ghostOn); renderSettings(); };
$('sName').onchange = e => { const v = e.target.value.trim().slice(0, 16); store.set('name', v); if (U && U.setName) { names[me] = v; U.setName(v).catch(() => {}); } toast(v ? 'Adın kaydedildi' : 'Ad temizlendi'); };
$('sNoAds').onclick = () => openShop();
$('sRestore').onclick = () => restorePurchases();
$('sAdPrefs').onclick = () => platform.privacyOptions();
$('sPrivacy').onclick = () => openLegal('privacy');
$('sTerms').onclick = () => openLegal('terms');
$('sDelete').onclick = () => ask('Verilerini sil', 'Rekorların, hayalet koşuların, ayarların ve skor tablosundaki kayıtların silinecek. Bu işlem geri alınamaz.', 'Sil', async () => {
  if (backend.kind === 'firebase' && db && me) await Promise.all(['scores2', 'daily', 'endless', 'race', 'profiles'].map(c => db.doc(c + '/' + me).delete().catch(() => {})));
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('kp2_')) localStorage.removeItem(k); } catch {}
  await platform.deleteData(); location.reload();
});

// ───────── Mağaza (yalnız uygulamada)
function openShop() {
  $('shopBuy').textContent = platform.state.price ? 'Reklamları kaldır · ' + platform.state.price : 'Reklamları kaldır';
  $('shopBuy').disabled = !platform.state.canBuy; push('shop');
}
$('shopBtn').onclick = openShop;
$('shopClose').onclick = pop;
$('shopBuy').onclick = async () => {
  $('shopBuy').disabled = true; const r = await platform.buyNoAds(); $('shopBuy').disabled = false;
  if (r && r.ok) { toast('Teşekkürler! Reklamlar kaldırıldı.'); pop(); renderMenu(); }
  else if (!(r && r.cancelled)) toast('Satın alma tamamlanamadı. Sonra yeniden dene.');
};
async function restorePurchases() { const r = await platform.restore(); toast(r && r.noAds ? 'Satın alımın geri yüklendi' : 'Geri yüklenecek satın alım bulunamadı'); renderSettings(); renderMenu(); }
$('shopRestore').onclick = () => restorePurchases();
$('shopTerms').onclick = () => openLegal('terms');
$('shopPrivacy').onclick = () => openLegal('privacy');
platform.onState(() => { if (!$('menu').hidden) renderMenu(); if (!$('settings').hidden) renderSettings(); });

// ───────── Yasal metinler ve onay
function openLegal(kind) { $('legalTitle').textContent = kind === 'privacy' ? 'Gizlilik politikası' : 'Kullanım şartları'; $('legalBody').innerHTML = (kind === 'privacy' ? PRIVACY : TERMS)(CONFIG); $('legalBody').scrollTop = 0; push('legal'); }
$('legalBack').onclick = pop;
let cfFn = null;
function ask(title, text, yes, fn) { $('cfTitle').textContent = title; $('cfText').textContent = text; $('cfYes').textContent = yes; cfFn = fn; push('confirm'); }
$('cfYes').onclick = () => { const f = cfFn; cfFn = null; pop(); if (f) f(); };
$('cfNo').onclick = () => { cfFn = null; pop(); };

// ───────── İlk açılış tanıtımı
const ONB = [
  ['Koş, zıpla, uç', 'Kırk bir bölüm, üç dünya ve uzun parkurlar. Her bölümde altın madalya için bir süre hedefi var.',
    '<svg viewBox="0 0 180 140" class="art"><rect x="10" y="100" width="50" height="14" rx="4" fill="#4ade80"/><rect x="80" y="78" width="40" height="14" rx="4" fill="#f97316"/><rect x="138" y="56" width="34" height="14" rx="4" fill="#60a5fa"/><path d="M40 92 Q70 40 98 70" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 7" stroke-linecap="round"/><circle cx="40" cy="86" r="10" fill="#ffc83d"/></svg>'],
  ['Kafanı da kullan', 'Bazı bölümler bulmaca gibi: anahtarı topla, lambaları doğru sırayla yak, gizli yolu bul.',
    '<svg viewBox="0 0 180 140" class="art"><circle cx="50" cy="70" r="16" fill="#facc15"/><circle cx="90" cy="70" r="16" fill="#334155"/><circle cx="130" cy="70" r="16" fill="#facc15"/><text x="50" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#1e293b">1</text><text x="130" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#1e293b">2</text><text x="90" y="76" font-size="16" text-anchor="middle" font-weight="800" fill="#94a3b8">?</text></svg>'],
  ['Arkadaşlarınla yarış', 'Günün Parkuru herkese aynı. Online yarışta ilk bitiren kazanır ve sıralamaya yazılır.',
    '<svg viewBox="0 0 180 140" class="art"><rect x="70" y="40" width="40" height="70" rx="6" fill="#ffc83d"/><rect x="24" y="64" width="40" height="46" rx="6" fill="#cbd5e1"/><rect x="116" y="80" width="40" height="30" rx="6" fill="#d97706"/><text x="90" y="80" font-size="26" text-anchor="middle" font-weight="900" fill="#1e293b">1</text></svg>'],
];
let onbI = 0;
function renderOnb() { const [h, p, art] = ONB[onbI]; $('onbSc').innerHTML = `<div>${art}<h2>${h}</h2><p class="sub">${p}</p></div>`; $('onbDots').innerHTML = ONB.map((_, i) => `<i class="${i === onbI ? 'on' : ''}"></i>`).join(''); $('onbNext').textContent = onbI === ONB.length - 1 ? 'Başla' : 'Devam'; }
function endOnb() { store.set('onb', 1); renderMenu(); show('menu'); }
$('onbNext').onclick = () => { if (onbI < ONB.length - 1) { onbI++; renderOnb(); } else endOnb(); };
$('onbSkip').onclick = endOnb;

// ───────── Geri tuşu (Android) ve Esc: açık katmanı kapatır. Ana menüdeyse false döner, kabuk uygulamadan çıkar.
const KP = window.KP = {
  back() {
    if (['settings', 'shop', 'legal', 'confirm'].includes(cur)) { if (cur === 'confirm') cfFn = null; pop(); return true; }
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
