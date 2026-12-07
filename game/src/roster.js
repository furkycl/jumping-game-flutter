// Karakter listesi: ilk 4 ücretsiz, sonraki 6 Premium. `not`: karakter ekranındaki tek satırlık tanıtım (model kurulmadan gösterilir). Modeller yalnız gerektiğinde kurulur (açılış hızlı kalır).
import { _t } from './i18n.js';
import { buildCharacter as buildBase } from './chars.js';
import { PREMIUM_BUILDERS, PREMIUM_STYLE } from './chars_premium.js';

export const ROSTER = [
  { ad: _t('Şövalye'), not: _t("Ağır zırhlı, sağlam adımlı."), dot: '#9aa6b2', style: { heavy: 0.5, arm: 0.8 } },
  { ad: 'Android', not: _t("Hafif ve çevik; LED gözlü."), dot: '#e9edf1', style: { heavy: 0, arm: 1 } },
  { ad: _t('Parkurcu'), not: _t("Sokak koşucusu; atletik ve hızlı."), dot: '#d9542b', style: { heavy: -0.1, arm: 1.15 } },
  { ad: _t('Büyücü'), not: _t("Bilge ve sakin; cübbesi rüzgârda dalgalanır."), dot: '#3b2a6e', style: { heavy: 0.2, arm: 0.85 } },
  { ad: _t('Yıldız'), not: _t('Sahnenin yıldızı; her adımı parıldar.'), dot: '#e94ba8', premium: true },
  { ad: _t('Peri'), not: _t('Işıl ışıl kanatlarıyla süzülür.'), dot: '#3fd1b5', premium: true },
  { ad: _t('Kaykaycı'), not: _t('Sokakların en cesuru; korku nedir bilmez.'), dot: '#ffd23f', premium: true },
  { ad: _t('Astronot'), not: _t('Yerçekimiyle arası hiç iyi olmadı.'), dot: '#f1f3f5', premium: true },
  { ad: _t('Samuray'), not: _t('Sessiz, disiplinli ve keskin.'), dot: '#a3121c', premium: true },
  { ad: _t('Siber Ninja'), not: _t('Neon ışıkların arasında bir gölge.'), dot: '#39ff9e', premium: true },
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
