// Çeviri denetimi: kaynakta _t/_tf ile sarılan her Türkçe metnin ve template.html'deki her görünen metnin
// i18n_en.js içinde İngilizce karşılığı olmalı. Eksik varsa listeler ve hata koduyla çıkar (CI durur).
import * as acorn from 'acorn'; import * as walk from 'acorn-walk'; import fs from 'fs';
const EN = (await import('../src/i18n_en.js')).default;
const need = new Map();
for (const f of fs.readdirSync('src').filter(f => f.endsWith('.js') && !f.startsWith('i18n'))) {
  const src = fs.readFileSync('src/' + f, 'utf8');
  walk.full(acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }), n => {
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && /^_tf?$/.test(n.callee.name)) {
      const a = n.arguments[0];
      if (a && a.type === 'Literal' && typeof a.value === 'string') need.set(a.value, f);
      else console.warn(`uyarı: ${f} içinde sabit olmayan _t çağrısı`);
    }
  });
}
// template.html: görünen metinler ve aria-label/placeholder/title
let html = fs.readFileSync('template.html', 'utf8');
html = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
html = html.replace(/<p[^>]*data-i18n-html="(\w+)"[\s\S]*?<\/p>/g, (_, k) => { need.set('html:' + k, 'template.html'); return ''; });
for (const m of html.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g)) need.set(m[1], 'template.html');
for (const m of html.matchAll(/>([^<>]+)</g)) { const s = m[1].trim(); if (/[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(s) && !/^(II|W A S D|Esc)$/.test(s)) need.set(s, 'template.html'); }
const missing = [...need].filter(([k]) => EN[k] == null);
const unused = Object.keys(EN).filter(k => !need.has(k));
for (const [k, f] of missing) console.log(`EKSİK [${f}] ${JSON.stringify(k)}`);
if (unused.length) console.log(`(kullanılmayan ${unused.length} anahtar: ${unused.slice(0, 12).map(s => JSON.stringify(s)).join(', ')}${unused.length > 12 ? ' …' : ''})`);
const emd = Object.entries(EN).filter(([, v]) => /—/.test(v)); for (const [k] of emd) console.log(`UZUN TİRE (em dash) yasak: ${JSON.stringify(k)}`);
console.log(`çeviri: ${need.size} metin, ${missing.length} eksik`);
process.exit(missing.length || emd.length ? 1 : 0);
