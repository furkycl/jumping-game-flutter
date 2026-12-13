// Altın Tapınak: yalnız Premium üyelere açık 8 bölüm. Denenmiş parkur parçalarından kurulur (bot rotasıyla birlikte).
import { _t } from './i18n.js';
import { assemble } from './tracks.js';

export const PREMIUM_WORLD = 5; // world.js'teki WORLDS sırası

// Bot bitirme süreleri; madalyalar bunlardan türetilir (test/runbot.py ile ölçüldü).
const BOT_T = [13.7, 21.8, 23.4, 14.2, 15.4, 21.9, 34.9, 55.6];
const P = [
  { name: _t("Altın Kapı"), tip: _t("Tapınağa hoş geldin. Altın kenarlar yolu gösterir."), segs: ['steps', 'crumbles', 'moving', 'pad', 'discs'] },
  { name: _t("Güneş Merdiveni"), tip: _t("Çöken taşlar yukarı kıvrılıyor. Durmadan tırman."), segs: ['crumbleUp', 'elevator', 'steps', 'crumbleUp', 'updraft'] },
  { name: _t("Kum Saati"), tip: _t("Her şey zamana bağlı: sönen bloklar, çöken taşlar, dikenler."), segs: ['blink', 'crumbles', 'spikes', 'blink', 'crumbleUp', 'lasers'] },
  { name: _t("Altın Feribot"), tip: _t("Kayan platformlar ve dönen çark. Binmeden önce doğru anı bekle."), segs: ['moving', 'moving', 'discs', 'wheel', 'moving', 'boost'] },
  { name: _t("Tapınak Bekçileri"), tip: _t("Sarkaçlar, dönen kollar ve rüzgâr. Ritmi yakala."), segs: ['pend', 'sweep', 'spikes', 'pend', 'wind', 'sweep'] },
  { name: _t("Işık Mabedi"), tip: _t("Lazerler, renk blokları ve görünmez yol. Zıplamalarını say."), segs: ['lasers', 'sw', 'inv', 'lasers', 'blink', 'sw'] },
  { name: _t("Gök Bahçesi"), tip: _t("Yaylı adalar, yükselen rüzgâr ve dönen merdiven. Aşağı bakma."), segs: ['tramp', 'inv', 'updraft', 'tramp', 'fork', 'spiral'] },
  { name: _t("Altın Zirve"), tip: _t("Tapınağın tepesi. Öğrendiğin her şey art arda."),
    segs: ['steps', 'serpent', 'crumbleUp', 'wheel', 'spiral', 'pend', 'lasers', 'tramp', 'sw', 'updraft', 'discs', 'crumbleUp'] },
];

export function makePremium() {
  return P.map((p, k) => {
    const a = assemble(p.segs), t = BOT_T[k];
    return { name: p.name, w: PREMIUM_WORLD, premium: 1, track: 1, grp: 4, tip: p.tip,
      medals: [Math.ceil(t * 1.3 + 2), Math.ceil(t * 1.8 + 4), Math.ceil(t * 2.6 + 8)], ...a };
  });
}
