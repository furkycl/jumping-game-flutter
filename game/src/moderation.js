// Oyuncu adı denetimi: uygunsuz adlar hiçbir tabloda gösterilmez, yerine "Oyuncu" yazılır.
// Liste kısa tutuldu; harf-rakam oyunları (0→o, 1→i, @→a…) ve Türkçe harfler sadeleştirilerek yakalanır.
const BAD = [
  // İngilizce
  'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'nigger', 'nigga', 'faggot', 'fagot',
  'whore', 'slut', 'rapist', 'nazi', 'hitler', 'retard', 'porn', 'penis', 'vagina', 'asshole',
  'bastard', 'motherf', 'wank', 'twat', 'jizz', 'boob', 'tits', 'sex', 'kkk',
  // Türkçe
  'amk', 'aminak', 'amina', 'amini', 'amcik', 'orospu', 'orspu', 'oruspu', 'siktir', 'sikis', 'sikik',
  'sikerim', 'sikeyim', 'sikim', 'yarrak', 'yarak', 'dalyarak', 'kahpe', 'gavat', 'ibne',
  'pezevenk', 'gotveren', 'gotun', 'surtuk', 'kaltak', 'pust', 'yavsak', 'anani', 'ananin', 'tasak',
  'pic kurusu', 'pickurusu', 'serefsiz', 'gerizekali', 'mal herif', 'oc', 'aq',
];
const SHORT = new Set(['oc', 'aq', 'amk', 'nazi', 'cock', 'dick']); // kısa olanlar yalnız tek başına ya da ayrı kelimeyken sayılır
const MAP = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g',
  'ı': 'i', 'İ': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
const norm = s => String(s || '').toLocaleLowerCase('tr').split('').map(ch => MAP[ch] || ch).join('');

export function isBadName(name) {
  const n = norm(name);
  const words = n.split(/[^a-z]+/).filter(Boolean);
  const flat = words.join('');
  const squeezed = flat.replace(/(.)\1+/g, '$1'); // "fuuuck" → "fuck"
  for (const w of BAD) {
    if (SHORT.has(w)) { if (words.includes(w) || flat === w) return true; continue; }
    const k = w.replace(/\s+/g, '');
    if (flat.includes(k) || squeezed.includes(k)) return true;
  }
  return false;
}

// Gösterilecek ad: uygunsuzsa boş döner (arayüz "Oyuncu" yazar).
// Ad anahtarı: büyük/küçük harf, boşluk, Türkçe harfler ve benzer görünen rakamlar (0→o, 1→i) fark etmez; "Furkan", "FURKAN" ve "Furk4n" aynı ad sayılır.
export const nameKey = name => norm(name).replace(/[^a-z0-9]+/g, '').slice(0, 32);
export const cleanName = name => { const v = String(name || '').trim().slice(0, 16); return v && !isBadName(v) ? v : ''; };
