// Dil desteği: Türkçe (kaynak) ve İngilizce.
// Kaynak metinler Türkçe yazılır ve _t("...") ile sarılır; İngilizce karşılıkları i18n_en.js içindedir.
// Dil: Ayarlar'dan seçilen, yoksa cihaz dili (tr ise Türkçe, diğer her dil için İngilizce).
import EN from './i18n_en.js';

function readSaved() { try { const v = JSON.parse(localStorage.getItem('kp2_lang')); return v === 'tr' || v === 'en' ? v : null; } catch { return null; } }
function deviceLang() { const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en'; return /^tr\b/i.test(l) ? 'tr' : 'en'; }

export const LANG = readSaved() || deviceLang();
const miss = new Set();
export const _t = s => {
  if (LANG === 'tr') return s;
  const v = EN[s];
  if (v == null) { if (__TEST__ && /[A-Za-zçğıöşü]{2}/.test(s)) { miss.add(s); window.__i18nMiss = [...miss]; } return s; }
  return v;
};
export const _tf = (s, ...a) => _t(s).replace(/\{(\d+)\}/g, (_, i) => a[+i]);

/** Dili kaydeder ve sayfayı yeniden yükler (tüm metinler yeni dilde kurulur). */
export function setLang(l) { try { localStorage.setItem('kp2_lang', JSON.stringify(l)); } catch {} location.reload(); }

/** Sabit HTML metinlerini çevirir: metin düğümleri, aria-label/placeholder/title ve data-i18n-html bloklar. */
export function translateDom(root = document.body) {
  document.documentElement.lang = LANG;
  document.title = _t('Kasaba Parkuru');
  if (LANG === 'tr') return;
  root.querySelectorAll('[data-i18n-html]').forEach(el => { const k = 'html:' + el.dataset.i18nHtml; if (EN[k]) el.innerHTML = EN[k]; });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement; if (!p || p.closest('script,style,svg,[data-i18n-html]')) continue;
    const s = n.nodeValue.trim(); if (!s) continue;
    const v = _t(s); if (v !== s) n.nodeValue = n.nodeValue.replace(s, v);
  }
  root.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el => {
    for (const a of ['aria-label', 'placeholder', 'title']) { const s = el.getAttribute(a); if (s) { const v = _t(s); if (v !== s) el.setAttribute(a, v); } }
  });
}
