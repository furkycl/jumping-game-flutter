import fs from 'fs';
// Kaynak (Türkçe) adlar üretilsin diye dil Türkçe sabitlenir.
globalThis.__TEST__ = false; globalThis.localStorage = { getItem: () => '"tr"' };
const { makeLevels } = await import('./src/levels.js');
const { makeTracks } = await import('./src/tracks.js');
const L = [...makeLevels(), ...makeTracks().map(t => ({ ...t, w: 3 }))];
const worlds = ['Yeşil Vadi', 'Kızıl Kanyon', 'Buz Kalesi', 'Uzun Parkurlar'];
const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
let out = `// Bu dosya oyunun levels.js dosyasından otomatik üretildi. Elle düzenleme; oyunla birlikte güncelle.\n\nclass LevelMeta {\n  final int index;\n  final String name;\n  final int world;\n  final List<double> medals; // altın, gümüş, bronz (saniye)\n  final bool brain;\n  const LevelMeta(this.index, this.name, this.world, this.medals, this.brain);\n}\n\nconst List<String> kWorlds = [${worlds.map(q).join(', ')}];\n\nconst List<LevelMeta> kLevels = [\n`;
L.forEach((l, i) => { out += `  LevelMeta(${i}, ${q(l.name)}, ${l.w}, [${l.medals.map(m => m.toFixed(1)).join(', ')}], ${!!l.brain}),\n`; });
out += `];\n`;
fs.writeFileSync('../lib/levels_meta.dart', out);
console.log('ok', L.length);
