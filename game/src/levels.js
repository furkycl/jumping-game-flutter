// Kasaba Parkuru — seviye verisi. Koordinatlar: ileri = -z, y = yukarı. Üst yüzey (top) verilir.
import { _t, _tf } from './i18n.js';
export function makeLevels() {
  const B = (x, top, z, w, d, o = {}) => { const h = o.h ?? 0.6; return { t: 'box', x, y: top - h / 2, z, w, h, d, ...o }; };
  const T = (t, x, top, z, w, d, o = {}) => B(x, top, z, w, d, { ...o, t });
  const M = (x, top, z, w, d, to, per, ph = 0) => T('move', x, top, z, w, d, { to, per, ph });
  const C = (x, top, z, w = 2, d = 2) => T('crumble', x, top, z, w, d);
  const K = (x, top, z, w, d, per, on0, onD) => T('blink', x, top, z, w, d, { per, on0, onD });
  const pad = (x, top, z) => ({ t: 'pad', x, y: top + 0.08, z, w: 1.6, h: 0.16, d: 1.6 });
  const start = () => B(0, 0, 0, 4, 4, { start: 1 });
  const goal = (x, top, z) => [B(x, top, z, 4, 4, { gold: 1 }), { t: 'goal', x, y: top, z }];
  const cp = (x, top, z) => ({ t: 'cp', x, y: top, z });
  const sweep = (x, top, z, len, spd, cross = 0) => ({ t: 'sweep', x, z, y0: top + 0.15, y1: top + 0.75, len, spd, cross });
  const D = (x, top, z, r, spd = 0, h = 0.8) => ({ t: 'disc', x, y: top - h / 2, z, r, h, spd });
  const pend = (x, z, py, len, amp, per, ph = 0) => ({ t: 'pend', x, z, py, len, amp, per, ph });
  const spike = (x, top, z, w, d, per, on0, onD) => ({ t: 'spike', x, y: top, z, w, d, per, on0, onD });
  const laser = (x, z, y0, y1, w, per = 0, on0 = 0, onD = 0) => ({ t: 'laser', x, z, y0, y1, w, per, on0, onD });
  const boost = (x, top, z, dx, dz, v = 15) => { const l = Math.hypot(dx, dz); return { t: 'boost', x, y: top - 0.03, z, w: 1.8, h: 0.08, d: 1.8, dir: [dx / l, dz / l], v }; };
  const portal = (x, top, z, col, to, o = {}) => ({ t: 'portal', x, y: top, z, col, to, ...o });
  const sw = (c, x, top, z, w = 2.5, d = 2.5) => T('sw', x, top, z, w, d, { c });
  const inv = (x, top, z, w = 2.2, d = 2.2) => T('inv', x, top, z, w, d);
  const lamps = (z, y) => [0, 1, 2, 3].map(k => ({ t: 'lamp', k, x: -3 + k * 2, y, z, col: COLS[k] }));
  const plates = (z, top) => [0, 1, 2, 3].map(k => ({ t: 'cbtn', x: -3 + k * 2, y: top, z, col: COLS[k], k }));
  const COLS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];

  const L = [
    { name: _t("İlk Adımlar"), sky: 0x7fd3ff, pal: [0x8bd450, 0x9a6b45], medals: [7, 10, 16],
      tip: _t("Yürü ve zıpla. Süre ilk hareketinle başlar."),
      ents: [start(), B(0, 0, -6, 4, 4), B(0, 0.8, -11, 3, 3), B(2, 0.8, -16, 3, 3), B(0, 1.6, -21, 3, 3), ...goal(0, 1.6, -27)] },

    { name: _t("Yaylı Zıplama"), sky: 0x86d0ff, pal: [0x6fd0c0, 0x4d6fa8], medals: [9, 13, 19],
      tip: _t("Turuncu yaylar seni havaya fırlatır. Havadayken ileri basmayı bırakma."),
      ents: [start(), B(0, 0, -6, 3, 3), pad(0, 0, -6), B(0, 4, -11, 4, 3), B(0, 4, -17, 3, 3),
        B(0, 2.5, -22, 3, 3), cp(0, 2.5, -22), B(0, 0.5, -27, 3, 3), pad(0, 0.5, -27), ...goal(0, 5, -33)] },

    { name: _t("Kayan Yollar"), sky: 0x9ad7ff, pal: [0xffc94d, 0xb5793d], medals: [24, 34, 49],
      tip: _t("Platformlar hareket ediyor. Zıplamadan önce doğru anı bekle."),
      ents: [start(), M(-3, 0, -6, 2.5, 2.5, [6, 0, 0], 4), B(0, 0, -11, 3, 3), M(0, 0.5, -15, 2.5, 2.5, [0, 0, -8], 5),
        B(0, 0.5, -27, 3, 3), cp(0, 0.5, -27), M(0, 0.5, -31.5, 2.5, 2.5, [0, 3.5, 0], 4), B(0, 4, -36, 3, 3),
        M(-3, 4, -40.5, 2.2, 2.2, [6, 0, 0], 4, 0), M(-3, 4, -45, 2.2, 2.2, [6, 0, 0], 4, Math.PI / 3), ...goal(0, 4, -50.5)] },

    { name: _t("Çöken Köprü"), sky: 0xffc9a8, pal: [0xe8a06a, 0x8a5a3a], medals: [14, 20, 30],
      tip: _t("Çatlak taşlar üstüne bastıktan hemen sonra çöker. Durma!"),
      ents: [start(), C(0, 0, -4), C(1, 0, -6.5), C(0, 0, -9), C(-1, 0, -11.5), C(0, 0, -14),
        B(0, 0.8, -19, 3, 3), cp(0, 0.8, -19), C(2, 1.6, -23), C(0, 2.4, -26), C(-2, 3.2, -29), C(0, 4, -32),
        B(0, 4, -37, 3, 3), cp(0, 4, -37), C(1, 4, -40.5, 1.6, 1.6), C(-1, 4, -43.5, 1.6, 1.6), C(1, 4, -46.5, 1.6, 1.6),
        ...goal(0, 4, -52)] },

    { name: _t("Dönen Kollar"), sky: 0xb7e3ff, pal: [0xff8aa8, 0x7a4a6a], medals: [17, 25, 36],
      tip: _t("Dönen kollara çarparsan savrulursun. Üstlerinden zıpla."),
      ents: [start(), B(0, 0, -12.5, 3, 21), sweep(-1.6, 0, -8, 6.4, 1.6), sweep(1.6, 0, -17, 6.4, -2.1),
        B(0, 0, -27, 4, 4), cp(0, 0, -27), B(0, 0, -34, 1.4, 10), sweep(-1.6, 0, -34, 5, 1.8),
        B(0, 1, -42.5, 3, 3), M(-2, 1, -47.5, 2.5, 2.5, [4, 0, 0], 3), ...goal(0, 1, -53)] },

    { name: _t("Düğme ve Anahtar"), sky: 0x9fe0d0, pal: [0x9ad66b, 0x5d7f3d], medals: [19, 27, 40], brain: 1,
      tip: _t("Sağdaki düğme kapıyı 4 saniye açar. Bitiş kilitli; anahtar bir yerde saklı."),
      ents: [start(), B(0, 0, -9, 10, 10), B(8, 1.2, -9, 3, 3), { t: 'btn', x: 8, y: 1.2, z: -9, id: 'd1', dur: 4 },
        B(-3.125, 3.5, -13.75, 3.75, 0.5, { h: 3.5, wall: 1 }), B(3.125, 3.5, -13.75, 3.75, 0.5, { h: 3.5, wall: 1 }),
        { t: 'door', id: 'd1', x: 0, y: 1.75, z: -13.75, w: 2.5, h: 3.5, d: 0.5 },
        B(0, 0, -17, 2.5, 6), B(0, 0, -23, 6, 6), cp(0, 0, -21.5), pad(2, 0, -24.5), B(2, 4.5, -29.5, 4, 5),
        { t: 'key', x: 2, y: 5.3, z: -30.5 }, T('kbr', -6, 0, -23, 6, 2), ...goal(-11, 0, -23)] },

    { name: _t('Ritim'), sky: 0xd4b8ff, pal: [0x8f7bff, 0x4b3d99], medals: [22, 31, 46],
      tip: _t("Taşlar sırayla kaybolur. Titreyen taş birazdan kaybolur."),
      ents: [start(), K(0, 0, -5, 2.5, 2.5, 3, 0, 1.8), K(0, 0, -8.5, 2.5, 2.5, 3, 1.5, 1.8), K(0, 0, -12, 2.5, 2.5, 3, 0, 1.8),
        K(0, 0, -15.5, 2.5, 2.5, 3, 1.5, 1.8), K(0, 0, -19, 2.5, 2.5, 3, 0, 1.8), B(0, 0, -24, 3, 3), cp(0, 0, -24),
        B(0, 0, -31, 2.5, 10, { conv: [0, 3.5] }), B(0, 0.6, -31, 2.5, 0.5, { h: 0.6 }), B(0, 0, -39.5, 3, 3), cp(0, 0, -39.5),
        K(0, 0.8, -44.5, 2.5, 2.5, 3.6, 0, 2.4), K(0, 1.6, -48, 2.5, 2.5, 3.6, 1.2, 2.4), K(0, 2.4, -51.5, 2.5, 2.5, 3.6, 2.4, 2.4),
        K(0, 3.2, -55, 2.5, 2.5, 3.6, 0, 2.4), ...goal(0, 3.2, -60.5)] },

    { name: _t("Hafıza Karoları"), sky: 0xffd98a, pal: [0xf2f2f2, 0x9a8f80], medals: [18, 26, 38], brain: 1,
      tip: _t("Doğru yol başta bir kez yanar. Unuttuysan başlangıçtaki mavi plakaya bas."),
      ents: [start(), { t: 'hint', x: 1.3, y: 0, z: 1.1 },
        ...Array.from({ length: 21 }, (_, i) => T('mem', (i % 3 - 1) * 2.4, 0, -5 - Math.floor(i / 3) * 2.4, 2, 2, { row: Math.floor(i / 3), col: i % 3 })),
        B(0, 0, -24, 8, 5), cp(0, 0, -22.5),
        ...[['#ffd23f', 1], ['#3b82f6', 3], ['#ef4444', 0], ['#22c55e', 2]].map(([c, k], i) => ({ t: 'cbtn', x: -3 + i * 2, y: 0, z: -24.6, col: c, k })),
        { t: 'sign', x: 0, y: 2.6, z: -26.4, text: _t("Renklere gökkuşağı sırasıyla bas") },
        T('sbr', 0, 0, -29.25, 2, 5.5), ...goal(0, 0, -34)] },

    { name: _t("Buz ve Rüzgâr"), sky: 0xcdeeff, pal: [0xbfe9ff, 0x6a9ab8], medals: [16, 22, 33],
      tip: _t("Buzda kayarsın, erken fren yap. Rüzgâr çizgileri yönü gösterir."),
      ents: [start(), B(0, 0, -9, 3, 12, { ice: 1 }), B(1, 0.5, -18, 2, 2, { ice: 1 }), B(-1, 1, -21.5, 2, 2, { ice: 1 }),
        B(0, 1, -26, 3, 3), cp(0, 1, -26), B(0, 1, -35, 2, 14),
        { t: 'wind', x: 0, y: 3, z: -32.5, w: 8, h: 4, d: 5, f: [11, 0, 0], per: 3, onD: 2, ph: 0 },
        { t: 'wind', x: 0, y: 3, z: -37.5, w: 8, h: 4, d: 5, f: [-11, 0, 0], per: 3, onD: 2, ph: 1.5 },
        B(0, 1, -45.5, 3, 3), cp(0, 1, -45.5),
        { t: 'wind', x: 0, y: 6, z: -51, w: 2.6, h: 10, d: 2.6, f: [0, 44, 0], up: 1 }, ...goal(0, 7, -55.5)] },

    { name: _t("Son Sınav"), sky: 0xffb8a0, pal: [0xff7a59, 0x8a3b2a], medals: [33, 47, 68], brain: 1,
      tip: _t("Hepsi bir arada. Bir ipucu: bazı taşlar göründüğü gibi değil, gölgelere bak."),
      ents: [start(), C(0, 0, -4.5), C(0, 0, -7.5), B(0, 0, -10.5, 2, 2), M(-3, 0, -15, 2.5, 2.5, [6, 0, 0], 3),
        B(0, 0, -20, 3, 3), sweep(-1.5, 0, -20, 4, 2.4),
        K(0, 0.5, -24.5, 2.2, 2.2, 3, 0, 1.8), K(0, 0.5, -28, 2.2, 2.2, 3, 1.5, 1.8), K(0, 0.5, -31.5, 2.2, 2.2, 3, 0, 1.8),
        B(0, 1, -36, 3, 3), cp(0, 1, -35), pad(0, 1, -37), B(0, 5, -42, 3, 4, { ice: 1 }),
        ...[-2.5, 0, 2.5].map((x, i) => T('shadow', x, 4, -46.5, 2, 2, { idx: i })),
        { t: 'kill', x: 0, y: -0.2, z: -47, w: 14, h: 0.4, d: 9, pit: 1 },
        B(0, 4, -51.5, 3, 3), cp(0, 4, -51.5), M(0, 4, -56, 2.5, 2.5, [0, 0, -5], 3.5),
        { t: 'wind', x: 0, y: 6, z: -58.5, w: 9, h: 4, d: 6, f: [8, 0, 0], per: 3, onD: 1.5, ph: 0 },
        ...goal(0, 4, -66)] },
    // ═════════ DÜNYA 2 · KIZIL KANYON ═════════
    { name: _t("Kanyon Girişi"), medals: [8, 11, 17],
      tip: _t("Yuvarlak kaya sütunlarında dengeni koru. Kenara kadar gel, öyle zıpla."),
      ents: [start(), D(0, 0, -5, 1.4), D(1.5, 0.6, -9.5, 1.2), D(-1, 1.2, -13.5, 1.2), D(0.5, 1.2, -18, 1.0), D(0, 2, -22, 1.4), cp(0, 2, -22), ...goal(0, 2, -28)] },
    { name: _t("Sarkaç Köprüsü"), medals: [8, 11, 17],
      tip: _t("Sallanan baltalar seni köprüden atar. Uzaklaştıkları anı kolla."),
      ents: [start(), B(0, 0, -14, 2.4, 22), pend(0, -8, 5.5, 4.8, 1.0, 2.4, 0), cp(0, 0, -11), pend(0, -14, 5.5, 4.8, 1.0, 2.0, 1), pend(0, -20, 5.5, 4.8, 1.0, 2.8, 2), ...goal(0, 0, -30)] },
    { name: _t("Diken Tarlası"), medals: [8, 11, 17],
      tip: _t("Dikenler dalga gibi yükselir. Titreyen dikenden uzak dur ya da üstünden zıpla."),
      ents: [start(), B(0, 0, -14.5, 4, 25), spike(0, 0, -7, 4, 2, 2.4, 0, 1.0), spike(0, 0, -11, 4, 2, 2.4, 0.6, 1.0), spike(0, 0, -15, 4, 3, 2.4, 1.2, 1.0),
        cp(0, 0, -18), spike(0, 0, -21, 4, 2, 2.4, 1.8, 1.0), spike(0, 0, -24.5, 4, 2, 2.4, 0.3, 1.0), ...goal(0, 0, -32)] },
    { name: _t("Hız Rampası"), medals: [9, 12, 19],
      tip: _t("Mavi oklu hızlandırıcılar seni ileri fırlatır. Hızlandırıcıdan çıkınca kenarda zıplamayı unutma."),
      ents: [start(), B(0, 0, -6.5, 3, 9), boost(0, 0, -8.5, 0, -1), B(0, 0, -21, 3, 4), cp(0, 0, -21), B(0, 1, -28, 3, 4), cp(0, 1, -27), boost(0, 1, -29, 0.6, -0.8, 12),
        B(6, 1, -37, 3, 3), B(6, 1, -43, 3, 3), boost(6, 1, -43.5, -0.6, -0.8, 12), ...goal(0, 1, -52)] },
    { name: _t("Dönen Taşlar"), medals: [10, 15, 22],
      tip: _t("Dönen diskler seni de döndürür. Hedefe bakan tarafa geçince zıpla."),
      ents: [start(), D(0, 0, -6, 2, 0.8), D(4, 0.5, -11, 1.8, -1.0), D(0, 1, -16, 1.8, 1.2), D(-4, 1.5, -21, 1.8, -1.4), B(0, 1.5, -26, 3, 3), cp(0, 1.5, -26),
        D(0, 1.5, -32, 2.5, 0.9), pend(0, -32, 6.5, 4.6, 0.9, 2.6), ...goal(0, 1.5, -39)] },
    { name: _t('Portallar'), medals: [6, 9, 14], brain: 1,
      tip: _t("Her portal seni başka bir adaya götürür. Bitişe giden yolu keşfet ve aklında tut."),
      ents: [B(0, 0, 0, 8, 4, { start: 1 }),
        portal(-2.5, 0, -1.2, '#ef4444', [-14, 2, -15]), portal(0, 0, -1.2, '#3b82f6', [14, 2, -15]), portal(2.5, 0, -1.2, '#facc15', [0, 6, -13]),
        B(-14, 2, -16, 4, 4), portal(-15, 2, -17.2, '#22c55e', [-6, 4, -25.5]), portal(-13, 2, -17.2, '#a855f7', [0, 0, 1]),
        B(14, 2, -16, 4, 4), portal(14, 2, -17.2, '#f97316', [0, 0, 1]),
        B(0, 6, -14, 4, 4), portal(0, 6, -15.2, '#ec4899', [-14, 2, -15]),
        B(-6, 4, -26, 3, 3), ...goal(0, 4, -30)] },
    { name: _t("Sarkaç ve Diken"), medals: [10, 14, 21],
      tip: _t("Bir göz baltada, bir göz dikende."),
      ents: [start(), B(0, 0, -10, 2, 16), spike(0, 0, -6, 2, 2, 2, 0, 0.8), pend(0, -10, 5.5, 4.8, 1.05, 2.2), spike(0, 0, -14, 2, 2, 2, 1, 0.8),
        B(0, 0.8, -22, 3, 3), cp(0, 0.8, -22), B(0, 0.8, -31, 2, 12), pend(0, -28, 6.3, 4.8, 1.0, 2.0, 0.5), spike(0, 0.8, -31, 2, 1.5, 1.8, 0.4, 0.7),
        pend(0, -34, 6.3, 4.8, 1.0, 2.6, 2), ...goal(0, 0.8, -41)] },
    { name: _t("Lav Kaçışı"), medals: [21, 30, 44], rise: { spd: 0.9, delay: 2, depth: 6 },
      tip: _t("Lav yükseliyor! Durmadan tırman."),
      ents: [start(), B(2.5, 1, -4.5, 2.5, 2.5), B(-0.5, 2, -8, 2.5, 2.5), B(2.5, 3, -11.5, 2.5, 2.5), C(-0.5, 4, -15, 2.5, 2.5), B(2.5, 5, -18.5, 2.5, 2.5), cp(2.5, 5, -18.5),
        M(-0.5, 5, -22.5, 2.5, 2.5, [0, 3, 0], 3), B(2.5, 8, -26.5, 2.5, 2.5), C(-0.5, 9, -30, 2.5, 2.5), B(2.5, 10, -33.5, 2.5, 2.5), B(-0.5, 11, -37, 2.5, 2.5),
        B(2.5, 12, -40.5, 2.5, 2.5), ...goal(0, 13, -45.5)] },
    { name: _t("Rüzgâr Kanyonu"), medals: [11, 15, 23],
      tip: _t("Yandan esen rüzgâra karşı koy, hızlandırıcıyla uç, hava akımında süzül."),
      ents: [start(), B(0, 0, -8, 2, 12), { t: 'wind', x: 0, y: 2, z: -6, w: 8, h: 4, d: 4, f: [10, 0, 0], per: 2.5, onD: 1.6, ph: 0 },
        { t: 'wind', x: 0, y: 2, z: -10.5, w: 8, h: 4, d: 4, f: [-10, 0, 0], per: 2.5, onD: 1.6, ph: 1.25 }, boost(0, 0, -12.5, 0, -1, 12),
        B(0, 0, -22, 3, 4), cp(0, 0, -21.5), { t: 'wind', x: 0, y: 5, z: -26.5, w: 2.6, h: 10, d: 2.6, f: [0, 44, 0], up: 1 },
        D(0, 6.5, -30.5, 1.8, 1.2), D(4, 7, -35.5, 1.6, -1.4), ...goal(0, 7.5, -41.5)] },
    { name: _t("Kanyon Finali"), medals: [15, 22, 32], brain: 1, simon: 4, rise: { spd: 0.4, delay: 3, depth: 6 },
      tip: _t("Işıkların yanma sırasını izle, plakalara aynı sırayla bas. Lav seni beklemez."),
      ents: [start(), B(0, 0, -10, 2.4, 16), pend(0, -7, 5.5, 4.8, 1.0, 2.4), pend(0, -13, 5.5, 4.8, 1.0, 2.0, 1.5), B(0, 0, -21.5, 8, 7), cp(0, 0, -19.5),
        ...plates(-21.5, 0), ...lamps(-24.6, 1.8), T('sbr', 0, 0, -30.5, 2, 11), ...goal(0, 0, -38)] },

    // ═════════ DÜNYA 3 · BUZ KALESİ ═════════
    { name: _t("Kristal Kapı"), medals: [14, 20, 30], brain: 1,
      tip: _t("Her zıplayışta kırmızı ve mavi bloklar yer değiştirir. Gerekirse yerinde zıpla."),
      ents: [start(), sw(1, 0, 0, -5), sw(0, 0, 0.6, -9), sw(1, 0, 1.2, -13), sw(0, 0, 1.8, -17), B(0, 1.8, -22, 3, 3), cp(0, 1.8, -22),
        sw(1, 0, 1.8, -27), sw(0, 0, 2.4, -31), sw(1, 0, 3, -35), ...goal(0, 3, -41)] },
    { name: _t("Lazer Koridoru"), medals: [8, 12, 18],
      tip: _t("Alçak lazerlerin üstünden atla, yüksek lazerler sönünce geç."),
      ents: [start(), B(0, 0, -14.5, 3, 25), laser(0, -6, 0.1, 0.5, 3), laser(0, -10, 0, 2.2, 3, 2, 0, 1), laser(0, -14, 0, 2.2, 3, 2, 1, 1), cp(0, 0, -16.5),
        laser(0, -18.5, 0.1, 0.5, 3), laser(0, -20, 0, 2.2, 3, 1.6, 0, 0.8), laser(0, -23, 0, 2.2, 3, 1.6, 0.8, 0.8), laser(0, -25.5, 0.1, 0.5, 3), ...goal(0, 0, -31)] },
    { name: _t("Görünmez Yol"), medals: [16, 23, 34], brain: 1,
      tip: _t("Yol ancak yaklaşınca görünür. Parıltıları takip et."),
      ents: [start(), inv(0, 0, -5), inv(2, 0.5, -9), inv(-1, 1, -12.5), inv(1.5, 1.5, -16.5), inv(-1.5, 1.5, -20), inv(0, 2, -24), B(0, 2, -28, 3, 3), cp(0, 2, -28),
        inv(2, 2.5, -32.5), inv(-1, 3, -36), inv(1, 3, -40), ...goal(0, 3, -45.5)] },
    { name: _t("Buz Kayağı"), medals: [17, 25, 37], brain: 1,
      tip: _t("Buzda kaymadan önce kaç kez zıpladığını say. Renkler seni izliyor."),
      ents: [start(), B(0, 0, -8, 3, 12, { ice: 1 }), { t: 'wind', x: 0, y: 2, z: -8, w: 8, h: 4, d: 10, f: [5, 0, 0], per: 3, onD: 1.5, ph: 0 },
        sw(1, 0, 0, -17), sw(0, 0, 0.6, -21), B(0, 0.6, -26, 3, 3, { ice: 1 }), cp(0, 0.6, -26), sw(1, 0, 0.6, -30.5), sw(0, 0, 1.2, -34.5), sw(1, 0, 1.8, -38.5), ...goal(0, 1.8, -44)] },
    { name: _t("Hafıza Kulesi"), medals: [15, 22, 32], brain: 1, simon: 5,
      tip: _t("Beş ışık, beş plaka. Sırayı ezberle."),
      ents: [start(), B(0, 0, -7, 8, 6), cp(0, 0, -5), ...plates(-6.5, 0), ...lamps(-9.6, 1.8), T('sbr', 0, 0, -14, 2, 8), B(0, 0, -21, 4, 6), spike(0, 0, -21, 4, 2, 2, 0, 0.9), ...goal(0, 0, -29)] },
    { name: _t("Portal Labirenti"), medals: [5, 8, 12], brain: 1, hub: 1,
      tip: _t("Bitişteki kristalin rengine bak. Doğru portal o renkte."),
      ents: [B(0, 0, 0, 8, 6, { start: 1 }), ...['#ef4444', '#facc15', '#22c55e', '#3b82f6'].map((c, k) => portal(-3 + k * 2, 0, -2, c, [0, 4, -20], { hub: k })),
        B(0, 4, -20, 4, 4), laser(0, -23.5, 4, 6.2, 4, 2, 0, 1), { t: 'crystal', x: 0, y: 4, z: -28.3 }, ...goal(0, 4, -27)] },
    { name: _t("Donmuş Sarkaçlar"), medals: [8, 12, 18],
      tip: _t("Buzda duramazsın; sarkaçlara göre hızını uzaktan ayarla."),
      ents: [start(), B(0, 0, -14.5, 2.4, 25, { ice: 1 }), pend(0, -8, 5.5, 4.8, 1.0, 2.2), cp(0, 0, -11), pend(0, -14, 5.5, 4.8, 1.05, 1.8, 1), pend(0, -20, 5.5, 4.8, 1.0, 2.6, 2),
        spike(0, 0, -24, 2.4, 1.5, 2, 0.5, 0.8), ...goal(0, 0, -31)] },
    { name: _t("Yükselen Buz Suyu"), medals: [22, 31, 46], brain: 1, rise: { spd: 0.7, delay: 2, depth: 6, water: 1 },
      tip: _t("Su yükseliyor ve renkler hâlâ her zıplayışta değişiyor. Asansörde bir kez zıplaman gerekebilir."),
      ents: [start(), sw(1, 2.5, 1, -4.5), sw(0, -0.5, 2, -8), sw(1, 2.5, 3, -11.5), sw(0, -0.5, 4, -15), B(2.5, 5, -18.5, 2.5, 2.5), cp(2.5, 5, -18.5),
        sw(0, -0.5, 6, -22), sw(1, 2.5, 7, -25.5), M(-0.5, 7, -29.5, 2.5, 2.5, [0, 3, 0], 3), sw(0, 2.5, 10, -33.5), sw(1, -0.5, 11, -37), ...goal(0, 12, -42)] },
    { name: _t("Kristal Kale"), medals: [16, 24, 35], brain: 1,
      tip: _t("Lazer, hızlandırıcı, dönen disk, görünmez yol ve renkler. Zıplamalarını say."),
      ents: [start(), B(0, 0, -7, 2.4, 10), laser(0, -4, 0, 2.2, 2.4, 2, 0, 1), laser(0, -6.5, 0.1, 0.5, 2.4), boost(0, 0, -10, 0, -1, 12), D(0, 0, -20.5, 2.4, 1.2),
        B(0, 0.5, -27, 3, 3), cp(0, 0.5, -27), inv(2, 1, -31.5), inv(-1, 1.5, -35), inv(1, 2, -39), sw(0, 0, 2.5, -43), sw(1, 0, 3, -47), ...goal(0, 3, -53)] },
    { name: _t('Zirve'), medals: [20, 29, 42], brain: 1,
      tip: _t("Son tırmanış. Her şeyi öğrendin; şimdi hepsini art arda yap."),
      ents: [start(), C(0, 0, -4.5), C(0, 0, -7.5), C(0, 0, -10.5), pend(0, -7.5, 5.5, 4.8, 0.95, 2.4), B(0, 0.5, -15, 3, 3), cp(0, 0.5, -15),
        sw(1, 0, 0.5, -19.5), sw(0, 0, 1.1, -23.5), sw(1, 0, 1.7, -27.5), B(0, 1.7, -32, 3, 3), cp(0, 1.7, -32),
        B(0, 1.7, -39, 2.4, 10), laser(0, -37, 1.7, 3.9, 2.4, 1.8, 0, 0.9), laser(0, -40, 1.8, 2.2, 2.4), boost(0, 1.7, -42.5, 0, -1, 12), D(0, 1.7, -52.5, 2.4, -1.3),
        B(0, 2.2, -59, 3, 3), cp(0, 2.2, -59), { t: 'wind', x: 0, y: 7, z: -63, w: 2.6, h: 10, d: 2.6, f: [0, 44, 0], up: 1 }, ...goal(0, 10, -66.5)] },
  ];
  L.forEach((l, i) => { l.w = Math.floor(i / 10); });
  return L;
}
