// Karakter listesi: ilk 4 ücretsiz, sonraki 6 Premium. Modeller yalnız gerektiğinde kurulur (açılış hızlı kalır).
import { _t } from './i18n.js';
import { buildCharacter as buildBase } from './chars.js';
import { PREMIUM_BUILDERS, PREMIUM_STYLE } from './chars_premium.js';

export const ROSTER = [
  { ad: _t('Şövalye'), dot: '#9aa6b2', style: { heavy: 0.5, arm: 0.8 } },
  { ad: 'Android', dot: '#e9edf1', style: { heavy: 0, arm: 1 } },
  { ad: _t('Parkurcu'), dot: '#d9542b', style: { heavy: -0.1, arm: 1.15 } },
  { ad: _t('Büyücü'), dot: '#3b2a6e', style: { heavy: 0.2, arm: 0.85 } },
  { ad: _t('Yıldız'), dot: '#e94ba8', premium: true },
  { ad: _t('Peri'), dot: '#3fd1b5', premium: true },
  { ad: _t('Kaykaycı'), dot: '#ffd23f', premium: true },
  { ad: _t('Astronot'), dot: '#f1f3f5', premium: true },
  { ad: _t('Samuray'), dot: '#a3121c', premium: true },
  { ad: _t('Siber Ninja'), dot: '#39ff9e', premium: true },
];
PREMIUM_STYLE.forEach((s, i) => { ROSTER[4 + i].style = s; });
export const CHAR_COUNT = ROSTER.length;
export const charIndex = i => Math.max(0, Math.min(CHAR_COUNT - 1, (+i | 0)));
export const isPremiumChar = i => !!ROSTER[charIndex(i)].premium;

export function buildChar(i) {
  i = charIndex(i);
  const c = i < 4 ? buildBase(i) : PREMIUM_BUILDERS[i - 4]();
  c.name = c.root.name; c.idx = i; return c;
}
